// Native Telegram "/" command menu definitions, registered via bot.setMyCommands().
// Grouped here for readability; Telegram itself shows one flat list per scope,
// so GENERAL/ACCOUNT/CAMPAIGN groupings below are organizational only.

const GENERAL = [
  { command: "start", description: "Open the control bot menu" },
  { command: "help", description: "Show help and available commands" },
  { command: "status", description: "View system status" },
  { command: "health", description: "View system health" },
];

const ACCOUNTS = [
  { command: "accounts", description: "List Telegram accounts" },
  { command: "account", description: "View account details" },
  { command: "add_account", description: "Add a new Telegram account" },
  { command: "verify_account", description: "Submit OTP to verify login" },
  { command: "discover_groups", description: "Discover groups for an account" },
  { command: "pause_account", description: "Pause a Telegram account" },
  { command: "resume_account", description: "Resume a paused account" },
  { command: "logout_account", description: "Log out a Telegram account" },
];

const CAMPAIGNS = [
  { command: "campaigns", description: "List campaigns" },
  { command: "campaign", description: "View campaign details" },
  { command: "create_campaign", description: "Guided: build a campaign step by step" },
  { command: "start_campaign", description: "Start a campaign" },
  { command: "pause_campaign", description: "Pause a campaign" },
  { command: "resume_campaign", description: "Resume a campaign" },
  { command: "stop_campaign", description: "Stop a campaign" },
];

const TEMPLATES = [
  { command: "templates", description: "List message templates" },
  { command: "add_template", description: "Guided: create a template (text + optional image)" },
];

const ANALYTICS = [{ command: "analytics", description: "View analytics overview" }];

const EMERGENCY = [
  { command: "emergency_stop", description: "Activate emergency stop" },
  { command: "emergency_resume", description: "Resume from emergency stop" },
];

// Telegram's native "/" menu shows one flat, ordered list (bot.setMyCommands
// only supports scoping by chat type / language, not sub-menus), so we
// register everything as a single default-scope list in a sensible order.
const ALL_COMMANDS = [...GENERAL, ...ACCOUNTS, ...TEMPLATES, ...CAMPAIGNS, ...ANALYTICS, ...EMERGENCY];

module.exports = { GENERAL, ACCOUNTS, TEMPLATES, CAMPAIGNS, ANALYTICS, EMERGENCY, ALL_COMMANDS };
