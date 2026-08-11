"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("telegram_groups", {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      telegram_chat_id: { type: Sequelize.BIGINT, allowNull: false, unique: true },
      title: { type: Sequelize.STRING(500), allowNull: true },
      username: { type: Sequelize.STRING(255), allowNull: true },
      group_type: { type: Sequelize.STRING(30), allowNull: true },
      status: { type: Sequelize.STRING(30), allowNull: false, defaultValue: "ACTIVE" },
      member_count: { type: Sequelize.INTEGER, allowNull: true },
      last_discovered_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex("telegram_groups", ["status", "last_discovered_at"]);
    await queryInterface.addIndex("telegram_groups", ["username"]);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("telegram_groups");
  },
};
