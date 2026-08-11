const fs = require("fs");
const path = require("path");

const LOG_DIR = path.join(__dirname, "..", "..", "logs");
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });

function write(channel, level, message, meta) {
  const line = JSON.stringify({
    time: new Date().toISOString(),
    level,
    message,
    meta: meta || undefined,
  });
  fs.appendFile(path.join(LOG_DIR, `${channel}.log`), line + "\n", () => {});
  const consoleFn = level === "error" ? console.error : console.log;
  consoleFn(`[${channel}] [${level.toUpperCase()}] ${message}`);
}

function makeChannelLogger(channel) {
  return {
    info: (msg, meta) => write(channel, "info", msg, meta),
    warn: (msg, meta) => write(channel, "warn", msg, meta),
    error: (msg, meta) => write(channel, "error", msg, meta),
  };
}

module.exports = {
  app: makeChannelLogger("application"),
  telegramClient: makeChannelLogger("telegram-client"),
  scheduler: makeChannelLogger("scheduler"),
  worker: makeChannelLogger("worker"),
  db: makeChannelLogger("database"),
  socket: makeChannelLogger("socket"),
  controlBot: makeChannelLogger("control-bot"),
};
