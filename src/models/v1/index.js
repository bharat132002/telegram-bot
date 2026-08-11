const sequelize = require("../../config/db");

const UsersPermissions = require("./UsersPermissions");
const TelegramAccount = require("./TelegramAccount");
const TelegramGroup = require("./TelegramGroup");
const MessageTemplate = require("./MessageTemplate");
const Campaign = require("./Campaign");
const Schedule = require("./Schedule");
const Job = require("./Job");
const ExecutionLog = require("./ExecutionLog");
const AnalyticsDaily = require("./AnalyticsDaily");
const EmergencyControl = require("./EmergencyControl");
const AuditLog = require("./AuditLog");
const SystemSetting = require("./SystemSetting");
const SystemHealth = require("./SystemHealth");

// ---- Associations (logical FKs; enforced at DB level via migrations) ----
MessageTemplate.belongsTo(UsersPermissions, { foreignKey: "created_by", as: "creator" });

Campaign.belongsTo(MessageTemplate, { foreignKey: "template_id", as: "template" });
Campaign.belongsTo(Schedule, { foreignKey: "schedule_id", as: "schedule" });
Campaign.belongsTo(UsersPermissions, { foreignKey: "created_by", as: "creator" });
Campaign.hasMany(Job, { foreignKey: "campaign_id", as: "jobs" });

Job.belongsTo(Campaign, { foreignKey: "campaign_id", as: "campaign" });
Job.belongsTo(TelegramAccount, { foreignKey: "account_id", as: "account" });
Job.belongsTo(TelegramGroup, { foreignKey: "group_id", as: "group" });

ExecutionLog.belongsTo(Job, { foreignKey: "job_id", as: "job" });
ExecutionLog.belongsTo(Campaign, { foreignKey: "campaign_id", as: "campaign" });
ExecutionLog.belongsTo(TelegramAccount, { foreignKey: "account_id", as: "account" });
ExecutionLog.belongsTo(TelegramGroup, { foreignKey: "group_id", as: "group" });

AnalyticsDaily.belongsTo(TelegramAccount, { foreignKey: "account_id", as: "account" });
AnalyticsDaily.belongsTo(Campaign, { foreignKey: "campaign_id", as: "campaign" });

AuditLog.belongsTo(UsersPermissions, { foreignKey: "user_id", as: "user" });

module.exports = {
  sequelize,
  UsersPermissions,
  TelegramAccount,
  TelegramGroup,
  MessageTemplate,
  Campaign,
  Schedule,
  Job,
  ExecutionLog,
  AnalyticsDaily,
  EmergencyControl,
  AuditLog,
  SystemSetting,
  SystemHealth,
};
