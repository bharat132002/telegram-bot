const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db");
const tableNames = require("../../config/tableNames");

const SystemSetting = sequelize.define(
  "SystemSetting",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    key: { type: DataTypes.STRING(150), allowNull: false, unique: true },
    value_json: { type: DataTypes.JSONB, allowNull: true },
    is_secret_ref: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    updated_by: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    tableName: tableNames.SYSTEM_SETTINGS,
    underscored: true,
    timestamps: true,
    createdAt: false,
    updatedAt: "updated_at",
  }
);

module.exports = SystemSetting;
