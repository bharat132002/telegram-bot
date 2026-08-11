// Tiny shared state so routes can report control-bot status without a
// circular require on server.js.
let running = false;
module.exports = {
  setRunning: (v) => { running = v; },
  isRunning: () => running,
};
