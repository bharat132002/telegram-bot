// Creates the very first OWNER user so you can log in and get a JWT.
// Usage: node scripts/createOwner.js
require("dotenv").config();
const readline = require("readline");
const bcrypt = require("bcryptjs");
const sequelize = require("../src/config/db");
const { UsersPermissions } = require("../src/models/v1");
const { ROLE_DEFAULT_PERMISSIONS } = require("../src/constants/permissions");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((resolve) => rl.question(q, resolve));

(async () => {
  try {
    await sequelize.authenticate();
    console.log("Connected to database.\n");

    const telegramUserId = await ask("Your Telegram numeric user ID: ");
    const displayName = await ask("Display name: ");
    const password = await ask("Dashboard password (used for /api/v1/admin/login): ");

    const existing = await UsersPermissions.findOne({ where: { telegram_user_id: telegramUserId } });
    if (existing) {
      console.log("A user with this telegram_user_id already exists. Aborting.");
      process.exit(1);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const owner = await UsersPermissions.create({
      telegram_user_id: telegramUserId,
      display_name: displayName,
      role: "OWNER",
      permissions_json: ROLE_DEFAULT_PERMISSIONS.OWNER,
      is_active: true,
      password_hash: passwordHash,
    });

    console.log(`\nOWNER user created successfully. id=${owner.id}`);
    console.log("You can now log in via POST /api/v1/admin/login with:");
    console.log(JSON.stringify({ telegram_user_id: telegramUserId, password: "********" }, null, 2));
    process.exit(0);
  } catch (error) {
    console.error("Failed to create owner:", error.message);
    process.exit(1);
  } finally {
    rl.close();
  }
})();
