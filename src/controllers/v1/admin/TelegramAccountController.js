const sendResponse = require("../../../helpers/sendResponse");
const messages = require("../../../constants/messages");
const { friendlyErrorMessage } = require("../../../helpers/errorMessageHelper");
const { TelegramAccountService } = require("../../../services/v1/admin");

// Shared with the control bot (src/services/v1/otherServices/pendingLoginRegistry.js)
// so a login started via REST can be completed via the bot, or vice versa.
const pendingLoginClients = require("../../../services/v1/otherServices/pendingLoginRegistry");

exports.list = async (req, res) => {
  try {
    const result = await TelegramAccountService.listAccounts(req.query);
    return sendResponse(res, 1, "Telegram accounts fetched successfully", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.getOne = async (req, res) => {
  try {
    const account = await TelegramAccountService.getAccountById(req.params.account_id);
    if (!account) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Telegram account fetched successfully", account);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.create = async (req, res) => {
  try {
    const account = await TelegramAccountService.createAccount(req.body, req.user.id);
    return sendResponse(res, 1, "Telegram account added successfully", account);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.connect = async (req, res) => {
  try {
    const result = await TelegramAccountService.connectAccount(
      req.params.account_id,
      { otp: req.body.phone_code, phone_code_hash: req.body.phone_code_hash, password: req.body.password },
      pendingLoginClients,
      req.user.id
    );
    return sendResponse(res, 1, result.stage === "OTP_SENT" ? "OTP sent to Telegram account" : "Account connected successfully", result);
  } catch (error) {
    return sendResponse(res, 0, error.safeMessage || friendlyErrorMessage(error, messages.GENERIC_FAILURE), null, error.statusCode || 400);
  }
};

exports.logout = async (req, res) => {
  try {
    const account = await TelegramAccountService.logoutAccount(req.params.account_id, req.user.id);
    if (!account) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Account logged out successfully", account);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.pause = async (req, res) => {
  try {
    const account = await TelegramAccountService.pauseAccount(req.params.account_id, req.user.id);
    if (!account) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Account paused successfully", account);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.resume = async (req, res) => {
  try {
    const account = await TelegramAccountService.resumeAccount(req.params.account_id, req.user.id);
    if (!account) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Account resumed successfully", account);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.reconnect = async (req, res) => {
  try {
    const account = await TelegramAccountService.resumeAccount(req.params.account_id, req.user.id);
    if (!account) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Reconnect requested — worker will restore session on next use", account);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.discoverGroups = async (req, res) => {
  try {
    const result = await TelegramAccountService.discoverGroups(req.params.account_id);
    return sendResponse(res, 1, "Groups discovered successfully", result);
  } catch (error) {
    return sendResponse(res, 0, error.safeMessage || friendlyErrorMessage(error, messages.GENERIC_FAILURE), null, error.statusCode || 400);
  }
};

exports.remove = async (req, res) => {
  try {
    const account = await TelegramAccountService.deleteAccount(req.params.account_id, req.user.id);
    if (!account) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Account deleted successfully", account);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};
