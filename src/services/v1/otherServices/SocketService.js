let ioInstance = null;

function init(io) {
  ioInstance = io;
}

// Emits an event to all connected dashboard clients. Safe no-op if
// Socket.io has not been initialized (e.g. disabled via config).
function emit(event, payload) {
  if (!ioInstance) return;
  ioInstance.emit(event, payload);
}

module.exports = { init, emit };
