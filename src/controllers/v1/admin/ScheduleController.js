const sendResponse = require("../../../helpers/sendResponse");
const messages = require("../../../constants/messages");
const { friendlyErrorMessage } = require("../../../helpers/errorMessageHelper");
const { ScheduleService } = require("../../../services/v1/admin");

exports.list = async (req, res) => {
  try {
    const result = await ScheduleService.listSchedules(req.query);
    return sendResponse(res, 1, "Schedules fetched successfully", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.getOne = async (req, res) => {
  try {
    const schedule = await ScheduleService.getScheduleById(req.params.schedule_id);
    if (!schedule) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Schedule fetched successfully", schedule);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.create = async (req, res) => {
  try {
    const schedule = await ScheduleService.createSchedule(req.body, req.user.id);
    return sendResponse(res, 1, "Schedule created successfully", schedule);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.activate = async (req, res) => {
  try {
    const schedule = await ScheduleService.activateSchedule(req.params.schedule_id, req.user.id);
    if (!schedule) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Schedule activated successfully", schedule);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.deactivate = async (req, res) => {
  try {
    const schedule = await ScheduleService.deactivateSchedule(req.params.schedule_id, req.user.id);
    if (!schedule) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Schedule deactivated successfully", schedule);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};
