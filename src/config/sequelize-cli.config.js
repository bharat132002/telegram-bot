// Config file used ONLY by sequelize-cli (npx sequelize-cli db:migrate).
// The application itself uses src/config/db.js.
require("dotenv").config();

const base = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  dialect: "postgres",
  dialectOptions:
    process.env.DB_SSL === "true"
      ? { ssl: { require: true, rejectUnauthorized: false } }
      : {},
};

module.exports = { development: base, test: base, production: base };
