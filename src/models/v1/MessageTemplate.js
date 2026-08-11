const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db");
const tableNames = require("../../config/tableNames");

const MessageTemplate = sequelize.define(
  "MessageTemplate",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(255), allowNull: false },
    message_text: { type: DataTypes.TEXT, allowNull: false },
    image_url: { type: DataTypes.STRING(2048), allowNull: true },
    version_no: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "DRAFT" },
    created_by: { type: DataTypes.BIGINT, allowNull: false },
  },
  {
    tableName: tableNames.MESSAGE_TEMPLATES,
    underscored: true,
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

module.exports = MessageTemplate;
