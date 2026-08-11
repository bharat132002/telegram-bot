const { Op } = require('sequelize');
const {
  Campaign,
  Job,
  AuditLog,
  EmergencyControl,
} = require('../../../models/v1');
const {
  getPagination,
  buildPaginationMeta,
} = require('../../../utils/pagination');
const { buildDryRunReport } = require('../../../helpers/campaignHelper');
const enums = require('../../../constants/enums');
const NotificationService = require('../otherServices/NotificationService');

async function listCampaigns(query) {
  const { page, limit, offset } = getPagination(query);
  const where = {};
  if (query.status) where.status = query.status;
  const { rows, count } = await Campaign.findAndCountAll({
    where,
    limit,
    offset,
    order: [['created_at', 'DESC']],
  });
  return {
    campaigns: rows,
    pagination: buildPaginationMeta(count, page, limit),
  };
}

async function getCampaignById(campaign_id) {
  if (campaign_id === undefined || campaign_id === null || campaign_id === '') {
    return null;
  }
  return Campaign.findByPk(campaign_id);
}

async function createCampaign(payload, actorId) {
  const campaign = await Campaign.create({
    name: payload.name,
    template_id: payload.template_id,
    account_ids_json: payload.account_ids || [],
    group_ids_json: payload.group_ids || [],
    target_mode: payload.target_mode,
    schedule_id: payload.schedule_id || null,
    dry_run_enabled:
      payload.dry_run_enabled !== undefined ? payload.dry_run_enabled : true,
    dry_run_status: enums.DRY_RUN_STATUS.NOT_RUN,
    status: enums.CAMPAIGN_STATUS.DRAFT,
    start_at: payload.start_at || null,
    end_at: payload.end_at || null,
    created_by: actorId,
  });
  await AuditLog.create({
    user_id: actorId,
    action: 'CAMPAIGN_CREATE',
    entity_type: 'campaigns',
    entity_id: campaign.id,
  });
  await NotificationService.record({
    campaign_id: campaign.id,
    event_type: 'CAMPAIGN_CREATED',
    message: `Campaign "${campaign.name}" created`,
  });
  return campaign;
}

async function runDryRun(campaign_id) {
  const campaign = await getCampaignById(campaign_id);
  if (!campaign) return null;
  const { status, report } = await buildDryRunReport(campaign);
  campaign.dry_run_status = status;
  campaign.dry_run_report_json = report;
  campaign.status =
    status === enums.DRY_RUN_STATUS.FAILED
      ? enums.CAMPAIGN_STATUS.DRAFT
      : enums.CAMPAIGN_STATUS.READY;
  await campaign.save();
  return campaign;
}

async function isEmergencyBlocked(campaign) {
  const controls = await EmergencyControl.findAll({
    where: { is_active: true },
  });
  return controls.some(
    (c) =>
      c.scope_type === enums.EMERGENCY_SCOPE.GLOBAL ||
      (c.scope_type === enums.EMERGENCY_SCOPE.CAMPAIGN &&
        Number(c.scope_id) === Number(campaign.id)),
  );
}

