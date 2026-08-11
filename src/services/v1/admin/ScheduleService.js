const { Schedule, AuditLog } = require("../../../models/v1");
const { getPagination, buildPaginationMeta } = require("../../../utils/pagination");
const { computeNextRunAt } = require("../../../utils/schedulerHelper");

async function listSchedules(query) {
  const { page, limit, offset } = getPagination(query);
  const { rows, count } = await Schedule.findAndCountAll({ limit, offset, order: [["created_at", "DESC"]] });
  return { schedules: rows, pagination: buildPaginationMeta(count, page, limit) };
}

async function getScheduleById(schedule_id) {
  return Schedule.findByPk(schedule_id);
}

async function createSchedule(payload, actorId) {
  const schedule = await Schedule.create({
    schedule_type: payload.schedule_type,
    interval_minutes: payload.interval_minutes || null,
    time_of_day: payload.time_of_day || null,
    days_of_week: payload.days_of_week || null,
    timezone: payload.timezone || "Asia/Kolkata",
    starts_at: payload.starts_at || null,
    ends_at: payload.ends_at || null,
    is_active: true,
  });
  schedule.next_run_at = computeNextRunAt(schedule, schedule.starts_at || new Date());
  await schedule.save();
  await AuditLog.create({ user_id: actorId, action: "SCHEDULE_CREATE", entity_type: "schedules", entity_id: schedule.id });
  return schedule;
}

async function activateSchedule(schedule_id, actorId) {
  const schedule = await getScheduleById(schedule_id);
  if (!schedule) return null;
  schedule.is_active = true;
  if (!schedule.next_run_at) schedule.next_run_at = computeNextRunAt(schedule, new Date());
  await schedule.save();
  await AuditLog.create({ user_id: actorId, action: "SCHEDULE_UPDATE", entity_type: "schedules", entity_id: schedule.id, new_data_json: { is_active: true } });
  return schedule;
}

async function deactivateSchedule(schedule_id, actorId) {
  const schedule = await getScheduleById(schedule_id);
  if (!schedule) return null;
  schedule.is_active = false;
  await schedule.save();
  await AuditLog.create({ user_id: actorId, action: "SCHEDULE_UPDATE", entity_type: "schedules", entity_id: schedule.id, new_data_json: { is_active: false } });
  return schedule;
}

module.exports = { listSchedules, getScheduleById, createSchedule, activateSchedule, deactivateSchedule };
