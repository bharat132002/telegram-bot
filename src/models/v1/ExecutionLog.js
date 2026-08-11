const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db");
const tableNames = require("../../config/tableNames");

const ExecutionLog = sequelize.define(
  "ExecutionLog",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    job_id: { type: DataTypes.BIGINT, allowNull: true },
    campaign_id: { type: DataTypes.BIGINT, allowNull: true },
    account_id: { type: DataTypes.BIGINT, allowNull: true },
    group_id: { type: DataTypes.BIGINT, allowNull: true },
    event_type: { type: DataTypes.STRING(60), allowNull: false },
    severity: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "INFO" },
    message: { type: DataTypes.TEXT, allowNull: true },
    error_code: { type: DataTypes.STRING(100), allowNull: true },
    metadata_json: { type: DataTypes.JSONB, allowNull: true },
    is_alert: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    acknowledged_by: { type: DataTypes.BIGINT, allowNull: true },
    acknowledged_at: { type: DataTypes.DATE, allowNull: true },
  },
  {
    tableName: tableNames.EXECUTION_LOGS,
    underscored: true,
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
  }
);

module.exports = ExecutionLog;
