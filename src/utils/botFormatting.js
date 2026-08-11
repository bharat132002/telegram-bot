// Small, dependency-free formatting helpers for the control bot's UI layer.

// Renders a 10-block text progress bar, e.g. progressBar(62) -> "██████░░░░ 62%"
function progressBar(percent, size = 10) {
  const pct = Math.max(0, Math.min(100, Number(percent) || 0));
  const filled = Math.round((pct / 100) * size);
  return "█".repeat(filled) + "░".repeat(size - filled) + ` ${pct.toFixed(0)}%`;
}

// Time-of-day greeting in the given IANA timezone (defaults to server local time).
function timeGreeting(timezone) {
  const hour = timezone
    ? Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: timezone }).format(new Date()))
    : new Date().getHours();
  if (hour < 5) return "🌙 Good night";
  if (hour < 12) return "🌅 Good morning";
  if (hour < 17) return "☀️ Good afternoon";
  if (hour < 21) return "🌇 Good evening";
  return "🌙 Good night";
}

module.exports = { progressBar, timeGreeting };
