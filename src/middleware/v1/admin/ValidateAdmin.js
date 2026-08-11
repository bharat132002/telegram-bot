const sendResponse = require("../../../helpers/sendResponse");
const messages = require("../../../constants/messages");

// requirePermission("campaign_start") -> middleware that checks the
// authenticated user's role/permissions_json before allowing the route.
function requirePermission(permissionKey) {
  return (req, res, next) => {
    const user = req.user;
    if (!user) return sendResponse(res, 0, messages.UNAUTHORIZED, null, 401);

    if (user.role === "OWNER" || user.role === "ADMIN") return next();

    const perms = user.permissions_json || {};
    const allowed = Array.isArray(perms) ? perms.includes(permissionKey) : !!perms[permissionKey];
    if (!allowed) return sendResponse(res, 0, messages.FORBIDDEN, null, 403);

    next();
  };
}

module.exports = { requirePermission };
