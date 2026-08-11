const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db");
const tableNames = require("../../config/tableNames");

const SystemHealth = sequelize.define(
  "SystemHealth",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    service_name: { type: DataTypes.STRING(100), allowNull: false },
    status: { type: DataTypes.STRING(30), allowNull: false },
    cpu_percent: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    memory_percent: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    disk_percent: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    active_accounts: { type: DataTypes.INTEGER, allowNull: true },
    pending_jobs: { type: DataTypes.BIGINT, allowNull: true },
    failed_jobs: { type: DataTypes.BIGINT, allowNull: true },
    details_json: { type: DataTypes.JSONB, allowNull: true },
    checked_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  {
    tableName: tableNames.SYSTEM_HEALTH,
    underscored: true,
    timestamps: false,
  }
);

module.exports = SystemHealth;
