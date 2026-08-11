require("dotenv").config();

module.exports = {
  env: process.env.NODE_ENV || "development",
  port: parseInt(process.env.PORT, 10) || 5000,
  appUrl: process.env.APP_URL || "http://localhost:5000",

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  },

  telegram: {
    apiId: parseInt(process.env.TELEGRAM_API_ID, 10) || 0,
    apiHash: process.env.TELEGRAM_API_HASH || "",
    controlBotToken: process.env.TELEGRAM_CONTROL_BOT_TOKEN || "",
    controlGroupChatId: process.env.TELEGRAM_CONTROL_GROUP_ID || "",
  },

  session: {
    encryptionKey: process.env.SESSION_ENCRYPTION_KEY || "",
  },

  socket: {
    enabled: (process.env.SOCKET_ENABLED || "true") === "true",
  },

  scheduler: {
    enabled: (process.env.SCHEDULER_ENABLED || "true") === "true",
    pollIntervalMs: parseInt(process.env.SCHEDULER_POLL_INTERVAL_MS, 10) || 15000,
  },

  worker: {
    enabled: (process.env.WORKER_ENABLED || "true") === "true",
    pollIntervalMs: parseInt(process.env.WORKER_POLL_INTERVAL_MS, 10) || 5000,
  },

  defaults: {
    retryCount: parseInt(process.env.DEFAULT_RETRY_COUNT, 10) || 3,
    logRetentionDays: parseInt(process.env.LOG_RETENTION_DAYS, 10) || 30,
  },

  dailySummary: {
    enabled: (process.env.DAILY_SUMMARY_ENABLED || "true") === "true",
    hour: parseInt(process.env.DAILY_SUMMARY_HOUR, 10) || 9,
  },

  cors: {
    origin: process.env.CORS_ORIGIN || "*",
  },
};
