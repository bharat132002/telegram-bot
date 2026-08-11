const { Op } = require("sequelize");
const { Job } = require("../../../models/v1");
const enums = require("../../../constants/enums");
const logger = require("../../../config/logger");
const NotificationService = require("./NotificationService");

// Runs once at server startup. Any job left in PROCESSING from a previous
// process (crash, deploy, restart) is safely reconciled: if it had already
// used up its attempts it is marked FAILED, otherwise returned to PENDING
// so the worker can safely retry it — never silently re-executed twice
// without passing through the normal attempt/retry accounting.
async function reconcileStaleJobs() {
  const staleJobs = await Job.findAll({ where: { status: enums.JOB_STATUS.PROCESSING } });
  let recovered = 0;
  let failed = 0;

  for (const job of staleJobs) {
    if (job.attempt_count >= job.max_attempts) {
      job.status = enums.JOB_STATUS.FAILED;
      job.last_error_code = "CRASH_RECOVERY_EXHAUSTED";
      job.last_error_message = "Job was mid-processing during a server restart and had no attempts left";
      job.completed_at = new Date();
      failed += 1;
    } else {
      job.status = enums.JOB_STATUS.PENDING;
      job.locked_at = null;
      job.available_at = new Date();
      recovered += 1;
    }
    await job.save();
  }

  if (staleJobs.length) {
    logger.app.info(`Crash recovery: ${recovered} job(s) requeued, ${failed} job(s) marked failed`);
    await NotificationService.record({
      event_type: "SYSTEM_RECOVERY", severity: enums.LOG_SEVERITY.WARNING,
      message: `Startup recovery reconciled ${staleJobs.length} stale job(s)`, isAlert: true,
    });
  }

  return { recovered, failed, total: staleJobs.length };
}

module.exports = { reconcileStaleJobs };
