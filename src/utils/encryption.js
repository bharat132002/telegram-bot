const crypto = require("crypto");
const config = require("../config/config");

const ALGORITHM = "aes-256-gcm";

function getKeyBuffer() {
  const key = config.session.encryptionKey;
  if (!key || key.length < 64) {
    throw new Error(
      "SESSION_ENCRYPTION_KEY is missing or invalid. It must be a 64-character hex string (32 bytes)."
    );
  }
  return Buffer.from(key, "hex");
}

// Encrypts a Telegram session string. Returns a single ciphertext string
// storing iv + authTag + data, safe to persist in telegram_accounts.session_ciphertext
function encryptSession(plainText) {
  const key = getKeyBuffer();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString("base64");
}

function decryptSession(cipherTextBase64) {
  const key = getKeyBuffer();
  const buffer = Buffer.from(cipherTextBase64, "base64");
  const iv = buffer.subarray(0, 12);
  const authTag = buffer.subarray(12, 28);
  const encrypted = buffer.subarray(28);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString("utf8");
}

function generateEncryptionKey() {
  return crypto.randomBytes(32).toString("hex");
}

module.exports = { encryptSession, decryptSession, generateEncryptionKey };
