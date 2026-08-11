const { Op } = require("sequelize");
const models = require("../models/v1");
const enums = require("../constants/enums");

// Builds the dry-run report for a campaign: how many jobs would be created,
// which accounts/groups are invalid, and any warnings — without creating jobs.
async function buildDryRunReport(campaign) {
  const accountIds = Array.isArray(campaign.account_ids_json) ? campaign.account_ids_json : [];
  const groupIdsSelected = Array.isArray(campaign.group_ids_json) ? campaign.group_ids_json : [];

  const accounts = await models.TelegramAccount.findAll({
    where: { id: { [Op.in]: accountIds.length ? accountIds : [-1] }, is_deleted: false },
  });

  const invalidAccounts = accountIds.filter((id) => !accounts.find((a) => Number(a.id) === Number(id)));
  const usableAccounts = accounts.filter((a) => a.account_status === enums.ACCOUNT_STATUS.ACTIVE);
  const warnings = [];

  let targetGroupIds = groupIdsSelected;
  if (campaign.target_mode === enums.TARGET_MODE.ALL_JOINED) {
    const groupIdSet = new Set();
    usableAccounts.forEach((acc) => {
      const groups = (acc.groups_json && acc.groups_json.groups) || [];
      groups.forEach((g) => {
        if (g.status === "ACTIVE") groupIdSet.add(g.group_id);
      });
    });
    targetGroupIds = Array.from(groupIdSet);
  }

  const groups = await models.TelegramGroup.findAll({
    where: { id: { [Op.in]: targetGroupIds.length ? targetGroupIds : [-1] } },
  });
  const inaccessibleGroups = groups.filter((g) => g.status !== enums.GROUP_STATUS.ACTIVE).map((g) => g.id);

  let expectedJobs = 0;
  if (campaign.target_mode === enums.TARGET_MODE.ALL_JOINED) {
    usableAccounts.forEach((acc) => {
      const accGroups = ((acc.groups_json && acc.groups_json.groups) || []).filter((g) => g.status === "ACTIVE");
      expectedJobs += accGroups.length;
    });
  } else {
    // SELECTED mode: mirror the real per-account intersection used by
    // CampaignService.startCampaign / SchedulerService.createJobsForCampaign
    // — NOT a blind "accounts × groups" multiplication, which overstates the
    // count whenever a selected account doesn't actually belong to every
    // selected group.
    const selectedSet = new Set(groupIdsSelected.map(Number));
    usableAccounts.forEach((acc) => {
      const accGroups = ((acc.groups_json && acc.groups_json.groups) || []).filter(
        (g) => g.status === "ACTIVE" && selectedSet.has(Number(g.group_id))
      );
      expectedJobs += accGroups.length;
    });
  }

  if (invalidAccounts.length) warnings.push(`${invalidAccounts.length} selected account id(s) not found`);
  if (accounts.length !== usableAccounts.length) warnings.push(`${accounts.length - usableAccounts.length} account(s) are not ACTIVE and will be skipped`);
  if (inaccessibleGroups.length) warnings.push(`${inaccessibleGroups.length} group(s) are not ACTIVE and will be skipped`);
  if (expectedJobs === 0) warnings.push("No jobs would be created with the current selection");

  const status = expectedJobs === 0
    ? enums.DRY_RUN_STATUS.FAILED
    : warnings.length
      ? enums.DRY_RUN_STATUS.WARNINGS
      : enums.DRY_RUN_STATUS.PASSED;

  return {
    status,
    report: {
      total_accounts_selected: accountIds.length,
      usable_accounts: usableAccounts.length,
      invalid_accounts: invalidAccounts,
      total_groups_considered: targetGroupIds.length,
      inaccessible_groups: inaccessibleGroups,
      expected_jobs: expectedJobs,
      warnings,
      generated_at: new Date().toISOString(),
    },
  };
}

module.exports = { buildDryRunReport };
