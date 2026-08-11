const config = require("../config/config");
const SchedulerService = require("../services/v1/otherServices/SchedulerService");

function startSchedulerWorker() {
  if (!config.scheduler.enabled) return;
  SchedulerService.start(config.scheduler.pollIntervalMs);
}

function stopSchedulerWorker() {
  SchedulerService.stop();
}

module.exports = { startSchedulerWorker, stopSchedulerWorker };
