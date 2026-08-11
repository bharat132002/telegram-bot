// Sends one automatic daily summary message to the control group — jobs run,
// success/fail counts, active accounts — so operators don't have to ask.
// Process-local "last sent" tracking: if the server restarts right around the
// scheduled hour it may send once more than intended, but never spams (checked
// on a 30-minute tick, only fires once the date actually changes).
const config = require("../../../config/config");
const logger = require("../../../config/logger");
const { progressBar } = require("../../../utils/botFormatting");

let botInstance = null;
let timer = null;
let lastSentDateKey = null;

function init(bot) {
  botInstance = bot;
}

function todayKey(hour) {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

async function sendSummary() {
  if (!botInstance || !config.telegram.controlGroupChatId) return;

  const admin = require("../admin");
  const [overview, status] = await Promise.all([
    admin.AnalyticsService.overview(),
    admin.SystemService.getStatus(),
  ]);

  const lines = [
    "📅 *Daily Summary*",
    "",
    `Jobs total: ${overview.jobs_total}`,
    `✅ Success: ${overview.jobs_success}   ❌ Failed: ${overview.jobs_failed}`,
    `Success rate: ${progressBar(overview.success_rate)}`,
    "",
    `📱 Active accounts: ${status.active_accounts}`,
    `⏳ Pending jobs: ${status.pending_jobs}`,
  ];

  try {
    await botInstance.sendMessage(config.telegram.controlGroupChatId, lines.join("\n"), { parse_mode: "Markdown" });
  } catch (error) {
    logger.controlBot.error(`Failed to send daily summary: ${error.message}`);
  }
}

async function tick(targetHour) {
  const now = new Date();
  if (now.getHours() !== targetHour) return;
  const key = todayKey();
  if (key === lastSentDateKey) return; // already sent today
  lastSentDateKey = key;
  await sendSummary().catch((e) => logger.controlBot.error(e.message));
}

function start(targetHour = 9) {
  if (timer) return;
  timer = setInterval(() => tick(targetHour), 30 * 60 * 1000); // check every 30 min
  logger.controlBot.info(`Daily summary scheduled for ~${targetHour}:00 server time`);
}

function stop() {
  if (timer) { clearInterval(timer); timer = null; }
}

module.exports = { init, start, stop, sendSummary };
