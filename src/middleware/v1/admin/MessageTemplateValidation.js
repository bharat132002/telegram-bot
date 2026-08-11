const { body, param } = require("express-validator");
const validate = require("../validate");

exports.createTemplate = [
  body("name").notEmpty().withMessage("name is required"),
  body("message_text").notEmpty().withMessage("message_text is required"),
  body("image_url").optional({ nullable: true, checkFalsy: true }).isURL().withMessage("image_url must be a valid URL"),
  validate,
];

exports.updateTemplate = [
  body("template_id").isInt(),
  body("name").optional().isString(),
  body("message_text").optional().isString(),
  body("status").optional().isIn(["DRAFT", "ACTIVE", "ARCHIVED"]),
  body("image_url").optional({ nullable: true, checkFalsy: true }).isURL().withMessage("image_url must be a valid URL"),
  validate,
];

exports.templateIdParam = [param("template_id").isInt(), validate];