// Materializes jobs for a campaign (account x group pairs) and flips it to RUNNING.
async function startCampaign(campaign_id, actorId) {
  const campaign = await getCampaignById(campaign_id);
  if (!campaign) return null;
  if (await isEmergencyBlocked(campaign)) {
    throw Object.assign(new Error('blocked'), {
      statusCode: 423,
      safeMessage: 'Emergency stop is active. Cannot start campaign.',
    });
  }

  const { report } = await buildDryRunReport(campaign);
  const models = require('../../../models/v1');
  const accountIds = campaign.account_ids_json;
  const accounts = await models.TelegramAccount.findAll({
    where: {
      id: { [Op.in]: accountIds.length ? accountIds : [-1] },
      account_status: enums.ACCOUNT_STATUS.ACTIVE,
      is_deleted: false,
    },
  });

  const jobsToCreate = [];
  accounts.forEach((acc) => {
    const groups = (acc.groups_json && acc.groups_json.groups) || [];
    let relevant = groups.filter((g) => g.status === 'ACTIVE');
    if (campaign.target_mode === enums.TARGET_MODE.SELECTED) {
      // Normalize to Number on both sides: campaign.group_ids_json comes from
      // the API request body (JSON numbers), while g.group_id can end up as a
      // string (Postgres BIGINT round-trips through Sequelize as a string) —
      // without this, SELECTED-mode campaigns would silently match nothing.
      const selectedSet = new Set((campaign.group_ids_json || []).map(Number));
      relevant = relevant.filter((g) => selectedSet.has(Number(g.group_id)));
    }
    relevant.forEach((g) => {
      jobsToCreate.push({
        campaign_id: campaign.id,
        account_id: acc.id,
        group_id: g.group_id,
        status: enums.JOB_STATUS.PENDING,
        available_at: new Date(),
      });
    });
  });

  if (jobsToCreate.length) await Job.bulkCreate(jobsToCreate);

  campaign.status = enums.CAMPAIGN_STATUS.RUNNING;
  campaign.start_at = campaign.start_at || new Date();
  await campaign.save();

  await AuditLog.create({
    user_id: actorId,
    action: 'CAMPAIGN_START',
    entity_type: 'campaigns',
    entity_id: campaign.id,
  });
  await NotificationService.record({
    campaign_id: campaign.id,
    event_type: 'CAMPAIGN_STARTED',
    message: `Campaign started with ${jobsToCreate.length} jobs`,
    metadata: { jobs_created: jobsToCreate.length, dry_run_report: report },
  });

  return { campaign, jobs_created: jobsToCreate.length };
}

async function pauseCampaign(campaign_id, actorId) {
  const campaign = await getCampaignById(campaign_id);
  if (!campaign) return null;
  campaign.status = enums.CAMPAIGN_STATUS.PAUSED;
  await campaign.save();
  await AuditLog.create({
    user_id: actorId,
    action: 'CAMPAIGN_PAUSE',
    entity_type: 'campaigns',
    entity_id: campaign.id,
  });
  await NotificationService.record({
    campaign_id: campaign.id,
    event_type: 'CAMPAIGN_PAUSED',
  });
  return campaign;
}

async function resumeCampaign(campaign_id, actorId) {
  const campaign = await getCampaignById(campaign_id);
  if (!campaign) return null;
  campaign.status = enums.CAMPAIGN_STATUS.RUNNING;
  await campaign.save();
  await AuditLog.create({
    user_id: actorId,
    action: 'CAMPAIGN_RESUME',
    entity_type: 'campaigns',
    entity_id: campaign.id,
  });
  await NotificationService.record({
    campaign_id: campaign.id,
    event_type: 'CAMPAIGN_RESUMED',
  });
  return campaign;
}

async function stopCampaign(campaign_id, actorId) {
  const campaign = await getCampaignById(campaign_id);
  if (!campaign) return null;
  campaign.status = enums.CAMPAIGN_STATUS.STOPPED;
  campaign.end_at = new Date();
  await campaign.save();
  await Job.update(
    { status: enums.JOB_STATUS.CANCELLED },
    {
      where: {
        campaign_id: campaign.id,
        status: {
          [Op.in]: [enums.JOB_STATUS.PENDING, enums.JOB_STATUS.RETRY_WAIT],
        },
      },
    },
  );
  await AuditLog.create({
    user_id: actorId,
    action: 'CAMPAIGN_STOP',
    entity_type: 'campaigns',
    entity_id: campaign.id,
  });
  await NotificationService.record({
    campaign_id: campaign.id,
    event_type: 'CAMPAIGN_STOPPED',
  });
  return campaign;
}

module.exports = {
  listCampaigns,
  getCampaignById,
  createCampaign,
  runDryRun,
  startCampaign,
  pauseCampaign,
  resumeCampaign,
  stopCampaign,
};
