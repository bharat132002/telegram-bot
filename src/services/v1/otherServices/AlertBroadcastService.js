// Pushes live alerts (job failures, FloodWait, emergency stop, etc.) directly
// into the private control group, instead of the operator having to ask.
// Holds a reference to the running bot instance, set once from server.js
// (mirrors the SocketService.init pattern already used for the dashboard).
const config = require("../../../config/config");
const logger = require("../../../config/logger");

let botInstance = null;

function init(bot) {
  botInstance = bot;
}

const SEVERITY_ICON = { INFO: "ℹ️", WARNING: "⚠️", ERROR: "❌", CRITICAL: "🚨" };

// Called by NotificationService whenever it records a log with is_alert = true.
async function broadcast({ severity, message, error_code, campaign_id, account_id, job_id }) {
  if (!botInstance || !config.telegram.controlGroupChatId) return; // bot disabled or group not configured

  const icon = SEVERITY_ICON[severity] || "ℹ️";
  const lines = [`${icon} *${severity || "ALERT"}*`, message || "An alert was raised."];
  if (error_code) lines.push(`Code: \`${error_code}\``);
  const refs = [];
  if (campaign_id) refs.push(`Campaign #${campaign_id}`);
  if (account_id) refs.push(`Account #${account_id}`);
  if (job_id) refs.push(`Job #${job_id}`);
  if (refs.length) lines.push(refs.join(" · "));

  try {
    await botInstance.sendMessage(config.telegram.controlGroupChatId, lines.join("\n"), { parse_mode: "Markdown" });
  } catch (error) {
    logger.controlBot.error(`Failed to broadcast alert: ${error.message}`);
  }
}

module.exports = { init, broadcast };
