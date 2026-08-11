const { body, param } = require("express-validator");
const validate = require("../validate");

exports.createCampaign = [
  body("name").notEmpty(),
  body("template_id").isInt(),
  body("target_mode").isIn(["ALL_JOINED", "SELECTED"]),
  body("account_ids").isArray({ min: 1 }).withMessage("account_ids must be a non-empty array"),
  body("group_ids").optional().isArray(),
  body("schedule_id").optional().isInt(),
  body("dry_run_enabled").optional().isBoolean(),
  validate,
];

exports.campaignIdParam = [param("campaign_id").isInt(), validate];
