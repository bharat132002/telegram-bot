require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Server: SocketIOServer } = require('socket.io');
const TelegramBot = require('node-telegram-bot-api');

const config = require('./config/config');
const logger = require('./config/logger');
const sequelize = require('./config/db');
const sendResponse = require('./helpers/sendResponse');
const errorHandler = require('./middleware/v1/errorHandler');

const adminRoutes = require('./routes/adminRoutes');
const controlBotRoutes = require('./routes/controlBotRoutes');

const SocketService = require('./services/v1/otherServices/SocketService');
const AlertBroadcastService = require('./services/v1/otherServices/AlertBroadcastService');
const DailySummaryService = require('./services/v1/otherServices/DailySummaryService');
const HealthService = require('./services/v1/otherServices/HealthService');
const RecoveryService = require('./services/v1/otherServices/RecoveryService');
const { startJobWorker, stopJobWorker } = require('./workers/JobWorker');
const {
  startSchedulerWorker,
  stopSchedulerWorker,
} = require('./workers/SchedulerWorker');
const { ControlBotController } = require('./controllers/v1/controlBot');
const botState = require('./services/v1/controlBot/botState');

const app = express();
const server = http.createServer(app);

// ---------------- Core middleware ----------------
app.use(helmet());
app.use(cors({ origin: config.cors.origin }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/v1/admin/login', authLimiter);

// ---------------- Routes ----------------
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/control-bot', controlBotRoutes);

app.get('/', (req, res) =>
  sendResponse(res, 1, 'Telegram Automation Control Platform API is running', {
    docs: '/api/v1/admin/system/health',
  }),
);

app.use((req, res) => sendResponse(res, 0, 'Route not found', null, 404));
app.use(errorHandler);

// ---------------- Socket.io ----------------
let io = null;
if (config.socket.enabled) {
  io = new SocketIOServer(server, { cors: { origin: config.cors.origin } });
  io.on('connection', (socket) => {
    logger.socket.info(`Client connected: ${socket.id}`);
    socket.on('disconnect', () =>
      logger.socket.info(`Client disconnected: ${socket.id}`),
    );
  });
  SocketService.init(io);
}

// ---------------- Control Bot (long polling) ----------------
let controlBotInstance = null;
async function startControlBot() {
  if (!config.telegram.controlBotToken) {
    logger.controlBot.warn(
      'TELEGRAM_CONTROL_BOT_TOKEN not set — control bot disabled',
    );
    return;
  }
  controlBotInstance = new TelegramBot(config.telegram.controlBotToken, {
    polling: true,
  });
  controlBotInstance.on('message', (msg) => {
    ControlBotController.handleMessage(controlBotInstance, msg).catch((err) => {
      logger.controlBot.error(err.stack || err.message || JSON.stringify(err), {
        error: {
          message: err.message,
          stack: err.stack,
          code: err.code,
          context: 'handleMessage',
          chatId: msg?.chat?.id,
        },
      });
    });
  });

  controlBotInstance.on('callback_query', (query) => {
    ControlBotController.handleCallbackQuery(controlBotInstance, query).catch(
      (err) => {
        logger.controlBot.error(
          err.stack || err.message || JSON.stringify(err),
          {
            error: {
              message: err.message,
              stack: err.stack,
              code: err.code,
              context: 'handleCallbackQuery',
              queryData: query?.data,
            },
          },
        );
      },
    );
  });

  controlBotInstance.on('polling_error', (err) => {
    logger.controlBot.error(err.stack || err.message || JSON.stringify(err), {
      error: {
        message: err.message,
        stack: err.stack,
        code: err.code,
      },
    });
  });
  await ControlBotController.registerBotCommands(controlBotInstance); // native "/" command menu

  AlertBroadcastService.init(controlBotInstance); // live failure/FloodWait push alerts
  DailySummaryService.init(controlBotInstance);
  if (config.dailySummary.enabled)
    DailySummaryService.start(config.dailySummary.hour);

  botState.setRunning(true);
  logger.controlBot.info('Control bot started (long polling)');
}

function stopControlBot() {
  if (controlBotInstance) {
    controlBotInstance.stopPolling();
    botState.setRunning(false);
  }
  DailySummaryService.stop();
}

// ---------------- Startup sequence ----------------
async function start() {
  try {
    await sequelize.authenticate();
    logger.db.info('Database connection established');
  } catch (error) {
    logger.db.error(`Database connection failed: ${error.message}`);
    console.error(
      '\nFATAL: Could not connect to PostgreSQL. Check your .env DB_* values.\n',
    );
    process.exit(1);
  }

  await RecoveryService.reconcileStaleJobs();

  server.listen(config.port, () => {
    logger.app.info(`Server listening on port ${config.port} [${config.env}]`);
    console.log(`\nTelegram Automation Control Platform`);
    console.log(`Local API: http://localhost:${config.port}/api/v1`);
    console.log(
      `Health:    http://localhost:${config.port}/api/v1/admin/system/health\n`,
    );
  });

  startSchedulerWorker();
  startJobWorker();
  HealthService.start(60000);
  await startControlBot();
}

start();

// ---------------- Graceful shutdown ----------------
async function shutdown(signal) {
  logger.app.info(`${signal} received — shutting down gracefully`);
  stopSchedulerWorker();
  stopJobWorker();
  HealthService.stop();
  stopControlBot();
  if (io) io.close();
  server.close(async () => {
    try {
      await sequelize.close();
    } finally {
      process.exit(0);
    }
  });
  // Force-exit if something hangs
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

module.exports = { app, server };
