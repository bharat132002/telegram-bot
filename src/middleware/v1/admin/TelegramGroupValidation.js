const { param } = require("express-validator");
const validate = require("../validate");

exports.groupIdParam = [param("group_id").isInt(), validate];
exports.accountIdParam = [param("account_id").isInt(), validate];
