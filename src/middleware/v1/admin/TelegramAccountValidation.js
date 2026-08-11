const { body, param } = require("express-validator");
const validate = require("../validate");

exports.createAccount = [
  body("phone_number").notEmpty().withMessage("phone_number is required").isString(),
  validate,
];

exports.accountIdParam = [param("account_id").isInt().withMessage("account_id must be an integer"), validate];

exports.connectAccount = [
  param("account_id").isInt(),
  body("phone_code").optional().isString(),
  body("phone_code_hash").optional().isString(),
  body("password").optional().isString(),
  validate,
];
