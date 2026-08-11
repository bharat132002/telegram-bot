const { verifyToken } = require("../../utils/jwt");
const sendResponse = require("../../helpers/sendResponse");
const messages = require("../../constants/messages");
const { UsersPermissions } = require("../../models/v1");

module.exports = async function validateJwtToken(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return sendResponse(res, 0, messages.UNAUTHORIZED, null, 401);

    const decoded = verifyToken(token);
    const user = await UsersPermissions.findByPk(decoded.id);
    if (!user || !user.is_active) return sendResponse(res, 0, messages.UNAUTHORIZED, null, 401);

    req.user = user;
    next();
  } catch (error) {
    return sendResponse(res, 0, messages.UNAUTHORIZED, null, 401);
  }
};
