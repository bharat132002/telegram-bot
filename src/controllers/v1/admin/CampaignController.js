const sendResponse = require("../../../helpers/sendResponse");
const messages = require("../../../constants/messages");
const { friendlyErrorMessage } = require("../../../helpers/errorMessageHelper");
const { CampaignService } = require("../../../services/v1/admin");

exports.list = async (req, res) => {
  try {
    const result = await CampaignService.listCampaigns(req.query);
    return sendResponse(res, 1, "Campaigns fetched successfully", result);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.getOne = async (req, res) => {
  try {
    const campaign = await CampaignService.getCampaignById(req.params.campaign_id);
    if (!campaign) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Campaign fetched successfully", campaign);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.create = async (req, res) => {
  try {
    const campaign = await CampaignService.createCampaign(req.body, req.user.id);
    return sendResponse(res, 1, "Campaign created successfully", campaign);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.dryRun = async (req, res) => {
  try {
    const campaign = await CampaignService.runDryRun(req.params.campaign_id);
    if (!campaign) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Dry run completed", campaign);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.start = async (req, res) => {
  try {
    const result = await CampaignService.startCampaign(req.params.campaign_id, req.user.id);
    if (!result) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Campaign started successfully", result);
  } catch (error) {
    return sendResponse(res, 0, error.safeMessage || friendlyErrorMessage(error, messages.GENERIC_FAILURE), null, error.statusCode || 400);
  }
};

exports.pause = async (req, res) => {
  try {
    const campaign = await CampaignService.pauseCampaign(req.params.campaign_id, req.user.id);
    if (!campaign) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Campaign paused successfully", campaign);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.resume = async (req, res) => {
  try {
    const campaign = await CampaignService.resumeCampaign(req.params.campaign_id, req.user.id);
    if (!campaign) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Campaign resumed successfully", campaign);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};

exports.stop = async (req, res) => {
  try {
    const campaign = await CampaignService.stopCampaign(req.params.campaign_id, req.user.id);
    if (!campaign) return sendResponse(res, 0, messages.NOT_FOUND, null, 404);
    return sendResponse(res, 1, "Campaign stopped successfully", campaign);
  } catch (error) {
    return sendResponse(res, 0, friendlyErrorMessage(error, messages.GENERIC_FAILURE));
  }
};
