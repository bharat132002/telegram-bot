const PERMISSIONS = [
  "account_view", "account_add", "account_connect", "account_logout",
  "account_pause", "account_resume", "account_delete",
  "group_view", "group_refresh",
  "template_view", "template_create", "template_update", "template_delete",
  "campaign_view", "campaign_create", "campaign_start", "campaign_pause",
  "campaign_resume", "campaign_stop",
  "schedule_view", "schedule_create", "schedule_update",
  "job_view", "logs_view", "analytics_view",
  "emergency_stop", "emergency_resume",
  "system_health_view", "user_manage", "permission_manage",
];

// Default permission sets per role. OWNER/ADMIN implicitly get everything
// via the ValidateAdmin middleware; these are used to seed permissions_json.
const ROLE_DEFAULT_PERMISSIONS = {
  OWNER: PERMISSIONS,
  ADMIN: PERMISSIONS,
  OPERATOR: PERMISSIONS.filter((p) => !["user_manage", "permission_manage", "account_delete"].includes(p)),
  VIEWER: PERMISSIONS.filter((p) => p.endsWith("_view")),
};

module.exports = { PERMISSIONS, ROLE_DEFAULT_PERMISSIONS };
