// Shared in-memory registry of in-flight (not-yet-persisted) GramJS login
// clients, keyed by telegram_accounts.id. Used by BOTH the REST
// TelegramAccountController and the Telegram ControlBotController so a
// login started from one surface can be completed from either.
// Process-local by design — same lifetime as TelegramClientService.activeClients.
const pendingLoginClients = new Map();

module.exports = pendingLoginClients;
