const sendResponse = require("../../../helpers/sendResponse");
const messages = require("../../../constants/messages");
const { friendlyErrorMessage } = require("../../../helpers/errorMessageHelper");
const { SystemService } = require("../../../services/v1/admin");

exports.health = async (req, res) => {
  try {
    const result = await SystemService.getHealthSnapshot();
    return sendResponse(res, 1, "System health fetched successfully", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.status = async (req, res) => {
  try {
    const result = await SystemService.getStatus();
    return sendResponse(res, 1, "System status fetched successfully", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.emergencyStop = async (req, res) => {
  try {
    const result = await SystemService.emergencyStop(req.body, req.user.id);
    return sendResponse(res, 1, "Emergency stop activated", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.emergencyResume = async (req, res) => {
  try {
    const result = await SystemService.emergencyResume(req.body, req.user.id);
    return sendResponse(res, 1, "Emergency resume completed", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};
