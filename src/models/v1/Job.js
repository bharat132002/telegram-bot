const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db");
const tableNames = require("../../config/tableNames");

const Job = sequelize.define(
  "Job",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    campaign_id: { type: DataTypes.BIGINT, allowNull: false },
    account_id: { type: DataTypes.BIGINT, allowNull: false },
    group_id: { type: DataTypes.BIGINT, allowNull: false },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "PENDING" },
    attempt_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    max_attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 3 },
    available_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    locked_at: { type: DataTypes.DATE, allowNull: true },
    started_at: { type: DataTypes.DATE, allowNull: true },
    completed_at: { type: DataTypes.DATE, allowNull: true },
    next_retry_at: { type: DataTypes.DATE, allowNull: true },
    last_error_code: { type: DataTypes.STRING(100), allowNull: true },
    last_error_message: { type: DataTypes.TEXT, allowNull: true },
    duration_ms: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    tableName: tableNames.JOBS,
    underscored: true,
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

module.exports = Job;
