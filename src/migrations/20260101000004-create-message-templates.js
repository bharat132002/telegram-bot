"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("message_templates", {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(255), allowNull: false },
      message_text: { type: Sequelize.TEXT, allowNull: false },
      version_no: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      status: { type: Sequelize.STRING(30), allowNull: false, defaultValue: "DRAFT" },
      created_by: {
        type: Sequelize.BIGINT, allowNull: false,
        references: { model: "users_permissions", key: "id" }, onDelete: "RESTRICT",
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex("message_templates", ["status"]);
    await queryInterface.addIndex("message_templates", ["name"]);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("message_templates");
  },
};
