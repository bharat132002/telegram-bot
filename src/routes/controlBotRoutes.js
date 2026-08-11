const express = require("express");
const router = express.Router();
const sendResponse = require("../helpers/sendResponse");
const botState = require("../services/v1/controlBot/botState");

// The control bot runs via long-polling (node-telegram-bot-api) started in
// server.js — it does not need inbound HTTP routes for normal operation.
// This route exists only as a lightweight health/status check for the bot process.
router.get("/status", (req, res) => {
  return sendResponse(res, 1, "Control bot status", { running: botState.isRunning() });
});

module.exports = router;
