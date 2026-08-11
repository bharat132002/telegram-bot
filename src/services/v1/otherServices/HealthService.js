const os = require("os");
const { SystemHealth, Job, TelegramAccount } = require("../../../models/v1");
const sequelize = require("../../../config/db");
const enums = require("../../../constants/enums");
const logger = require("../../../config/logger");

let timer = null;

async function checkDatabase() {
  try {
    await sequelize.authenticate();
    return enums.HEALTH_STATUS.UP;
  } catch (e) {
    return enums.HEALTH_STATUS.DOWN;
  }
}

async function snapshot() {
  const dbStatus = await checkDatabase();
  const [pendingJobs, failedJobs, activeAccounts] = await Promise.all([
    Job.count({ where: { status: enums.JOB_STATUS.PENDING } }),
    Job.count({ where: { status: enums.JOB_STATUS.FAILED } }),
    TelegramAccount.count({ where: { account_status: enums.ACCOUNT_STATUS.ACTIVE, is_deleted: false } }),
  ]);

  const mem = { total: os.totalmem(), free: os.freemem() };
  const memoryPercent = Number((((mem.total - mem.free) / mem.total) * 100).toFixed(2));

  await SystemHealth.create({
    service_name: "API",
    status: enums.HEALTH_STATUS.UP,
    cpu_percent: Number((os.loadavg()[0] * 10).toFixed(2)),
    memory_percent: memoryPercent,
    active_accounts: activeAccounts,
    pending_jobs: pendingJobs,
    failed_jobs: failedJobs,
    details_json: { node_version: process.version },
    checked_at: new Date(),
  });

  await SystemHealth.create({
    service_name: "DATABASE",
    status: dbStatus,
    checked_at: new Date(),
  });
}

function start(intervalMs) {
  if (timer) return;
  timer = setInterval(() => snapshot().catch((e) => logger.app.error(e.message)), intervalMs || 60000);
  logger.app.info("Health monitoring started");
}

function stop() {
  if (timer) { clearInterval(timer); timer = null; }
}

module.exports = { start, stop, snapshot, checkDatabase };
