const { UsersPermissions } = require("../../../models/v1");
const { getPagination, buildPaginationMeta } = require("../../../utils/pagination");
const { ROLE_DEFAULT_PERMISSIONS } = require("../../../constants/permissions");
const { sanitizeUser } = require("./AuthService");

async function listUsers(query) {
  const { page, limit, offset } = getPagination(query);
  const { rows, count } = await UsersPermissions.findAndCountAll({
    limit, offset, order: [["created_at", "DESC"]],
  });
  return { users: rows.map(sanitizeUser), pagination: buildPaginationMeta(count, page, limit) };
}

async function getUserById(user_id) {
  const user = await UsersPermissions.findByPk(user_id);
  return user ? sanitizeUser(user) : null;
}

async function createUser(payload) {
  const permissions = ROLE_DEFAULT_PERMISSIONS[payload.role] || [];
  const user = await UsersPermissions.create({
    telegram_user_id: payload.telegram_user_id,
    username: payload.username || null,
    display_name: payload.display_name || null,
    role: payload.role,
    permissions_json: permissions,
    control_group_chat_id: payload.control_group_chat_id || null,
    is_active: true,
  });
  return sanitizeUser(user);
}

async function updateUser(payload) {
  const user = await UsersPermissions.findByPk(payload.user_id);
  if (!user) return null;
  ["display_name", "role", "control_group_chat_id", "is_active", "username"].forEach((f) => {
    if (payload[f] !== undefined) user[f] = payload[f];
  });
  await user.save();
  return sanitizeUser(user);
}

async function updateUserPermissions(user_id, permissions) {
  const user = await UsersPermissions.findByPk(user_id);
  if (!user) return null;
  user.permissions_json = permissions;
  await user.save();
  return sanitizeUser(user);
}

module.exports = { listUsers, getUserById, createUser, updateUser, updateUserPermissions };
