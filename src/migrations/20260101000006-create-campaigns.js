"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("campaigns", {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(255), allowNull: false },
      template_id: {
        type: Sequelize.BIGINT, allowNull: false,
        references: { model: "message_templates", key: "id" }, onDelete: "RESTRICT",
      },
      account_ids_json: { type: Sequelize.JSONB, allowNull: false, defaultValue: [] },
      group_ids_json: { type: Sequelize.JSONB, allowNull: false, defaultValue: [] },
      target_mode: { type: Sequelize.STRING(30), allowNull: false, defaultValue: "ALL_JOINED" },
      schedule_id: {
        type: Sequelize.BIGINT, allowNull: true,
        references: { model: "schedules", key: "id" }, onDelete: "SET NULL",
      },
      dry_run_enabled: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      dry_run_status: { type: Sequelize.STRING(30), allowNull: true, defaultValue: "NOT_RUN" },
      dry_run_report_json: { type: Sequelize.JSONB, allowNull: true },
      status: { type: Sequelize.STRING(30), allowNull: false, defaultValue: "DRAFT" },
      start_at: { type: Sequelize.DATE, allowNull: true },
      end_at: { type: Sequelize.DATE, allowNull: true },
      created_by: {
        type: Sequelize.BIGINT, allowNull: false,
        references: { model: "users_permissions", key: "id" }, onDelete: "RESTRICT",
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex("campaigns", ["status", "start_at"]);
    await queryInterface.addIndex("campaigns", ["created_by", "status"]);
    await queryInterface.addIndex("campaigns", ["name"]);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("campaigns");
  },
};
