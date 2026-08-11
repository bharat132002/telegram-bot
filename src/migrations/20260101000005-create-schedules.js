"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("schedules", {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      schedule_type: { type: Sequelize.STRING(30), allowNull: false, defaultValue: "INTERVAL" },
      interval_minutes: { type: Sequelize.INTEGER, allowNull: true },
      time_of_day: { type: Sequelize.TIME, allowNull: true },
      days_of_week: { type: Sequelize.STRING(50), allowNull: true },
      timezone: { type: Sequelize.STRING(100), allowNull: false, defaultValue: "Asia/Kolkata" },
      starts_at: { type: Sequelize.DATE, allowNull: true },
      ends_at: { type: Sequelize.DATE, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      next_run_at: { type: Sequelize.DATE, allowNull: true },
      last_run_at: { type: Sequelize.DATE, allowNull: true },
      last_run_status: { type: Sequelize.STRING(30), allowNull: true },
      last_jobs_created: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      recovery_run: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex("schedules", ["is_active", "next_run_at"]);
    await queryInterface.addIndex("schedules", ["starts_at"]);
    await queryInterface.addIndex("schedules", ["ends_at"]);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("schedules");
  },
};
