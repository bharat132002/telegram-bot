const sendResponse = require("../../../helpers/sendResponse");
const messages = require("../../../constants/messages");
const { friendlyErrorMessage } = require("../../../helpers/errorMessageHelper");
const { TelegramGroupService } = require("../../../services/v1/admin");

exports.list = async (req, res) => {
  try {
    const result = await TelegramGroupService.listGroups(req.query);
    return sendResponse(res, 1, "Telegram groups fetched successfully", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.getOne = async (req, res) => {
  try {
    const group = await TelegramGroupService.getGroupById(req.params.group_id);
    if (!group) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Telegram group fetched successfully", group);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.groupsForAccount = async (req, res) => {
  try {
    const groups = await TelegramGroupService.getGroupsForAccount(req.params.account_id);
    if (groups === null) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Account groups fetched successfully", { groups });
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};
