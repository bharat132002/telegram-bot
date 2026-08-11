"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("emergency_controls", {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      scope_type: { type: Sequelize.STRING(30), allowNull: false },
      scope_id: { type: Sequelize.BIGINT, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      reason: { type: Sequelize.TEXT, allowNull: true },
      activated_by: {
        type: Sequelize.BIGINT, allowNull: false,
        references: { model: "users_permissions", key: "id" }, onDelete: "RESTRICT",
      },
      activated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      deactivated_by: { type: Sequelize.BIGINT, allowNull: true, references: { model: "users_permissions", key: "id" }, onDelete: "SET NULL" },
      deactivated_at: { type: Sequelize.DATE, allowNull: true },
    });
    await queryInterface.addIndex("emergency_controls", ["scope_type"]);
    await queryInterface.addIndex("emergency_controls", ["scope_id"]);
    await queryInterface.addIndex("emergency_controls", ["is_active"]);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("emergency_controls");
  },
};
