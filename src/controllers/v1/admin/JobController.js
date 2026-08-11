const sendResponse = require("../../../helpers/sendResponse");
const messages = require("../../../constants/messages");
const { friendlyErrorMessage } = require("../../../helpers/errorMessageHelper");
const { JobService } = require("../../../services/v1/admin");

exports.list = async (req, res) => {
  try {
    const result = await JobService.listJobs(req.query);
    return sendResponse(res, 1, "Jobs fetched successfully", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.getOne = async (req, res) => {
  try {
    const job = await JobService.getJobById(req.params.job_id);
    if (!job) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Job fetched successfully", job);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.forCampaign = async (req, res) => {
  try {
    const result = await JobService.getJobsForCampaign(req.params.campaign_id, req.query);
    return sendResponse(res, 1, "Campaign jobs fetched successfully", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};
