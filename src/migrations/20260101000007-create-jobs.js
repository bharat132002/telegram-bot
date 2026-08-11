"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("jobs", {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      campaign_id: {
        type: Sequelize.BIGINT, allowNull: false,
        references: { model: "campaigns", key: "id" }, onDelete: "CASCADE",
      },
      account_id: {
        type: Sequelize.BIGINT, allowNull: false,
        references: { model: "telegram_accounts", key: "id" }, onDelete: "CASCADE",
      },
      group_id: {
        type: Sequelize.BIGINT, allowNull: false,
        references: { model: "telegram_groups", key: "id" }, onDelete: "CASCADE",
      },
      status: { type: Sequelize.STRING(30), allowNull: false, defaultValue: "PENDING" },
      attempt_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      max_attempts: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 3 },
      available_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      locked_at: { type: Sequelize.DATE, allowNull: true },
      started_at: { type: Sequelize.DATE, allowNull: true },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      next_retry_at: { type: Sequelize.DATE, allowNull: true },
      last_error_code: { type: Sequelize.STRING(100), allowNull: true },
      last_error_message: { type: Sequelize.TEXT, allowNull: true },
      duration_ms: { type: Sequelize.BIGINT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex("jobs", ["status", "available_at"]);
    await queryInterface.addIndex("jobs", ["campaign_id", "status"]);
    await queryInterface.addIndex("jobs", ["account_id", "status"]);
    await queryInterface.addIndex("jobs", ["group_id", "status"]);
    await queryInterface.addIndex("jobs", ["locked_at"]);
    await queryInterface.addIndex("jobs", ["next_retry_at"]);
    await queryInterface.addIndex("jobs", ["last_error_code"]);
    await queryInterface.addIndex("jobs", ["created_at"]);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("jobs");
  },
};
