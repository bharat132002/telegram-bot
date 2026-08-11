const { validationResult } = require("express-validator");
const sendResponse = require("../../helpers/sendResponse");
const messages = require("../../constants/messages");

module.exports = function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = {};
    errors.array().forEach((e) => {
      formatted[e.path] = e.msg;
    });
    return sendResponse(res, 2, messages.VALIDATION_ERROR, formatted);
  }
  next();
};
