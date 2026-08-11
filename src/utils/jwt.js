const jwt = require("jsonwebtoken");
const config = require("../config/config");

function signToken(payload) {
  if (!config.jwt.secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
}

function verifyToken(token) {
  return jwt.verify(token, config.jwt.secret);
}

module.exports = { signToken, verifyToken };
