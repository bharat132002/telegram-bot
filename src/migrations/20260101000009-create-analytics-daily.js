"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("analytics_daily", {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      metric_date: { type: Sequelize.DATEONLY, allowNull: false },
      account_id: { type: Sequelize.BIGINT, allowNull: true, references: { model: "telegram_accounts", key: "id" }, onDelete: "CASCADE" },
      campaign_id: { type: Sequelize.BIGINT, allowNull: true, references: { model: "campaigns", key: "id" }, onDelete: "CASCADE" },
      jobs_total: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      jobs_success: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      jobs_failed: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      jobs_retried: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      jobs_skipped: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      avg_duration_ms: { type: Sequelize.BIGINT, allowNull: true },
      success_rate: { type: Sequelize.DECIMAL(6, 3), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex("analytics_daily", ["metric_date", "account_id", "campaign_id"], { unique: true, name: "analytics_daily_unique_metric" });
    await queryInterface.addIndex("analytics_daily", ["account_id"]);
    await queryInterface.addIndex("analytics_daily", ["campaign_id"]);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("analytics_daily");
  },
};
