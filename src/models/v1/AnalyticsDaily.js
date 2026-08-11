const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db");
const tableNames = require("../../config/tableNames");

const AnalyticsDaily = sequelize.define(
  "AnalyticsDaily",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    metric_date: { type: DataTypes.DATEONLY, allowNull: false },
    account_id: { type: DataTypes.BIGINT, allowNull: true },
    campaign_id: { type: DataTypes.BIGINT, allowNull: true },
    jobs_total: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    jobs_success: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    jobs_failed: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    jobs_retried: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    jobs_skipped: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    avg_duration_ms: { type: DataTypes.BIGINT, allowNull: true },
    success_rate: { type: DataTypes.DECIMAL(6, 3), allowNull: true },
  },
  {
    tableName: tableNames.ANALYTICS_DAILY,
    underscored: true,
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
  }
);

module.exports = AnalyticsDaily;
