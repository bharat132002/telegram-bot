function safeJsonParse(value, fallback) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch (e) {
    return fallback;
  }
}

function toArray(value) {
  if (Array.isArray(value)) return value;
  return safeJsonParse(value, []);
}

module.exports = { safeJsonParse, toArray };
