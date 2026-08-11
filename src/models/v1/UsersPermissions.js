const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db");
const tableNames = require("../../config/tableNames");

const UsersPermissions = sequelize.define(
  "UsersPermissions",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    telegram_user_id: { type: DataTypes.BIGINT, allowNull: false, unique: true },
    username: { type: DataTypes.STRING(255), allowNull: true },
    display_name: { type: DataTypes.STRING(255), allowNull: true },
    role: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "OPERATOR" },
    permissions_json: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
    control_group_chat_id: { type: DataTypes.BIGINT, allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    last_login_at: { type: DataTypes.DATE, allowNull: true },
    password_hash: { type: DataTypes.STRING(255), allowNull: true }, // for dashboard login (optional, in addition to Telegram identity)
  },
  {
    tableName: tableNames.USERS_PERMISSIONS,
    underscored: true,
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

module.exports = UsersPermissions;
