const express = require("express");
const router = express.Router();

const validateJwtToken = require("../middleware/v1/validateJwtToken");
const { requirePermission } = require("../middleware/v1/admin/ValidateAdmin");
const {
  UserValidation, TelegramAccountValidation, TelegramGroupValidation,
  MessageTemplateValidation, CampaignValidation, ScheduleValidation,
} = require("../middleware/v1/admin");

const {
  AuthController, UserController, TelegramAccountController, TelegramGroupController,
  MessageTemplateController, CampaignController, ScheduleController, JobController,
  AnalyticsController, SystemController,
} = require("../controllers/v1/admin");

// ---------------- AUTH ----------------
router.post("/login", AuthController.login);
router.post("/logout", validateJwtToken, AuthController.logout);
router.get("/me", validateJwtToken, AuthController.me);

// ---------------- USERS ----------------
router.get("/users", validateJwtToken, requirePermission("user_manage"), UserController.list);
router.get("/users/:user_id", validateJwtToken, requirePermission("user_manage"), UserValidation.userIdParam, UserController.getOne);
router.post("/users", validateJwtToken, requirePermission("user_manage"), UserValidation.createUser, UserController.create);
router.post("/update-user", validateJwtToken, requirePermission("user_manage"), UserController.update);
router.post("/update-user-permissions", validateJwtToken, requirePermission("permission_manage"), UserValidation.updatePermissions, UserController.updatePermissions);

// ---------------- TELEGRAM ACCOUNTS ----------------
router.get("/telegram-accounts", validateJwtToken, requirePermission("account_view"), TelegramAccountController.list);
router.get("/telegram-accounts/:account_id", validateJwtToken, requirePermission("account_view"), TelegramAccountValidation.accountIdParam, TelegramAccountController.getOne);
router.post("/telegram-accounts", validateJwtToken, requirePermission("account_add"), TelegramAccountValidation.createAccount, TelegramAccountController.create);
router.post("/telegram-accounts/:account_id/connect", validateJwtToken, requirePermission("account_connect"), TelegramAccountValidation.connectAccount, TelegramAccountController.connect);
router.post("/telegram-accounts/:account_id/logout", validateJwtToken, requirePermission("account_logout"), TelegramAccountValidation.accountIdParam, TelegramAccountController.logout);
router.post("/telegram-accounts/:account_id/pause", validateJwtToken, requirePermission("account_pause"), TelegramAccountValidation.accountIdParam, TelegramAccountController.pause);
router.post("/telegram-accounts/:account_id/resume", validateJwtToken, requirePermission("account_resume"), TelegramAccountValidation.accountIdParam, TelegramAccountController.resume);
router.post("/telegram-accounts/:account_id/reconnect", validateJwtToken, requirePermission("account_connect"), TelegramAccountValidation.accountIdParam, TelegramAccountController.reconnect);
router.post("/telegram-accounts/:account_id/discover-groups", validateJwtToken, requirePermission("group_refresh"), TelegramAccountValidation.accountIdParam, TelegramAccountController.discoverGroups);
router.post("/telegram-accounts/:account_id/delete", validateJwtToken, requirePermission("account_delete"), TelegramAccountValidation.accountIdParam, TelegramAccountController.remove);

// ---------------- TELEGRAM GROUPS ----------------
router.get("/telegram-groups", validateJwtToken, requirePermission("group_view"), TelegramGroupController.list);
router.get("/telegram-groups/:group_id", validateJwtToken, requirePermission("group_view"), TelegramGroupValidation.groupIdParam, TelegramGroupController.getOne);
router.get("/telegram-accounts/:account_id/groups", validateJwtToken, requirePermission("group_view"), TelegramGroupValidation.accountIdParam, TelegramGroupController.groupsForAccount);

// ---------------- MESSAGE TEMPLATES ----------------
router.get("/message-templates", validateJwtToken, requirePermission("template_view"), MessageTemplateController.list);
router.get("/message-templates/:template_id", validateJwtToken, requirePermission("template_view"), MessageTemplateValidation.templateIdParam, MessageTemplateController.getOne);
router.post("/message-templates", validateJwtToken, requirePermission("template_create"), MessageTemplateValidation.createTemplate, MessageTemplateController.create);
router.post("/update-message-template", validateJwtToken, requirePermission("template_update"), MessageTemplateValidation.updateTemplate, MessageTemplateController.update);
router.post("/delete-message-template", validateJwtToken, requirePermission("template_delete"), MessageTemplateController.remove);

