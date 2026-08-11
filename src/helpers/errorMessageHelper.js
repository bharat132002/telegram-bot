// Turns raw Sequelize errors into safe, specific, user-facing messages
// instead of leaking Sequelize's own generic wording (e.g. its
// UniqueConstraintError.message is literally "Validation error" with no
// indication of which field — this makes it say what actually went wrong,
// while still never leaking a stack trace, SQL, or secrets.
function friendlyErrorMessage(error, fallback) {
  if (error.safeMessage) return error.safeMessage; // service layer already set a safe message

  if (error.name === "SequelizeUniqueConstraintError") {
    const field = (error.errors && error.errors[0] && error.errors[0].path) || "value";
    return `A record with this ${field.replace(/_/g, " ")} already exists`;
  }
  if (error.name === "SequelizeValidationError") {
    const detail = error.errors && error.errors[0] && error.errors[0].message;
    return detail || "Invalid data provided";
  }
  if (error.name === "SequelizeForeignKeyConstraintError") {
    return "This action references a record that doesn't exist or can't be removed while still in use";
  }
  if (error.name === "SequelizeDatabaseError") {
    return "A database error occurred while processing this request";
  }

  return error.message || fallback;
}

module.exports = { friendlyErrorMessage };
