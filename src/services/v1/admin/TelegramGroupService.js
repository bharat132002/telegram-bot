const { Op } = require("sequelize");
const { TelegramGroup, TelegramAccount } = require("../../../models/v1");
const { getPagination, buildPaginationMeta } = require("../../../utils/pagination");

async function listGroups(query) {
  const { page, limit, offset } = getPagination(query);
  const where = {};
  if (query.status) where.status = query.status;
  if (query.search) where.title = { [Op.iLike]: `%${query.search}%` };
  const { rows, count } = await TelegramGroup.findAndCountAll({ where, limit, offset, order: [["last_discovered_at", "DESC"]] });
  return { groups: rows, pagination: buildPaginationMeta(count, page, limit) };
}

async function getGroupById(group_id) {
  return TelegramGroup.findByPk(group_id);
}

async function getGroupsForAccount(account_id) {
  const account = await TelegramAccount.findOne({ where: { id: account_id, is_deleted: false } });
  if (!account) return null;
  const entries = (account.groups_json && account.groups_json.groups) || [];
  const groupIds = entries.map((e) => e.group_id);
  const groups = await TelegramGroup.findAll({ where: { id: { [Op.in]: groupIds.length ? groupIds : [-1] } } });
  return entries.map((e) => ({ ...e, group: groups.find((g) => Number(g.id) === Number(e.group_id)) || null }));
}

module.exports = { listGroups, getGroupById, getGroupsForAccount };
