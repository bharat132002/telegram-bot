const sendResponse = require("../../../helpers/sendResponse");
const messages = require("../../../constants/messages");
const { friendlyErrorMessage } = require("../../../helpers/errorMessageHelper");
const { MessageTemplateService } = require("../../../services/v1/admin");

exports.list = async (req, res) => {
  try {
    const result = await MessageTemplateService.listTemplates(req.query);
    return sendResponse(res, 1, "Message templates fetched successfully", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.getOne = async (req, res) => {
  try {
    const template = await MessageTemplateService.getTemplateById(req.params.template_id);
    if (!template) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Message template fetched successfully", template);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.create = async (req, res) => {
  try {
    const template = await MessageTemplateService.createTemplate(req.body, req.user.id);
    return sendResponse(res, 1, "Message template created successfully", template);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.update = async (req, res) => {
  try {
    const template = await MessageTemplateService.updateTemplate(req.body);
    if (!template) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Message template updated successfully", template);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.remove = async (req, res) => {
  try {
    const template = await MessageTemplateService.deleteTemplate(req.body.template_id);
    if (!template) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Message template archived successfully", template);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};
