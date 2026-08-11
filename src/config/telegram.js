const config = require("./config");

module.exports = {
  apiId: config.telegram.apiId,
  apiHash: config.telegram.apiHash,
  controlBotToken: config.telegram.controlBotToken,
  controlGroupChatId: config.telegram.controlGroupChatId,
  connectionRetries: 5,
};
