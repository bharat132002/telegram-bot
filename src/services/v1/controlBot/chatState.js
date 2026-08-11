// Tiny in-memory conversation state for the guided /add_account -> OTP flow.
// Keyed by chat.id — process-local, same lifetime as pendingLoginRegistry.
// This is interaction state only (which step the user is on), never business data.
const states = new Map();

function set(chatId, state) {
  states.set(chatId, { ...state, updatedAt: Date.now() });
}

function get(chatId) {
  return states.get(chatId) || null;
}

function clear(chatId) {
  states.delete(chatId);
}

module.exports = { set, get, clear };
