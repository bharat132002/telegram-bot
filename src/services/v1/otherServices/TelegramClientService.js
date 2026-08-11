const { TelegramClient } = require("telegram");
const { StringSession } = require("telegram/sessions");
const telegramConfig = require("../../../config/telegram");
const logger = require("../../../config/logger");
const { sealSession, openSession } = require("../../../helpers/sessionHelper");
const { normalizeTelegramError } = require("../../../utils/telegramErrorHelper");

// In-memory registry of live GramJS clients, keyed by telegram_accounts.id.
// This is intentionally process-local: on restart, SessionRestoreService
// re-hydrates clients from the encrypted sessions stored in Postgres.
const activeClients = new Map();

function assertConfigured() {
  if (!telegramConfig.apiId || !telegramConfig.apiHash) {
    throw new Error("TELEGRAM_API_ID / TELEGRAM_API_HASH are not configured");
  }
}

// Step 1: start an authorized login for a phone number. Returns a client
// kept alive in memory (not yet persisted) plus whatever GramJS needs to
// complete the OTP step. Caller is responsible for calling submitOtp next.
async function startPhoneLogin(phoneNumber, sendCodeCallback) {
  assertConfigured();
  const client = new TelegramClient(new StringSession(""), telegramConfig.apiId, telegramConfig.apiHash, {
    connectionRetries: telegramConfig.connectionRetries,
  });
  await client.connect();
  const result = await client.sendCode(
    { apiId: telegramConfig.apiId, apiHash: telegramConfig.apiHash },
    phoneNumber
  );
  if (sendCodeCallback) sendCodeCallback(result);
  return { client, phoneCodeHash: result.phoneCodeHash };
}

// Step 2: complete login with the OTP (and 2FA password if enabled).
// Returns { sessionString, me } on success. Never persists the OTP.
async function completePhoneLogin(client, phoneNumber, phoneCodeHash, code, password) {
  await client.invoke(
    new (require("telegram/tl").Api.auth.SignIn)({
      phoneNumber,
      phoneCodeHash,
      phoneCode: code,
    })
  ).catch(async (err) => {
    const msg = (err && err.errorMessage) || "";
    if (msg.includes("SESSION_PASSWORD_NEEDED") && password) {
      const { computeCheck } = require("telegram/Password");
      const passwordInfo = await client.invoke(new (require("telegram/tl").Api.account.GetPassword)());
      const check = await computeCheck(passwordInfo, password);
      await client.invoke(new (require("telegram/tl").Api.auth.CheckPassword)({ password: check }));
    } else {
      throw err;
    }
  });

  const me = await client.getMe();
  const sessionString = client.session.save();
  return { sessionString, me };
}

// Restores (or returns cached) a live client for a persisted account row.
async function getOrRestoreClient(accountRow) {
  assertConfigured();
  if (activeClients.has(accountRow.id)) return activeClients.get(accountRow.id);
  if (!accountRow.session_ciphertext) throw new Error("No session stored for this account");

  const sessionString = openSession(accountRow.session_ciphertext);
  const client = new TelegramClient(new StringSession(sessionString), telegramConfig.apiId, telegramConfig.apiHash, {
    connectionRetries: telegramConfig.connectionRetries,
  });
  await client.connect();
  const isAuthorized = await client.isUserAuthorized();
  if (!isAuthorized) {
    activeClients.delete(accountRow.id);
    throw new Error("SESSION_EXPIRED");
  }
  activeClients.set(accountRow.id, client);
  return client;
}

async function disconnectClient(accountId) {
  const client = activeClients.get(accountId);
  if (client) {
    try { await client.disconnect(); } catch (e) { /* ignore */ }
    activeClients.delete(accountId);
  }
}

function sealForStorage(sessionString) {
  return sealSession(sessionString);
}

// Fetch dialog list (joined groups/channels) for group discovery.
async function fetchJoinedGroups(client) {
  const dialogs = await client.getDialogs({ limit: 500 });
  return dialogs
    .filter((d) => d.isGroup || d.isChannel)
    .map((d) => ({
      telegram_chat_id: d.id ? d.id.toString() : null,
      title: d.title || d.name || null,
      username: (d.entity && d.entity.username) || null,
      group_type: d.isChannel ? "CHANNEL" : "GROUP",
      member_count: (d.entity && d.entity.participantsCount) || null,
    }))
    .filter((g) => g.telegram_chat_id);
}

// Sends a message to a target group/chat. Returns normalized result;
// throws a normalized error object on failure (never a raw stack).
async function sendMessage(client, telegramChatId, messageText) {
  try {
    await client.sendMessage(telegramChatId, { message: messageText });
    return { success: true };
  } catch (error) {
    const normalized = normalizeTelegramError(error);
    logger.telegramClient.error("send_message_failed", { telegramChatId, code: normalized.code });
    const err = new Error(normalized.message);
    err.code = normalized.code;
    err.waitSeconds = normalized.waitSeconds;
    throw err;
  }
}

// Downloads an image from any public URL (CDN, S3, etc.) with a hard
// timeout, and returns it as a Buffer. Never throws past this function —
// callers must treat a null return as "no image", not an error.
async function downloadImageSafely(imageUrl, timeoutMs = 8000) {
  if (!imageUrl) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(imageUrl, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) throw new Error(`Not an image (content-type: ${contentType})`);
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (!buffer.length) throw new Error("Empty image response");
    return buffer;
  } catch (error) {
    logger.telegramClient.warn(`Image download failed, will fall back to text-only: ${error.message}`, { imageUrl });
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

// Sends a template's message with its image if one is set and reachable.
// GUARANTEE: an image problem (bad URL, timeout, host down, not-an-image,
// Telegram rejecting the file, etc.) never fails the job and never sends a
// blank/broken message — it silently falls back to a plain text send. Only
// a genuine failure of the final text send throws (normalized, as above).
async function sendMessageWithOptionalImage(client, telegramChatId, messageText, imageUrl) {
  if (imageUrl) {
    const buffer = await downloadImageSafely(imageUrl);
    if (buffer) {
      try {
        await client.sendFile(telegramChatId, { file: buffer, caption: messageText || "" });
        return { success: true, sent_with_image: true };
      } catch (error) {
        // Telegram rejected the file itself (too large, banned format, etc.)
        // — fall through to a plain text send rather than failing the job.
        logger.telegramClient.warn(`sendFile failed, falling back to text-only: ${error.message}`, { telegramChatId });
      }
    }
  }
  const result = await sendMessage(client, telegramChatId, messageText); // throws normalized on real failure
  return { ...result, sent_with_image: false };
}

module.exports = {
  startPhoneLogin,
  completePhoneLogin,
  getOrRestoreClient,
  disconnectClient,
  sealForStorage,
  fetchJoinedGroups,
  sendMessage,
  sendMessageWithOptionalImage,
  downloadImageSafely,
  activeClients,
};
