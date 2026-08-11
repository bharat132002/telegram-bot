"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("system_settings", {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      key: { type: Sequelize.STRING(150), allowNull: false, unique: true },
      value_json: { type: Sequelize.JSONB, allowNull: true },
      is_secret_ref: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      updated_by: { type: Sequelize.BIGINT, allowNull: true, references: { model: "users_permissions", key: "id" }, onDelete: "SET NULL" },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("system_settings");
  },
};
