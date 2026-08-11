const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db");
const tableNames = require("../../config/tableNames");

const Schedule = sequelize.define(
  "Schedule",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    schedule_type: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "INTERVAL" },
    interval_minutes: { type: DataTypes.INTEGER, allowNull: true },
    time_of_day: { type: DataTypes.TIME, allowNull: true },
    days_of_week: { type: DataTypes.STRING(50), allowNull: true },
    timezone: { type: DataTypes.STRING(100), allowNull: false, defaultValue: "Asia/Kolkata" },
    starts_at: { type: DataTypes.DATE, allowNull: true },
    ends_at: { type: DataTypes.DATE, allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    next_run_at: { type: DataTypes.DATE, allowNull: true },
    last_run_at: { type: DataTypes.DATE, allowNull: true },
    last_run_status: { type: DataTypes.STRING(30), allowNull: true },
    last_jobs_created: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    recovery_run: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  {
    tableName: tableNames.SCHEDULES,
    underscored: true,
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

module.exports = Schedule;
