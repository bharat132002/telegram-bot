const telegramErrors = require("../constants/telegramErrors");

// Normalizes a raw error (thrown by GramJS/node-telegram-bot-api) into
// { code, message, waitSeconds } without leaking secrets or stack traces.
function normalizeTelegramError(error) {
  const raw = (error && (error.errorMessage || error.message || "")) || "";
  const upper = raw.toUpperCase();

  if (upper.includes("FLOOD_WAIT")) {
    const seconds = parseInt((error.seconds || (raw.match(/(\d+)/) || [])[1]) || "0", 10);
    return { code: telegramErrors.FLOOD_WAIT, message: "Telegram flood wait triggered", waitSeconds: seconds };
  }
  if (upper.includes("PEER_FLOOD")) {
    return { code: telegramErrors.PEER_FLOOD, message: "Telegram peer flood restriction", waitSeconds: 3600 };
  }
  if (upper.includes("SLOWMODE_WAIT")) {
    const seconds = parseInt((raw.match(/(\d+)/) || [])[1] || "30", 10);
    return { code: telegramErrors.SLOWMODE_WAIT, message: "Group slow mode active", waitSeconds: seconds };
  }
  if (upper.includes("USER_DEACTIVATED_BAN")) {
    return { code: telegramErrors.USER_DEACTIVATED_BAN, message: "Account banned by Telegram", waitSeconds: 0 };
  }
  if (upper.includes("USER_DEACTIVATED")) {
    return { code: telegramErrors.USER_DEACTIVATED, message: "Account deactivated", waitSeconds: 0 };
  }
  if (upper.includes("AUTH_KEY_UNREGISTERED")) {
    return { code: telegramErrors.AUTH_KEY_UNREGISTERED, message: "Session no longer valid", waitSeconds: 0 };
  }
  if (upper.includes("SESSION_REVOKED")) {
    return { code: telegramErrors.SESSION_REVOKED, message: "Session revoked", waitSeconds: 0 };
  }
  if (upper.includes("SESSION_EXPIRED")) {
    return { code: telegramErrors.SESSION_EXPIRED, message: "Session expired", waitSeconds: 0 };
  }
  if (upper.includes("CHAT_WRITE_FORBIDDEN")) {
    return { code: telegramErrors.CHAT_WRITE_FORBIDDEN, message: "Not allowed to write in this group", waitSeconds: 0 };
  }
  if (upper.includes("CHANNEL_PRIVATE")) {
    return { code: telegramErrors.CHANNEL_PRIVATE, message: "Group is private/inaccessible", waitSeconds: 0 };
  }
  if (upper.includes("USER_BANNED_IN_CHANNEL")) {
    return { code: telegramErrors.USER_BANNED_IN_CHANNEL, message: "Account banned in this group", waitSeconds: 0 };
  }
  if (upper.includes("NETWORK") || upper.includes("TIMEOUT") || upper.includes("ECONN")) {
    return { code: telegramErrors.NETWORK_ERROR, message: "Network error contacting Telegram", waitSeconds: 30 };
  }

  return { code: telegramErrors.UNKNOWN_ERROR, message: "Unrecognized Telegram error", waitSeconds: 60 };
}

function isTerminal(code) {
  return telegramErrors.TERMINAL_ERRORS.includes(code);
}

module.exports = { normalizeTelegramError, isTerminal };
