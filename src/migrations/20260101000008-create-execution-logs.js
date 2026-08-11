"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("execution_logs", {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      job_id: { type: Sequelize.BIGINT, allowNull: true, references: { model: "jobs", key: "id" }, onDelete: "SET NULL" },
      campaign_id: { type: Sequelize.BIGINT, allowNull: true, references: { model: "campaigns", key: "id" }, onDelete: "SET NULL" },
      account_id: { type: Sequelize.BIGINT, allowNull: true, references: { model: "telegram_accounts", key: "id" }, onDelete: "SET NULL" },
      group_id: { type: Sequelize.BIGINT, allowNull: true, references: { model: "telegram_groups", key: "id" }, onDelete: "SET NULL" },
      event_type: { type: Sequelize.STRING(60), allowNull: false },
      severity: { type: Sequelize.STRING(20), allowNull: false, defaultValue: "INFO" },
      message: { type: Sequelize.TEXT, allowNull: true },
      error_code: { type: Sequelize.STRING(100), allowNull: true },
      metadata_json: { type: Sequelize.JSONB, allowNull: true },
      is_alert: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      acknowledged_by: { type: Sequelize.BIGINT, allowNull: true, references: { model: "users_permissions", key: "id" }, onDelete: "SET NULL" },
      acknowledged_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex("execution_logs", ["created_at"]);
    await queryInterface.addIndex("execution_logs", ["campaign_id", "created_at"]);
    await queryInterface.addIndex("execution_logs", ["account_id", "created_at"]);
    await queryInterface.addIndex("execution_logs", ["group_id", "created_at"]);
    await queryInterface.addIndex("execution_logs", ["job_id"]);
    await queryInterface.addIndex("execution_logs", ["severity"]);
    await queryInterface.addIndex("execution_logs", ["event_type"]);
    await queryInterface.addIndex("execution_logs", ["error_code"]);
    await queryInterface.addIndex("execution_logs", ["is_alert"]);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("execution_logs");
  },
};
