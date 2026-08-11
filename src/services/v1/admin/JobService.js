const { Job } = require("../../../models/v1");
const { getPagination, buildPaginationMeta } = require("../../../utils/pagination");

async function listJobs(query) {
  const { page, limit, offset } = getPagination(query);
  const where = {};
  if (query.status) where.status = query.status;
  if (query.campaign_id) where.campaign_id = query.campaign_id;
  if (query.account_id) where.account_id = query.account_id;
  const { rows, count } = await Job.findAndCountAll({ where, limit, offset, order: [["created_at", "DESC"]] });
  return { jobs: rows, pagination: buildPaginationMeta(count, page, limit) };
}

async function getJobById(job_id) {
  return Job.findByPk(job_id);
}

async function getJobsForCampaign(campaign_id, query) {
  const { page, limit, offset } = getPagination(query);
  const where = { campaign_id };
  if (query.status) where.status = query.status;
  const { rows, count } = await Job.findAndCountAll({ where, limit, offset, order: [["created_at", "DESC"]] });
  return { jobs: rows, pagination: buildPaginationMeta(count, page, limit) };
}

module.exports = { listJobs, getJobById, getJobsForCampaign };
