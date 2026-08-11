const os = require("os");
const { SystemHealth, EmergencyControl, Job, AuditLog, TelegramAccount } = require("../../../models/v1");
const enums = require("../../../constants/enums");
const NotificationService = require("../otherServices/NotificationService");

async function getHealthSnapshot() {
  const latestByService = await SystemHealth.findAll({ order: [["checked_at", "DESC"]], limit: 20 });
  const cpuLoad = os.loadavg()[0];
  const mem = { total: os.totalmem(), free: os.freemem() };
  return {
    live: {
      cpu_load_1m: cpuLoad,
      memory_used_percent: Number((((mem.total - mem.free) / mem.total) * 100).toFixed(2)),
      uptime_seconds: process.uptime(),
    },
    recent_checks: latestByService,
  };
}

async function getStatus() {
  const [activeAccounts, pendingJobs, failedJobs] = await Promise.all([
    TelegramAccount.count({ where: { account_status: enums.ACCOUNT_STATUS.ACTIVE, is_deleted: false } }),
    Job.count({ where: { status: enums.JOB_STATUS.PENDING } }),
    Job.count({ where: { status: enums.JOB_STATUS.FAILED } }),
  ]);
  return { active_accounts: activeAccounts, pending_jobs: pendingJobs, failed_jobs: failedJobs, server_time: new Date().toISOString() };
}

async function emergencyStop({ scope_type, scope_id, reason }, actorId) {
  const control = await EmergencyControl.create({
    scope_type, scope_id: scope_id || null, is_active: true, reason: reason || null, activated_by: actorId, activated_at: new Date(),
  });
  await AuditLog.create({ user_id: actorId, action: "EMERGENCY_STOP", entity_type: "emergency_controls", entity_id: control.id, new_data_json: { scope_type, scope_id } });
  await NotificationService.record({ event_type: "SYSTEM_EMERGENCY_STOP", severity: enums.LOG_SEVERITY.CRITICAL, message: `Emergency stop activated (${scope_type})`, isAlert: true });
  return control;
}

async function emergencyResume({ scope_type, scope_id }, actorId) {
  const { Op } = require("sequelize");
  const where = { scope_type, is_active: true };
  if (scope_id) where.scope_id = scope_id;
  const controls = await EmergencyControl.findAll({ where });
  for (const c of controls) {
    c.is_active = false;
    c.deactivated_by = actorId;
    c.deactivated_at = new Date();
    await c.save();
  }
  await AuditLog.create({ user_id: actorId, action: "EMERGENCY_RESUME", entity_type: "emergency_controls", new_data_json: { scope_type, scope_id } });
  await NotificationService.record({ event_type: "SYSTEM_EMERGENCY_RESUME", severity: enums.LOG_SEVERITY.WARNING, message: `Emergency stop resumed (${scope_type})` });
  return { resumed: controls.length };
}

module.exports = { getHealthSnapshot, getStatus, emergencyStop, emergencyResume };
