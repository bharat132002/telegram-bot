const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db");
const tableNames = require("../../config/tableNames");

const AuditLog = sequelize.define(
  "AuditLog",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.BIGINT, allowNull: true },
    action: { type: DataTypes.STRING(100), allowNull: false },
    entity_type: { type: DataTypes.STRING(50), allowNull: true },
    entity_id: { type: DataTypes.BIGINT, allowNull: true },
    old_data_json: { type: DataTypes.JSONB, allowNull: true },
    new_data_json: { type: DataTypes.JSONB, allowNull: true },
    ip_address: { type: DataTypes.STRING(45), allowNull: true },
  },
  {
    tableName: tableNames.AUDIT_LOGS,
    underscored: true,
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
  }
);

module.exports = AuditLog;
