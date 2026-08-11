const { Op, fn, col } = require("sequelize");
const { Job, AnalyticsDaily } = require("../../../models/v1");
const { getPagination, buildPaginationMeta } = require("../../../utils/pagination");
const enums = require("../../../constants/enums");

async function overview() {
  const [total, success, failed, pending, retryWait] = await Promise.all([
    Job.count(),
    Job.count({ where: { status: enums.JOB_STATUS.SUCCESS } }),
    Job.count({ where: { status: enums.JOB_STATUS.FAILED } }),
    Job.count({ where: { status: enums.JOB_STATUS.PENDING } }),
    Job.count({ where: { status: enums.JOB_STATUS.RETRY_WAIT } }),
  ]);
  const successRate = total ? Number(((success / total) * 100).toFixed(2)) : 0;
  return { jobs_total: total, jobs_success: success, jobs_failed: failed, jobs_pending: pending, jobs_retry_wait: retryWait, success_rate: successRate };
}

async function daily(query) {
  const { page, limit, offset } = getPagination(query);
  const where = {};
  if (query.account_id) where.account_id = query.account_id;
  if (query.campaign_id) where.campaign_id = query.campaign_id;
  const { rows, count } = await AnalyticsDaily.findAndCountAll({ where, limit, offset, order: [["metric_date", "DESC"]] });
  return { analytics: rows, pagination: buildPaginationMeta(count, page, limit) };
}

async function perAccount() {
  const rows = await Job.findAll({
    attributes: ["account_id", [fn("COUNT", col("id")), "jobs_total"], [fn("SUM", require("sequelize").literal("CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END")), "jobs_success"], [fn("SUM", require("sequelize").literal("CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END")), "jobs_failed"]],
    group: ["account_id"],
  });
  return rows;
}

async function perCampaign() {
  const rows = await Job.findAll({
    attributes: ["campaign_id", [fn("COUNT", col("id")), "jobs_total"], [fn("SUM", require("sequelize").literal("CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END")), "jobs_success"], [fn("SUM", require("sequelize").literal("CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END")), "jobs_failed"]],
    group: ["campaign_id"],
  });
  return rows;
}

module.exports = { overview, daily, perAccount, perCampaign };
