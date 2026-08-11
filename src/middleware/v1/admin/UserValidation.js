const { body, param } = require("express-validator");
const validate = require("../validate");

exports.createUser = [
  body("telegram_user_id").notEmpty().withMessage("telegram_user_id is required").isInt(),
  body("role").isIn(["OWNER", "ADMIN", "OPERATOR", "VIEWER"]).withMessage("Invalid role"),
  body("display_name").optional().isString(),
  body("control_group_chat_id").optional().isInt(),
  validate,
];

exports.userIdParam = [param("user_id").isInt().withMessage("user_id must be an integer"), validate];

exports.updatePermissions = [
  body("user_id").isInt(),
  body("permissions").isArray().withMessage("permissions must be an array of permission keys"),
  validate,
];
