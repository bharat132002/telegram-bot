"use strict";
// Adds optional image support to message templates. image_url points at any
// public image (a CDN, S3 bucket, etc.) — the platform never stores the
// image binary itself, only the reference. If the URL becomes unreachable
// at send-time, the worker silently falls back to a text-only message
// (see TelegramClientService.sendMessageWithOptionalImage) — it never
// fails the job just because the image didn't load.
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn("message_templates", "image_url", { type: Sequelize.STRING(2048), allowNull: true });
  },
  down: async (queryInterface) => {
    await queryInterface.removeColumn("message_templates", "image_url");
  },
};
