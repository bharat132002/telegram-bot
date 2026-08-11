const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db");
const tableNames = require("../../config/tableNames");

const TelegramGroup = sequelize.define(
  "TelegramGroup",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    telegram_chat_id: { type: DataTypes.BIGINT, allowNull: false, unique: true },
    title: { type: DataTypes.STRING(500), allowNull: true },
    username: { type: DataTypes.STRING(255), allowNull: true },
    group_type: { type: DataTypes.STRING(30), allowNull: true },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "ACTIVE" },
    member_count: { type: DataTypes.INTEGER, allowNull: true },
    last_discovered_at: { type: DataTypes.DATE, allowNull: true },
  },
  {
    tableName: tableNames.TELEGRAM_GROUPS,
    underscored: true,
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

module.exports = TelegramGroup;
