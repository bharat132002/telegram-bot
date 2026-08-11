const { Op } = require("sequelize");
const { Schedule, Campaign, Job, TelegramAccount, EmergencyControl } = require("../../../models/v1");
const { computeNextRunAt } = require("../../../utils/schedulerHelper");
const logger = require("../../../config/logger");
const enums = require("../../../constants/enums");
const NotificationService = require("./NotificationService");

let timer = null;

async function isGloballyStopped() {
  const active = await EmergencyControl.count({ where: { is_active: true, scope_type: enums.EMERGENCY_SCOPE.GLOBAL } });
  return active > 0;
}

// Materializes PENDING jobs for a campaign, mirroring CampaignService.startCampaign
// but driven by a due schedule instead of a manual "start" call. Idempotent:
// skips creation if this schedule already produced jobs in the same tick window.
async function createJobsForCampaign(campaign) {
  const accountIds = campaign.account_ids_json || [];
  const accounts = await TelegramAccount.findAll({
    where: { id: { [Op.in]: accountIds.length ? accountIds : [-1] }, account_status: enums.ACCOUNT_STATUS.ACTIVE, is_deleted: false },
  });

  const jobsToCreate = [];
  accounts.forEach((acc) => {
    const groups = (acc.groups_json && acc.groups_json.groups) || [];
    let relevant = groups.filter((g) => g.status === "ACTIVE");
    if (campaign.target_mode === enums.TARGET_MODE.SELECTED) {
      // Same Number-normalization as CampaignService.startCampaign — see
      // comment there for why this matters (string/number ID mismatch).
      const selectedSet = new Set((campaign.group_ids_json || []).map(Number));
      relevant = relevant.filter((g) => selectedSet.has(Number(g.group_id)));
    }
    relevant.forEach((g) => {
      jobsToCreate.push({ campaign_id: campaign.id, account_id: acc.id, group_id: g.group_id, status: enums.JOB_STATUS.PENDING, available_at: new Date() });
    });
  });

  if (jobsToCreate.length) await Job.bulkCreate(jobsToCreate);
  return jobsToCreate.length;
}

async function tick() {
  try {
    if (await isGloballyStopped()) return;

    const dueSchedules = await Schedule.findAll({
      where: { is_active: true, next_run_at: { [Op.lte]: new Date() } },
    });

    for (const schedule of dueSchedules) {
      const campaigns = await Campaign.findAll({
        where: { schedule_id: schedule.id, status: { [Op.in]: [enums.CAMPAIGN_STATUS.RUNNING, enums.CAMPAIGN_STATUS.READY] } },
      });

      let jobsCreated = 0;
      for (const campaign of campaigns) {
        const blocked = await EmergencyControl.count({
          where: { is_active: true, [Op.or]: [{ scope_type: enums.EMERGENCY_SCOPE.CAMPAIGN, scope_id: campaign.id }] },
        });
        if (blocked) continue;
        jobsCreated += await createJobsForCampaign(campaign);
        if (campaign.status === enums.CAMPAIGN_STATUS.READY) {
          campaign.status = enums.CAMPAIGN_STATUS.RUNNING;
          await campaign.save();
        }
      }

      schedule.last_run_at = new Date();
      schedule.last_run_status = "SUCCESS";
      schedule.last_jobs_created = jobsCreated;
      schedule.next_run_at = computeNextRunAt(schedule, new Date());
      if (schedule.schedule_type === enums.SCHEDULE_TYPE.ONCE) schedule.is_active = false;
      await schedule.save();

      if (jobsCreated > 0) {
        await NotificationService.record({ event_type: "SCHEDULER_RUN", message: `Schedule #${schedule.id} created ${jobsCreated} job(s)` });
      }
    }
  } catch (error) {
    logger.scheduler.error(error.message);
  }
}

function start(pollIntervalMs) {
  if (timer) return;
  logger.scheduler.info(`Scheduler started (poll every ${pollIntervalMs}ms)`);
  timer = setInterval(tick, pollIntervalMs);
}

function stop() {
  if (timer) {
    clearInterval(timer);
    timer = null;
    logger.scheduler.info("Scheduler stopped");
  }
}

module.exports = { start, stop, tick, createJobsForCampaign };
