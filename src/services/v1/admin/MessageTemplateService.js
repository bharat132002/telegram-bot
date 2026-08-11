const { MessageTemplate } = require("../../../models/v1");
const { getPagination, buildPaginationMeta } = require("../../../utils/pagination");

async function listTemplates(query) {
  const { page, limit, offset } = getPagination(query);
  const where = {};
  if (query.status) where.status = query.status;
  const { rows, count } = await MessageTemplate.findAndCountAll({ where, limit, offset, order: [["created_at", "DESC"]] });
  return { templates: rows, pagination: buildPaginationMeta(count, page, limit) };
}

async function getTemplateById(template_id) {
  return MessageTemplate.findByPk(template_id);
}

async function createTemplate(payload, actorId) {
  return MessageTemplate.create({
    name: payload.name,
    message_text: payload.message_text,
    image_url: payload.image_url || null,
    version_no: 1,
    status: "DRAFT",
    created_by: actorId,
  });
}

async function updateTemplate(payload) {
  const template = await MessageTemplate.findByPk(payload.template_id);
  if (!template) return null;
  if (payload.message_text && payload.message_text !== template.message_text) {
    template.version_no += 1;
  }
  ["name", "message_text", "status", "image_url"].forEach((f) => {
    if (payload[f] !== undefined) template[f] = payload[f];
  });
  await template.save();
  return template;
}

async function deleteTemplate(template_id) {
  const template = await MessageTemplate.findByPk(template_id);
  if (!template) return null;
  template.status = "ARCHIVED";
  await template.save();
  return template;
}

module.exports = { listTemplates, getTemplateById, createTemplate, updateTemplate, deleteTemplate };
