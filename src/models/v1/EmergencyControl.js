const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db");
const tableNames = require("../../config/tableNames");

const EmergencyControl = sequelize.define(
  "EmergencyControl",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    scope_type: { type: DataTypes.STRING(30), allowNull: false },
    scope_id: { type: DataTypes.BIGINT, allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    reason: { type: DataTypes.TEXT, allowNull: true },
    activated_by: { type: DataTypes.BIGINT, allowNull: false },
    activated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deactivated_by: { type: DataTypes.BIGINT, allowNull: true },
    deactivated_at: { type: DataTypes.DATE, allowNull: true },
  },
  {
    tableName: tableNames.EMERGENCY_CONTROLS,
    underscored: true,
    timestamps: false,
  }
);

module.exports = EmergencyControl;
