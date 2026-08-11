const sendResponse = require("../../../helpers/sendResponse");
const messages = require("../../../constants/messages");
const { friendlyErrorMessage } = require("../../../helpers/errorMessageHelper");
const { UserService } = require("../../../services/v1/admin");

exports.list = async (req, res) => {
  try {
    const result = await UserService.listUsers(req.query);
    return sendResponse(res, 1, "Users fetched successfully", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.getOne = async (req, res) => {
  try {
    const user = await UserService.getUserById(req.params.user_id);
    if (!user) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "User fetched successfully", user);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.create = async (req, res) => {
  try {
    const user = await UserService.createUser(req.body);
    return sendResponse(res, 1, "User created successfully", user);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.update = async (req, res) => {
  try {
    const user = await UserService.updateUser(req.body);
    if (!user) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "User updated successfully", user);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.updatePermissions = async (req, res) => {
  try {
    const user = await UserService.updateUserPermissions(req.body.user_id, req.body.permissions);
    if (!user) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Permissions updated successfully", user);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};
