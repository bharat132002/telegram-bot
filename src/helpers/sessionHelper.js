const { encryptSession, decryptSession } = require("../utils/encryption");

// Wraps encryption so future changes to the encryption strategy (e.g. KMS)
// only need to happen in one place. encryption_key_ref currently stores a
// static local reference; in production this can point to an external
// secret manager entry instead of implying the key itself.
function sealSession(rawSessionString) {
  return {
    session_ciphertext: encryptSession(rawSessionString),
    encryption_key_ref: "local-aes-256-gcm",
  };
}

function openSession(sessionCiphertext) {
  return decryptSession(sessionCiphertext);
}

module.exports = { sealSession, openSession };
