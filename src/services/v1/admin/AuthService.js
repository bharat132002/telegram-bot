const bcrypt = require("bcryptjs");
const { UsersPermissions } = require("../../../models/v1");
const { signToken } = require("../../../utils/jwt");

// Login supports two authorized paths:
// 1) Owner/operator created via scripts/createOwner.js logs in with
//    telegram_user_id + password (password_hash set at creation time).
// 2) Any user already in users_permissions can be issued a token by an
//    OWNER/ADMIN without a password (control-bot verified identity flow).
async function login({ telegram_user_id, password }) {
  const user = await UsersPermissions.findOne({ where: { telegram_user_id } });
  if (!user) throw Object.assign(new Error("Account not found"), { safeMessage: "Invalid credentials", statusCode: 401 });
  if (!user.is_active) throw Object.assign(new Error("Inactive"), { safeMessage: "Account is inactive", statusCode: 403 });

  if (user.password_hash) {
    const valid = password && (await bcrypt.compare(password, user.password_hash));
    if (!valid) throw Object.assign(new Error("Bad password"), { safeMessage: "Invalid credentials", statusCode: 401 });
  }

  user.last_login_at = new Date();
  await user.save();

  const token = signToken({ id: user.id, role: user.role });
  return { token, user: sanitizeUser(user) };
}

function sanitizeUser(user) {
  const plain = user.toJSON ? user.toJSON() : user;
  delete plain.password_hash;
  return plain;
}

module.exports = { login, sanitizeUser };
