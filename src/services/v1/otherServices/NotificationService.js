const logger = require("../../../config/logger");
const SocketService = require("./SocketService");
const AlertBroadcastService = require("./AlertBroadcastService");
const { ExecutionLog } = require("../../../models/v1");
const enums = require("../../../constants/enums");

// Central place that records an execution_logs row AND (optionally) emits
// a live Socket.io event + marks the row as an alert + pushes it straight
// into the Telegram control group so operators don't have to go looking.
async function record({ job_id, campaign_id, account_id, group_id, event_type, severity, message, error_code, metadata, isAlert }) {
  const log = await ExecutionLog.create({
    job_id: job_id || null,
    campaign_id: campaign_id || null,
    account_id: account_id || null,
    group_id: group_id || null,
    event_type,
    severity: severity || enums.LOG_SEVERITY.INFO,
    message: message || null,
    error_code: error_code || null,
    metadata_json: metadata || null,
    is_alert: !!isAlert,
  });

  SocketService.emit(event_type.toLowerCase(), {
    job_id, campaign_id, account_id, group_id, severity, message, error_code, created_at: log.created_at,
  });

  if (severity === enums.LOG_SEVERITY.CRITICAL || severity === enums.LOG_SEVERITY.ERROR) {
    logger.app.error(message || event_type, { job_id, campaign_id, account_id, group_id, error_code });
  }

  if (isAlert) {
    AlertBroadcastService.broadcast({ severity: log.severity, message, error_code, campaign_id, account_id, job_id }).catch(() => {});
  }

  return log;
}

module.exports = { record };
