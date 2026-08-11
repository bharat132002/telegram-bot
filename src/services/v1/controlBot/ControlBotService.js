const admin = require('../admin');
const {
  hasPermission,
} = require('../../../middleware/v1/controlBot/ControlBotAuth');
const { AuditLog } = require('../../../models/v1');
// Same in-flight login registry the REST API uses (src/controllers/v1/admin/TelegramAccountController.js)
// so a login can be started/finished from either surface.
const pendingLoginClients = require('../otherServices/pendingLoginRegistry');

// The control bot NEVER re-implements business logic — every command
// delegates straight to the same admin/* services used by the REST API.

async function status(user) {
  const s = await admin.SystemService.getStatus();
  return `System status:\nActive accounts: ${s.active_accounts}\nPending jobs: ${s.pending_jobs}\nFailed jobs: ${s.failed_jobs}\nServer time: ${s.server_time}`;
}

async function accounts(user) {
  const { accounts: list } = await admin.TelegramAccountService.listAccounts({
    limit: 20,
  });
  if (!list.length) return 'No Telegram accounts found.';
  return list
    .map((a) => `#${a.id} ${a.phone_number} — ${a.account_status}`)
    .join('\n');
}

async function accountDetail(user, accountId) {
  const account = await admin.TelegramAccountService.getAccountById(accountId);
  if (!account) return 'Account not found.';
  return `#${account.id} ${account.phone_number}\nStatus: ${account.account_status}\nConnection: ${account.connection_status}\nGroups: ${account.group_count}\nSuccess/Fail: ${account.success_count}/${account.failure_count}`;
}

async function pauseAccount(user, accountId) {
  const account = await admin.TelegramAccountService.pauseAccount(
    accountId,
    user.id,
  );
  return account ? `Account #${accountId} paused.` : 'Account not found.';
}

async function resumeAccount(user, accountId) {
  const account = await admin.TelegramAccountService.resumeAccount(
    accountId,
    user.id,
  );
  return account ? `Account #${accountId} resumed.` : 'Account not found.';
}

async function logoutAccount(user, accountId) {
  const account = await admin.TelegramAccountService.logoutAccount(
    accountId,
    user.id,
  );
  return account ? `Account #${accountId} logged out.` : 'Account not found.';
}

async function campaigns(user) {
  const { campaigns: list } = await admin.CampaignService.listCampaigns({
    limit: 20,
  });
  if (!list.length) return 'No campaigns found.';
  return list.map((c) => `#${c.id} ${c.name} — ${c.status}`).join('\n');
}

async function campaignDetail(user, campaignId) {
  const campaign = await admin.CampaignService.getCampaignById(campaignId);
  if (!campaign) return 'Campaign not found.';
  return `#${campaign.id} ${campaign.name}\nStatus: ${campaign.status}\nDry run: ${campaign.dry_run_status}\nTarget mode: ${campaign.target_mode}`;
}

async function startCampaign(user, campaignId) {
  if (!campaignId) {
    return 'Could not start campaign: campaign ID is required.';
  }

  try {
    const result = await admin.CampaignService.startCampaign(
      campaignId,
      user.id,
    );
    return result
      ? `Campaign #${campaignId} started — ${result.jobs_created} job(s) created.`
      : 'Campaign not found.';
  } catch (e) {
    return `Could not start campaign: ${e.safeMessage || e.message}`;
  }
}

async function pauseCampaign(user, campaignId) {
  if (!campaignId) {
    return 'Could not pause campaign: campaign ID is required.';
  }

  const c = await admin.CampaignService.pauseCampaign(campaignId, user.id);
  return c ? `Campaign #${campaignId} paused.` : 'Campaign not found.';
}

async function resumeCampaign(user, campaignId) {
  const c = await admin.CampaignService.resumeCampaign(campaignId, user.id);
  return c ? `Campaign #${campaignId} resumed.` : 'Campaign not found.';
}

async function stopCampaign(user, campaignId) {
  const c = await admin.CampaignService.stopCampaign(campaignId, user.id);
  return c ? `Campaign #${campaignId} stopped.` : 'Campaign not found.';
}

async function analytics(user) {
  const o = await admin.AnalyticsService.overview();
  return `Jobs total: ${o.jobs_total}\nSuccess: ${o.jobs_success}\nFailed: ${o.jobs_failed}\nSuccess rate: ${o.success_rate}%`;
}

async function health(user) {
  const s = await admin.SystemService.getStatus();
  return `Active accounts: ${s.active_accounts}\nPending jobs: ${s.pending_jobs}\nFailed jobs: ${s.failed_jobs}`;
}

async function emergencyStop(user, reason) {
  await admin.SystemService.emergencyStop(
    { scope_type: 'GLOBAL', reason: reason || 'Triggered via control bot' },
    user.id,
  );
  return 'GLOBAL EMERGENCY STOP ACTIVATED. All new job execution is halted.';
}

async function emergencyResume(user) {
  const r = await admin.SystemService.emergencyResume(
    { scope_type: 'GLOBAL' },
    user.id,
  );
  return `Emergency stop resumed. (${r.resumed} control(s) deactivated)`;
}

async function discoverGroups(user, accountId) {
  try {
    const result = await admin.TelegramAccountService.discoverGroups(accountId);
    return `Discovered ${result.discovered_count} group(s) for account #${accountId}.`;
  } catch (e) {
    return `Could not discover groups: ${e.safeMessage || e.message}`;
  }
}

// ---------------- Add-account / OTP verification (bot-guided flow) ----------------
// Delegates to the same TelegramAccountService.createAccount / connectAccount used by
// the REST API — the bot just walks the user through phone number then OTP as messages.

async function addAccountStart(user, phoneNumber) {
  const account = await admin.TelegramAccountService.createAccount(
    { phone_number: phoneNumber },
    user.id,
  );
  const result = await admin.TelegramAccountService.connectAccount(
    account.id,
    {},
    pendingLoginClients,
    user.id,
  );
  return { account_id: account.id, phone_code_hash: result.phone_code_hash };
}

async function verifyAccountOtp(user, accountId, otp, phoneCodeHash, password) {
  const result = await admin.TelegramAccountService.connectAccount(
    accountId,
    { otp, phone_code_hash: phoneCodeHash, password },
    pendingLoginClients,
    user.id,
  );
  return result.account;
}

module.exports = {
  status,
  accounts,
  accountDetail,
  pauseAccount,
  resumeAccount,
  logoutAccount,
  discoverGroups,
  campaigns,
  campaignDetail,
  startCampaign,
  pauseCampaign,
  resumeCampaign,
  stopCampaign,
  analytics,
  health,
  emergencyStop,
  emergencyResume,
  hasPermission,
  addAccountStart,
  verifyAccountOtp,
};
