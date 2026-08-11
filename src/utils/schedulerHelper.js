const moment = require("moment-timezone");

// Computes the next_run_at for a schedule row based on its type.
function computeNextRunAt(schedule, fromDate) {
  const tz = schedule.timezone || "Asia/Kolkata";
  const now = moment.tz(fromDate || new Date(), tz);

  if (schedule.schedule_type === "INTERVAL") {
    const minutes = schedule.interval_minutes || 60;
    return now.clone().add(minutes, "minutes").toDate();
  }

  if (schedule.schedule_type === "DAILY") {
    const [h, m] = (schedule.time_of_day || "09:00:00").split(":").map(Number);
    let next = now.clone().set({ hour: h, minute: m, second: 0, millisecond: 0 });
    if (next.isSameOrBefore(now)) next = next.add(1, "day");
    return next.toDate();
  }

  if (schedule.schedule_type === "WEEKLY") {
    const days = (schedule.days_of_week || "MON").split(",").map((d) => d.trim().toUpperCase());
    const dayMap = { SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6 };
    const [h, m] = (schedule.time_of_day || "09:00:00").split(":").map(Number);
    for (let addDays = 0; addDays < 8; addDays++) {
      const candidate = now.clone().add(addDays, "days").set({ hour: h, minute: m, second: 0, millisecond: 0 });
      const dayName = Object.keys(dayMap).find((k) => dayMap[k] === candidate.day());
      if (days.includes(dayName) && candidate.isAfter(now)) return candidate.toDate();
    }
    return now.clone().add(7, "days").toDate();
  }

  if (schedule.schedule_type === "ONCE") {
    return null; // one-time schedules do not reschedule after running
  }

  return null;
}

module.exports = { computeNextRunAt };
