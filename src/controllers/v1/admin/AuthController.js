const sendResponse = require("../../../helpers/sendResponse");
const messages = require("../../../constants/messages");
const { AuthService } = require("../../../services/v1/admin");

exports.login = async (req, res) => {
  try {
    const { telegram_user_id, password } = req.body;
    const result = await AuthService.login({ telegram_user_id, password });
    return sendResponse(res, 1, "Login successful", result);
  } catch (error) {
    return sendResponse(res, 0, error.safeMessage || messages.GENERIC_FAILURE, null, error.statusCode || 400);
  }
};

exports.logout = async (req, res) => {
  // Stateless JWT — logout is handled client-side by discarding the token.
  return sendResponse(res, 1, "Logged out successfully");
};

exports.me = async (req, res) => {
  const { sanitizeUser } = require("../../../services/v1/admin/AuthService");
  return sendResponse(res, 1, "Current user fetched successfully", sanitizeUser(req.user));
};
