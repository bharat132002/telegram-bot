const sendResponse = require("../../helpers/sendResponse");
const messages = require("../../constants/messages");
const logger = require("../../config/logger");

// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  logger.app.error(err.message || "Unhandled error", { path: req.originalUrl });
  return sendResponse(res, 0, err.safeMessage || messages.GENERIC_FAILURE, null, err.statusCode || 500);
};