// ---------------- CAMPAIGNS ----------------
router.get("/campaigns", validateJwtToken, requirePermission("campaign_view"), CampaignController.list);
router.get("/campaigns/:campaign_id", validateJwtToken, requirePermission("campaign_view"), CampaignValidation.campaignIdParam, CampaignController.getOne);
router.post("/campaigns", validateJwtToken, requirePermission("campaign_create"), CampaignValidation.createCampaign, CampaignController.create);
router.post("/campaigns/:campaign_id/dry-run", validateJwtToken, requirePermission("campaign_view"), CampaignValidation.campaignIdParam, CampaignController.dryRun);
router.post("/campaigns/:campaign_id/start", validateJwtToken, requirePermission("campaign_start"), CampaignValidation.campaignIdParam, CampaignController.start);
router.post("/campaigns/:campaign_id/pause", validateJwtToken, requirePermission("campaign_pause"), CampaignValidation.campaignIdParam, CampaignController.pause);
router.post("/campaigns/:campaign_id/resume", validateJwtToken, requirePermission("campaign_resume"), CampaignValidation.campaignIdParam, CampaignController.resume);
router.post("/campaigns/:campaign_id/stop", validateJwtToken, requirePermission("campaign_stop"), CampaignValidation.campaignIdParam, CampaignController.stop);

// ---------------- SCHEDULES ----------------
router.get("/schedules", validateJwtToken, requirePermission("schedule_view"), ScheduleController.list);
router.get("/schedules/:schedule_id", validateJwtToken, requirePermission("schedule_view"), ScheduleValidation.scheduleIdParam, ScheduleController.getOne);
router.post("/schedules", validateJwtToken, requirePermission("schedule_create"), ScheduleValidation.createSchedule, ScheduleController.create);
router.post("/schedules/:schedule_id/activate", validateJwtToken, requirePermission("schedule_update"), ScheduleValidation.scheduleIdParam, ScheduleController.activate);
router.post("/schedules/:schedule_id/deactivate", validateJwtToken, requirePermission("schedule_update"), ScheduleValidation.scheduleIdParam, ScheduleController.deactivate);

// ---------------- JOBS ----------------
router.get("/jobs", validateJwtToken, requirePermission("job_view"), JobController.list);
router.get("/jobs/:job_id", validateJwtToken, requirePermission("job_view"), JobController.getOne);
router.get("/campaigns/:campaign_id/jobs", validateJwtToken, requirePermission("job_view"), JobController.forCampaign);

// ---------------- EXECUTION LOGS ----------------
router.get("/execution-logs", validateJwtToken, requirePermission("logs_view"), AnalyticsController.listExecutionLogs);
router.get("/execution-logs/:log_id", validateJwtToken, requirePermission("logs_view"), AnalyticsController.getExecutionLog);

// ---------------- ANALYTICS ----------------
router.get("/analytics/overview", validateJwtToken, requirePermission("analytics_view"), AnalyticsController.overview);
router.get("/analytics/daily", validateJwtToken, requirePermission("analytics_view"), AnalyticsController.daily);
router.get("/analytics/accounts", validateJwtToken, requirePermission("analytics_view"), AnalyticsController.perAccount);
router.get("/analytics/campaigns", validateJwtToken, requirePermission("analytics_view"), AnalyticsController.perCampaign);

// ---------------- SYSTEM ----------------
router.get("/system/health", validateJwtToken, requirePermission("system_health_view"), SystemController.health);
router.get("/system/status", validateJwtToken, requirePermission("system_health_view"), SystemController.status);
router.post("/emergency-stop", validateJwtToken, requirePermission("emergency_stop"), SystemController.emergencyStop);
router.post("/emergency-resume", validateJwtToken, requirePermission("emergency_resume"), SystemController.emergencyResume);

module.exports = router;
