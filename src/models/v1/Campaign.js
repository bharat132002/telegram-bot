const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db");
const tableNames = require("../../config/tableNames");

const Campaign = sequelize.define(
  "Campaign",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(255), allowNull: false },
    template_id: { type: DataTypes.BIGINT, allowNull: false },
    account_ids_json: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    group_ids_json: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    target_mode: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "ALL_JOINED" },
    schedule_id: { type: DataTypes.BIGINT, allowNull: true },
    dry_run_enabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    dry_run_status: { type: DataTypes.STRING(30), allowNull: true, defaultValue: "NOT_RUN" },
    dry_run_report_json: { type: DataTypes.JSONB, allowNull: true },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "DRAFT" },
    start_at: { type: DataTypes.DATE, allowNull: true },
    end_at: { type: DataTypes.DATE, allowNull: true },
    created_by: { type: DataTypes.BIGINT, allowNull: false },
  },
  {
    tableName: tableNames.CAMPAIGNS,
    underscored: true,
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

module.exports = Campaign;
