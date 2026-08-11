const config = require("../config/config");
const WorkerService = require("../services/v1/otherServices/WorkerService");

function startJobWorker() {
  if (!config.worker.enabled) return;
  WorkerService.start(config.worker.pollIntervalMs);
}

function stopJobWorker() {
  WorkerService.stop();
}

module.exports = { startJobWorker, stopJobWorker };
