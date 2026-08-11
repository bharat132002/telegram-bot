const sendResponse = require("../../../helpers/sendResponse");
const messages = require("../../../constants/messages");
const { friendlyErrorMessage } = require("../../../helpers/errorMessageHelper");
const { AnalyticsService } = require("../../../services/v1/admin");
const { ExecutionLog } = require("../../../models/v1");
const { getPagination, buildPaginationMeta } = require("../../../utils/pagination");

exports.overview = async (req, res) => {
  try {
    const result = await AnalyticsService.overview();
    return sendResponse(res, 1, "Analytics overview fetched successfully", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.daily = async (req, res) => {
  try {
    const result = await AnalyticsService.daily(req.query);
    return sendResponse(res, 1, "Daily analytics fetched successfully", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.perAccount = async (req, res) => {
  try {
    const result = await AnalyticsService.perAccount();
    return sendResponse(res, 1, "Account analytics fetched successfully", { accounts: result });
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.perCampaign = async (req, res) => {
  try {
    const result = await AnalyticsService.perCampaign();
    return sendResponse(res, 1, "Campaign analytics fetched successfully", { campaigns: result });
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.listExecutionLogs = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const where = {};
    if (req.query.severity) where.severity = req.query.severity;
    if (req.query.campaign_id) where.campaign_id = req.query.campaign_id;
    if (req.query.account_id) where.account_id = req.query.account_id;
    const { rows, count } = await ExecutionLog.findAndCountAll({ where, limit, offset, order: [["created_at", "DESC"]] });
    return sendResponse(res, 1, "Execution logs fetched successfully", { logs: rows, pagination: buildPaginationMeta(count, page, limit) });
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.getExecutionLog = async (req, res) => {
  try {
    const log = await ExecutionLog.findByPk(req.params.log_id);
    if (!log) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Execution log fetched successfully", log);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};
