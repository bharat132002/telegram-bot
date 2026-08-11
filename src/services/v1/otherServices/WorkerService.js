const { Op } = require("sequelize");
const { Job, TelegramAccount, TelegramGroup, Campaign, EmergencyControl } = require("../../../models/v1");
const config = require("../../../config/config");
const enums = require("../../../constants/enums");
const logger = require("../../../config/logger");
const TelegramClientService = require("./TelegramClientService");
const NotificationService = require("./NotificationService");
const { normalizeTelegramError, isTerminal } = require("../../../utils/telegramErrorHelper");

let timer = null;
let processing = false;

async function isBlocked(job) {
  const controls = await EmergencyControl.findAll({ where: { is_active: true } });
  return controls.some(
    (c) => c.scope_type === enums.EMERGENCY_SCOPE.GLOBAL ||
      (c.scope_type === enums.EMERGENCY_SCOPE.CAMPAIGN && Number(c.scope_id) === Number(job.campaign_id)) ||
      (c.scope_type === enums.EMERGENCY_SCOPE.ACCOUNT && Number(c.scope_id) === Number(job.account_id))
  );
}

// Atomically claims one eligible job so multiple worker ticks never race
// on the same row (SKIP LOCKED avoids blocking on jobs already locked).
async function claimNextJob() {
  const rows = await Job.sequelize.query(
    `UPDATE jobs SET status = 'PROCESSING', locked_at = NOW(), started_at = NOW()
     WHERE id = (
       SELECT id FROM jobs
       WHERE status IN ('PENDING', 'RETRY_WAIT') AND available_at <= NOW()
       ORDER BY available_at ASC
       LIMIT 1
       FOR UPDATE SKIP LOCKED
     )
     RETURNING *;`,
    { type: Job.sequelize.QueryTypes.SELECT }
  );
  if (!rows || !rows.length) return null;
  return Job.build(rows[0], { isNewRecord: false });
}

async function processJob(job) {
  const startedAt = Date.now();

  if (await isBlocked(job)) {
    job.status = enums.JOB_STATUS.SKIPPED;
    job.last_error_message = "Blocked by emergency stop";
    await job.save();
    await NotificationService.record({ job_id: job.id, campaign_id: job.campaign_id, account_id: job.account_id, group_id: job.group_id, event_type: "JOB_SKIPPED", severity: enums.LOG_SEVERITY.WARNING, message: "Skipped due to active emergency stop" });
    return;
  }

  const account = await TelegramAccount.scope("withSession").findByPk(job.account_id);
  const group = await TelegramGroup.findByPk(job.group_id);
  const campaign = await Campaign.findByPk(job.campaign_id);
  const models = require("../../../models/v1");
  const template = campaign ? await models.MessageTemplate.findByPk(campaign.template_id) : null;

  if (!account || !group || !campaign || !template) {
    job.status = enums.JOB_STATUS.FAILED;
    job.last_error_code = "MISSING_ENTITY";
    job.last_error_message = "Related account/group/campaign/template missing";
    job.completed_at = new Date();
    await job.save();
    return;
  }

  try {
    const client = await TelegramClientService.getOrRestoreClient(account);
    await TelegramClientService.sendMessageWithOptionalImage(client, group.telegram_chat_id, template.message_text, template.image_url);

    job.status = enums.JOB_STATUS.SUCCESS;
    job.completed_at = new Date();
    job.duration_ms = Date.now() - startedAt;
    await job.save();

    // Number(...) is required here: BIGINT columns round-trip through
    // Sequelize/pg as JS strings (to avoid precision loss on huge values),
    // so a bare `+= 1` on a freshly-fetched value silently does STRING
    // CONCATENATION ("5" + 1 -> "51") instead of arithmetic — found via
    // testing where failure_count exploded to "11111" after only 5 failures.
    account.success_count = Number(account.success_count) + 1;
    account.last_activity_at = new Date();
    await account.save();

    await NotificationService.record({ job_id: job.id, campaign_id: job.campaign_id, account_id: job.account_id, group_id: job.group_id, event_type: "JOB_SUCCESS", message: "Message sent successfully" });
  } catch (error) {
    const normalized = error.code ? { code: error.code, message: error.message, waitSeconds: error.waitSeconds } : normalizeTelegramError(error);

    job.attempt_count += 1; // attempt_count is INTEGER (not BIGINT) — safe as a plain number
    job.last_error_code = normalized.code;
    job.last_error_message = normalized.message;

    account.failure_count = Number(account.failure_count) + 1; // see success_count comment above
    account.last_error_code = normalized.code;
    account.last_error_at = new Date();

    if (normalized.code === "FLOOD_WAIT" || normalized.code === "PEER_FLOOD" || normalized.code === "RATE_LIMITED") {
      account.account_status = enums.ACCOUNT_STATUS.RATE_LIMITED;
    }
    if (isTerminal(normalized.code)) {
      account.session_status = normalized.code.includes("SESSION") || normalized.code === "AUTH_KEY_UNREGISTERED" ? enums.SESSION_STATUS.INVALID : account.session_status;
      account.account_status = ["AUTH_KEY_UNREGISTERED", "SESSION_REVOKED", "SESSION_EXPIRED"].includes(normalized.code) ? enums.ACCOUNT_STATUS.ERROR : account.account_status;
    }
    await account.save();

    const canRetry = !isTerminal(normalized.code) && job.attempt_count < job.max_attempts;
    if (canRetry) {
      const waitSeconds = normalized.waitSeconds || Math.min(60 * Math.pow(2, job.attempt_count), 3600);
      job.status = enums.JOB_STATUS.RETRY_WAIT;
      job.next_retry_at = new Date(Date.now() + waitSeconds * 1000);
      job.available_at = job.next_retry_at;
    } else {
      job.status = enums.JOB_STATUS.FAILED;
      job.completed_at = new Date();
    }
    job.duration_ms = Date.now() - startedAt;
    await job.save();

    await NotificationService.record({
      job_id: job.id, campaign_id: job.campaign_id, account_id: job.account_id, group_id: job.group_id,
      event_type: job.status === enums.JOB_STATUS.RETRY_WAIT ? "JOB_RETRY" : "JOB_FAILED",
      severity: enums.LOG_SEVERITY.ERROR, message: normalized.message, error_code: normalized.code,
      isAlert: job.status === enums.JOB_STATUS.FAILED || ["FLOOD_WAIT", "PEER_FLOOD"].includes(normalized.code),
    });
  }
}

async function tick() {
  if (processing) return; // avoid overlapping ticks
  processing = true;
  try {
    // Process a small batch per tick to keep the loop responsive.
    for (let i = 0; i < 5; i++) {
      const job = await claimNextJob();
      if (!job) break;
      await processJob(job); // never await a long Telegram call inside a DB transaction
    }
  } catch (error) {
    logger.worker.error(error.message);
  } finally {
    processing = false;
  }
}

function start(pollIntervalMs) {
  if (timer) return;
  logger.worker.info(`Worker started (poll every ${pollIntervalMs}ms)`);
  timer = setInterval(tick, pollIntervalMs);
}

function stop() {
  if (timer) {
    clearInterval(timer);
    timer = null;
    logger.worker.info("Worker stopped");
  }
}

module.exports = { start, stop, tick, processJob, claimNextJob };
