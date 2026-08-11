"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("telegram_accounts", {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      phone_number: { type: Sequelize.STRING(30), allowNull: false, unique: true },
      telegram_user_id: { type: Sequelize.BIGINT, allowNull: true, unique: true },
      first_name: { type: Sequelize.STRING(255), allowNull: true },
      last_name: { type: Sequelize.STRING(255), allowNull: true },
      username: { type: Sequelize.STRING(255), allowNull: true },
      account_status: { type: Sequelize.STRING(30), allowNull: false, defaultValue: "PENDING" },
      session_ciphertext: { type: Sequelize.TEXT, allowNull: true },
      encryption_key_ref: { type: Sequelize.STRING(255), allowNull: true },
      session_status: { type: Sequelize.STRING(30), allowNull: false, defaultValue: "VALID" },
      connection_status: { type: Sequelize.STRING(30), allowNull: false, defaultValue: "DISCONNECTED" },
      groups_json: { type: Sequelize.JSONB, allowNull: false, defaultValue: { groups: [] } },
      group_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      success_count: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      failure_count: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      last_connected_at: { type: Sequelize.DATE, allowNull: true },
      last_activity_at: { type: Sequelize.DATE, allowNull: true },
      last_error_code: { type: Sequelize.STRING(100), allowNull: true },
      last_error_at: { type: Sequelize.DATE, allowNull: true },
      is_deleted: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex("telegram_accounts", ["account_status", "connection_status"]);
    await queryInterface.addIndex("telegram_accounts", ["last_activity_at"]);
    await queryInterface.addIndex("telegram_accounts", ["username"]);
    await queryInterface.addIndex("telegram_accounts", ["session_status"]);
    await queryInterface.addIndex("telegram_accounts", ["last_error_code"]);
    await queryInterface.addIndex("telegram_accounts", ["is_deleted"]);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("telegram_accounts");
  },
};
