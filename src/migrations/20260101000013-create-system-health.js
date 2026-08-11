"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("system_health", {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      service_name: { type: Sequelize.STRING(100), allowNull: false },
      status: { type: Sequelize.STRING(30), allowNull: false },
      cpu_percent: { type: Sequelize.DECIMAL(5, 2), allowNull: true },
      memory_percent: { type: Sequelize.DECIMAL(5, 2), allowNull: true },
      disk_percent: { type: Sequelize.DECIMAL(5, 2), allowNull: true },
      active_accounts: { type: Sequelize.INTEGER, allowNull: true },
      pending_jobs: { type: Sequelize.BIGINT, allowNull: true },
      failed_jobs: { type: Sequelize.BIGINT, allowNull: true },
      details_json: { type: Sequelize.JSONB, allowNull: true },
      checked_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex("system_health", ["service_name", "checked_at"]);
    await queryInterface.addIndex("system_health", ["status"]);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("system_health");
  },
};
