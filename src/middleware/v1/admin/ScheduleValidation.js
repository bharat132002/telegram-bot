const { body, param } = require("express-validator");
const validate = require("../validate");

exports.createSchedule = [
  body("schedule_type").isIn(["INTERVAL", "DAILY", "WEEKLY", "ONCE"]),
  body("interval_minutes").optional().isInt({ min: 1 }),
  body("time_of_day").optional().isString(),
  body("days_of_week").optional().isString(),
  body("timezone").optional().isString(),
  validate,
];

exports.scheduleIdParam = [param("schedule_id").isInt(), validate];
