const config = require("../../../config/config");
const { UsersPermissions } = require("../../../models/v1");

// Verifies the incoming Telegram control-bot message came from the
// authorized private control group AND from a registered, active user.
async function authorizeControlBotMessage(msg) {
  const chatId = String(msg.chat.id);
  if (config.telegram.controlGroupChatId && chatId !== String(config.telegram.controlGroupChatId)) {
    return { authorized: false, reason: "Unauthorized chat" };
  }

  const telegramUserId = msg.from && msg.from.id;
  const user = await UsersPermissions.findOne({ where: { telegram_user_id: telegramUserId } });
  if (!user || !user.is_active) {
    return { authorized: false, reason: "Unauthorized user" };
  }

  return { authorized: true, user };
}

function hasPermission(user, permissionKey) {
  if (user.role === "OWNER" || user.role === "ADMIN") return true;
  const perms = user.permissions_json || {};
  return Array.isArray(perms) ? perms.includes(permissionKey) : !!perms[permissionKey];
}

module.exports = { authorizeControlBotMessage, hasPermission };
