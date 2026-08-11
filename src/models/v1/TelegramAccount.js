const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db");
const tableNames = require("../../config/tableNames");

const TelegramAccount = sequelize.define(
  "TelegramAccount",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    phone_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    telegram_user_id: { type: DataTypes.BIGINT, allowNull: true, unique: true },
    first_name: { type: DataTypes.STRING(255), allowNull: true },
    last_name: { type: DataTypes.STRING(255), allowNull: true },
    username: { type: DataTypes.STRING(255), allowNull: true },
    account_status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "PENDING" },
    session_ciphertext: { type: DataTypes.TEXT, allowNull: true },
    encryption_key_ref: { type: DataTypes.STRING(255), allowNull: true },
    session_status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "VALID" },
    connection_status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "DISCONNECTED" },
    groups_json: { type: DataTypes.JSONB, allowNull: false, defaultValue: { groups: [] } },
    group_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    success_count: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    failure_count: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    last_connected_at: { type: DataTypes.DATE, allowNull: true },
    last_activity_at: { type: DataTypes.DATE, allowNull: true },
    last_error_code: { type: DataTypes.STRING(100), allowNull: true },
    last_error_at: { type: DataTypes.DATE, allowNull: true },
    is_deleted: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  {
    tableName: tableNames.TELEGRAM_ACCOUNTS,
    underscored: true,
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    defaultScope: { attributes: { exclude: ["session_ciphertext"] } }, // never leak session by default
    scopes: { withSession: { attributes: {} } },
  }
);

module.exports = TelegramAccount;
