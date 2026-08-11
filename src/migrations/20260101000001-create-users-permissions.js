"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("users_permissions", {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      telegram_user_id: { type: Sequelize.BIGINT, allowNull: false, unique: true },
      username: { type: Sequelize.STRING(255), allowNull: true },
      display_name: { type: Sequelize.STRING(255), allowNull: true },
      role: { type: Sequelize.STRING(30), allowNull: false, defaultValue: "OPERATOR" },
      permissions_json: { type: Sequelize.JSONB, allowNull: false, defaultValue: {} },
      control_group_chat_id: { type: Sequelize.BIGINT, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      last_login_at: { type: Sequelize.DATE, allowNull: true },
      password_hash: { type: Sequelize.STRING(255), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex("users_permissions", ["role", "is_active"]);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("users_permissions");
  },
};
