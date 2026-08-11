// Pure presentation layer for the control bot: formats text and builds
// Telegram inline_keyboard markup. It reads data via the same admin/*
// services everything else uses, and NEVER mutates state itself — every
// button's callback_data is handled by ControlBotController, which calls
// the existing ControlBotService action functions (pause/resume/start/...).
// This file owns zero business logic.

const admin = require('../admin');
const enums = require('../../../constants/enums');
const { progressBar, timeGreeting } = require('../../../utils/botFormatting');

const ACCOUNT_ICON = {
  [enums.ACCOUNT_STATUS.ACTIVE]: '🟢',
  [enums.ACCOUNT_STATUS.PAUSED]: '⏸',
  [enums.ACCOUNT_STATUS.PENDING]: '⚪',
  [enums.ACCOUNT_STATUS.DISCONNECTED]: '🔴',
  [enums.ACCOUNT_STATUS.LOGGED_OUT]: '⚫',
  [enums.ACCOUNT_STATUS.RATE_LIMITED]: '🟠',
  [enums.ACCOUNT_STATUS.ERROR]: '🔴',
};

const CAMPAIGN_ICON = {
  [enums.CAMPAIGN_STATUS.RUNNING]: '🟢',
  [enums.CAMPAIGN_STATUS.PAUSED]: '🟡',
  [enums.CAMPAIGN_STATUS.DRAFT]: '⚪',
  [enums.CAMPAIGN_STATUS.READY]: '🔵',
  [enums.CAMPAIGN_STATUS.COMPLETED]: '✅',
  [enums.CAMPAIGN_STATUS.STOPPED]: '⛔',
  [enums.CAMPAIGN_STATUS.ERROR]: '🔴',
};

const DRY_RUN_ICON = {
  PASSED: '✅',
  WARNINGS: '⚠️',
  FAILED: '❌',
  NOT_RUN: '➖',
};

const ACCOUNT_FILTERS = [
  'ALL',
  enums.ACCOUNT_STATUS.ACTIVE,
  enums.ACCOUNT_STATUS.PAUSED,
  enums.ACCOUNT_STATUS.ERROR,
];

// ---------------- Persistent quick-menu (reply keyboard) ----------------
// Shown once alongside /start — stays under the input box on every future
// message so the user never has to retype /start to see the shortcuts.
function quickMenuKeyboard() {
  return {
    keyboard: [
      [{ text: '📱 Accounts' }, { text: '📢 Campaigns' }],
      [{ text: '📊 Analytics' }, { text: '💻 Health' }],
    ],
    resize_keyboard: true,
    is_persistent: true,
  };
}

// ---------------- MAIN MENU ----------------
async function mainMenu(greetTimezone) {
  const [{ pagination: accMeta }, { pagination: campMeta }] = await Promise.all(
    [
      admin.TelegramAccountService.listAccounts({ limit: 1 }),
      admin.CampaignService.listCampaigns({ limit: 1 }),
    ],
  );

  const greeting = timeGreeting(greetTimezone);

  if (accMeta.total_records === 0) {
    return {
      text: `${greeting}! 🤖 *Telegram Automation Control*\n\nYou don't have any Telegram accounts yet — let's add your first one.`,
      keyboard: {
        inline_keyboard: [
          [
            {
              text: '➕ Add Your First Account',
              callback_data: 'action:add_account',
            },
          ],
          [{ text: '❓ Help', callback_data: 'menu:help' }],
        ],
      },
    };
  }

  const text = `${greeting}! 🤖 *Telegram Automation Control*\n\n📱 ${accMeta.total_records} account(s)   📢 ${campMeta.total_records} campaign(s)\n\nChoose a section below, or send /help for the full command list.`;

  const keyboard = {
    inline_keyboard: [
      [
        {
          text: '📱 Accounts',
          callback_data: 'acc:list:1:ALL',
        },
        {
          text: '📢 Campaigns',
          callback_data: 'camp:list:1',
        },
      ],
      [
        {
          text: '📊 Analytics',
          callback_data: 'menu:analytics',
        },
        {
          text: '💻 Health',
          callback_data: 'menu:health',
        },
      ],
      [
        {
          text: '🚨 Emergency',
          callback_data: 'menu:emergency',
        },
      ],
    ],
  };

  return { text, keyboard };
}

// ---------------- ACCOUNTS ----------------
async function accountsListView(page = 1, filter = 'ALL', search = '') {
  const limit = 8;

  const query = {
    page,
    limit,
  };

  if (filter && filter !== 'ALL') {
    query.status = filter;
  }

  if (search) {
    query.search = search;
  }

  const { accounts, pagination } =
    await admin.TelegramAccountService.listAccounts(query);

  const filterRow = ACCOUNT_FILTERS.map((f) => ({
    text: f === filter ? `• ${f} •` : f,
    callback_data: `acc:list:1:${f}`,
  }));

  if (!accounts.length) {
    const emptyText = search
      ? `📱 *Telegram Accounts*\n\nNo accounts match "${search}".`
      : '📱 *Telegram Accounts*\n\nNo accounts found for this filter.';

    return {
      text: emptyText,
      keyboard: {
        inline_keyboard: [
          filterRow,
          [
            {
              text: '➕ Add Account',
              callback_data: 'action:add_account',
            },
          ],
          [
            {
              text: '⬅ Menu',
              callback_data: 'menu:main',
            },
          ],
        ],
      },
    };
  }

  const lines = ['📱 *SELECT TELEGRAM ACCOUNT*'];

  if (search) {
    lines.push(`🔎 Search: "${search}"`);
  }

  lines.push('');

  const rows = [filterRow];

  accounts.forEach((a) => {
    const icon = ACCOUNT_ICON[a.account_status] || '⚪';

    rows.push([
      {
        text: `${icon} #${a.id}  ${a.phone_number}`,
        callback_data: `acc:view:${a.id}`,
      },
    ]);
  });

  const navRow = [];

  if (pagination.prev_page) {
    navRow.push({
      text: '◀ Prev',
      callback_data: `acc:list:${pagination.prev_page}:${filter}`,
    });
  }

  navRow.push({
    text: `Page ${pagination.current_page}/${pagination.total_pages}`,
    callback_data: 'noop',
  });

  if (pagination.next_page) {
    navRow.push({
      text: 'Next ▶',
      callback_data: `acc:list:${pagination.next_page}:${filter}`,
    });
  }

  if (navRow.length) {
    rows.push(navRow);
  }

  rows.push([
    {
      text: '➕ Add Account',
      callback_data: 'action:add_account',
    },
    {
      text: '⬅ Menu',
      callback_data: 'menu:main',
    },
  ]);

  return {
    text: lines.join('\n'),
    keyboard: {
      inline_keyboard: rows,
    },
  };
}

// ---------------- ACCOUNT DETAIL ----------------
// IMPORTANT:
// Keep this view as PLAIN TEXT.
// The account status can contain "_" such as LOGGED_OUT.
// If this text is sent with Telegram parse_mode: "Markdown",
// "_" can cause "can't parse entities" errors.
//
// Therefore the controller should also NOT pass parse_mode: "Markdown"
// when sending/editing this specific view.
async function accountDetailView(accountId) {
  const account = await admin.TelegramAccountService.getAccountById(accountId);

  if (!account) {
    return {
      text: 'Account not found.',
      keyboard: {
        inline_keyboard: [
          [
            {
              text: '⬅ Back',
              callback_data: 'acc:list:1:ALL',
            },
          ],
        ],
      },
    };
  }

  const icon = ACCOUNT_ICON[account.account_status] || '⚪';

  const total = Number(account.success_count) + Number(account.failure_count);

  const successRate =
    total > 0 ? (Number(account.success_count) / total) * 100 : 0;

  const text = [
    `📱 TELEGRAM ACCOUNT #${account.id}`,
    '',
    `📞 Phone: ${account.phone_number}`,
    `👤 Username: ${account.username ? '@' + account.username : '—'}`,
    `${icon} Status: ${account.account_status}`,
    `🔗 Connection: ${account.connection_status}`,
    `👥 Groups: ${account.group_count}`,
    total > 0
      ? `Success rate: ${progressBar(successRate)}`
      : 'Success rate: — (no jobs yet)',
    `✅ ${account.success_count}   ❌ ${account.failure_count}`,
    account.last_error_code
      ? `⚠️ Last error: ${account.last_error_code}`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  const actionRow1 = [
    {
      text: '🔍 Discover Groups',
      callback_data: `acc:discover:${account.id}`,
    },
    {
      text: '🔄 Refresh',
      callback_data: `acc:view:${account.id}`,
    },
  ];

  const actionRow2 = [];

  if (account.account_status === enums.ACCOUNT_STATUS.ACTIVE) {
    actionRow2.push({
      text: '⏸ Pause',
      callback_data: `acc:pause:${account.id}`,
    });
  } else if (account.account_status === enums.ACCOUNT_STATUS.PAUSED) {
    actionRow2.push({
      text: '▶ Resume',
      callback_data: `acc:resume:${account.id}`,
    });
  }

  if (account.account_status !== enums.ACCOUNT_STATUS.LOGGED_OUT) {
    actionRow2.push({
      text: '🚪 Logout',
      callback_data: `acc:logout:${account.id}`,
    });
  }

  const keyboard = {
    inline_keyboard: [
      actionRow1,
      actionRow2,
      [
        {
          text: '⬅ Back to list',
          callback_data: 'acc:list:1:ALL',
        },
        {
          text: '🏠 Menu',
          callback_data: 'menu:main',
        },
      ],
    ],
  };

  return {
    text,
    keyboard,
  };
}

// ---------------- CAMPAIGNS ----------------
async function campaignsListView(page = 1) {
  const limit = 6;

  const { campaigns, pagination } = await admin.CampaignService.listCampaigns({
    page,
    limit,
  });

  if (!campaigns.length) {
    return {
      text: '📢 *Campaigns*\n\nNo campaigns found yet.',
      keyboard: {
        inline_keyboard: [
          [
            {
              text: '⬅ Menu',
              callback_data: 'menu:main',
            },
          ],
        ],
      },
    };
  }

  const lines = ['📢 *CAMPAIGNS*', ''];

  const rows = [];

  campaigns.forEach((c) => {
    const icon = CAMPAIGN_ICON[c.status] || '⚪';

    lines.push(`${icon} *${c.name}*  (#${c.id})`);
    lines.push(`   Status: ${c.status}`);
    lines.push('');

    rows.push([
      {
        text: `View #${c.id} — ${c.name}`,
        callback_data: `camp:view:${c.id}`,
      },
    ]);
  });

  const navRow = [];

  if (pagination.prev_page) {
    navRow.push({
      text: '◀ Prev',
      callback_data: `camp:list:${pagination.prev_page}`,
    });
  }

  navRow.push({
    text: `Page ${pagination.current_page}/${pagination.total_pages}`,
    callback_data: 'noop',
  });

  if (pagination.next_page) {
    navRow.push({
      text: 'Next ▶',
      callback_data: `camp:list:${pagination.next_page}`,
    });
  }

  if (navRow.length) {
    rows.push(navRow);
  }

  rows.push([
    {
      text: '⬅ Menu',
      callback_data: 'menu:main',
    },
  ]);

  return {
    text: lines.join('\n'),
    keyboard: {
      inline_keyboard: rows,
    },
  };
}

async function campaignDetailView(campaignId) {
  const campaign = await admin.CampaignService.getCampaignById(campaignId);

  if (!campaign) {
    return {
      text: 'Campaign not found.',
      keyboard: {
        inline_keyboard: [
          [
            {
              text: '⬅ Back',
              callback_data: 'camp:list:1',
            },
          ],
        ],
      },
    };
  }

  const icon = CAMPAIGN_ICON[campaign.status] || '⚪';
  const dryRunIcon = DRY_RUN_ICON[campaign.dry_run_status] || '➖';

  const text = [
    `📢 *CAMPAIGN #${campaign.id}*`,
    '',
    `Name: ${campaign.name}`,
    `Status: ${icon} ${campaign.status}`,
    `Dry Run: ${dryRunIcon} ${campaign.dry_run_status || 'NOT_RUN'}`,
    `Target: ${campaign.target_mode}`,
  ].join('\n');

  const actionRow = [];

  if (
    [enums.CAMPAIGN_STATUS.DRAFT, enums.CAMPAIGN_STATUS.READY].includes(
      campaign.status,
    )
  ) {
    actionRow.push({
      text: '▶ Start',
      callback_data: `camp:start:${campaign.id}`,
    });
  }

  if (campaign.status === enums.CAMPAIGN_STATUS.RUNNING) {
    actionRow.push({
      text: '⏸ Pause',
      callback_data: `camp:pause:${campaign.id}`,
    });
  }

  if (campaign.status === enums.CAMPAIGN_STATUS.PAUSED) {
    actionRow.push({
      text: '▶ Resume',
      callback_data: `camp:resume:${campaign.id}`,
    });
  }

  if (
    [enums.CAMPAIGN_STATUS.RUNNING, enums.CAMPAIGN_STATUS.PAUSED].includes(
      campaign.status,
    )
  ) {
    actionRow.push({
      text: '⛔ Stop',
      callback_data: `camp:stop:${campaign.id}`,
    });
  }

  const rows = [];

  if (actionRow.length) {
    rows.push(actionRow);
  }

  rows.push([
    {
      text: '📊 Jobs',
      callback_data: `camp:jobs:${campaign.id}`,
    },
    {
      text: '🔄 Refresh',
      callback_data: `camp:view:${campaign.id}`,
    },
  ]);

  rows.push([
    {
      text: '⬅ Back to list',
      callback_data: 'camp:list:1',
    },
    {
      text: '🏠 Menu',
      callback_data: 'menu:main',
    },
  ]);

  return {
    text,
    keyboard: {
      inline_keyboard: rows,
    },
  };
}

async function campaignJobsSummaryView(campaignId) {
  const campaign = await admin.CampaignService.getCampaignById(campaignId);

  if (!campaign) {
    return {
      text: 'Campaign not found.',
      keyboard: {
        inline_keyboard: [
          [
            {
              text: '⬅ Back',
              callback_data: 'camp:list:1',
            },
          ],
        ],
      },
    };
  }

  const { pagination: totalMeta } = await admin.JobService.getJobsForCampaign(
    campaignId,
    { limit: 1 },
  );

  const success = await admin.JobService.getJobsForCampaign(campaignId, {
    limit: 1,
    status: enums.JOB_STATUS.SUCCESS,
  });

  const failed = await admin.JobService.getJobsForCampaign(campaignId, {
    limit: 1,
    status: enums.JOB_STATUS.FAILED,
  });

  const pending = await admin.JobService.getJobsForCampaign(campaignId, {
    limit: 1,
    status: enums.JOB_STATUS.PENDING,
  });

  const rate =
    totalMeta.total_records > 0
      ? (success.pagination.total_records / totalMeta.total_records) * 100
      : 0;

  const text = [
    `📊 *JOBS — Campaign #${campaign.id}*`,
    '',
    `Total: ${totalMeta.total_records}`,
    totalMeta.total_records > 0 ? progressBar(rate) : null,
    `✅ Success: ${success.pagination.total_records}`,
    `❌ Failed: ${failed.pagination.total_records}`,
    `⏳ Pending: ${pending.pagination.total_records}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    text,
    keyboard: {
      inline_keyboard: [
        [
          {
            text: '🔄 Refresh',
            callback_data: `camp:jobs:${campaign.id}`,
          },
        ],
        [
          {
            text: '⬅ Back to campaign',
            callback_data: `camp:view:${campaign.id}`,
          },
        ],
      ],
    },
  };
}

// ---------------- Generic confirmation dialog ----------------
// Used before any destructive action (logout, stop campaign, emergency stop).
function confirmDialog(promptText, confirmData, cancelData) {
  return {
    text: `⚠️ *Are you sure?*\n\n${promptText}`,
    keyboard: {
      inline_keyboard: [
        [
          {
            text: '✅ Yes, continue',
            callback_data: confirmData,
          },
          {
            text: '❌ Cancel',
            callback_data: cancelData,
          },
        ],
      ],
    },
  };
}

// ---------------- MESSAGE TEMPLATES ----------------
async function templatesListView(page = 1) {
  const limit = 8;

  const { templates, pagination } =
    await admin.MessageTemplateService.listTemplates({
      page,
      limit,
    });

  if (!templates.length) {
    return {
      text: '📝 *Message Templates*\n\nNo templates yet.',
      keyboard: {
        inline_keyboard: [
          [
            {
              text: '➕ Add Template',
              callback_data: 'action:add_template',
            },
          ],
          [
            {
              text: '⬅ Menu',
              callback_data: 'menu:main',
            },
          ],
        ],
      },
    };
  }

  const rows = templates.map((t) => {
    const icon =
      t.status === 'ACTIVE' ? '🟢' : t.status === 'ARCHIVED' ? '⚫' : '⚪';

    const imgIcon = t.image_url ? '🖼️' : '📝';

    return [
      {
        text: `${icon} ${imgIcon} #${t.id}  ${t.name}`,
        callback_data: `tmpl:view:${t.id}`,
      },
    ];
  });

  const navRow = [];

  if (pagination.prev_page) {
    navRow.push({
      text: '◀ Prev',
      callback_data: `tmpl:list:${pagination.prev_page}`,
    });
  }

  navRow.push({
    text: `Page ${pagination.current_page}/${pagination.total_pages}`,
    callback_data: 'noop',
  });

  if (pagination.next_page) {
    navRow.push({
      text: 'Next ▶',
      callback_data: `tmpl:list:${pagination.next_page}`,
    });
  }

  if (navRow.length) {
    rows.push(navRow);
  }

  rows.push([
    {
      text: '➕ Add Template',
      callback_data: 'action:add_template',
    },
    {
      text: '⬅ Menu',
      callback_data: 'menu:main',
    },
  ]);

  return {
    text: '📝 *MESSAGE TEMPLATES*\n\n🖼️ = has image   📝 = text only',
    keyboard: {
      inline_keyboard: rows,
    },
  };
}

// Returned separately from other detail views because it may include an
// image — the controller decides whether to send it as a photo or plain
// text message (Telegram can't "edit" a text message into a photo message).
async function templateDetailView(templateId) {
  const t = await admin.MessageTemplateService.getTemplateById(templateId);

  if (!t) {
    return {
      text: 'Template not found.',
      keyboard: {
        inline_keyboard: [
          [
            {
              text: '⬅ Back',
              callback_data: 'tmpl:list:1',
            },
          ],
        ],
      },
      image_url: null,
    };
  }

  const text = [
    `📝 *TEMPLATE #${t.id}*`,
    '',
    `Name: ${t.name}`,
    `Status: ${t.status}   Version: v${t.version_no}`,
    '',
    t.message_text,
  ].join('\n');

  const keyboard = {
    inline_keyboard: [
      [
        {
          text: '🔄 Refresh',
          callback_data: `tmpl:view:${t.id}`,
        },
      ],
      [
        {
          text: '⬅ Back to list',
          callback_data: 'tmpl:list:1',
        },
        {
          text: '🏠 Menu',
          callback_data: 'menu:main',
        },
      ],
    ],
  };

  return {
    text,
    keyboard,
    image_url: t.image_url || null,
  };
}

// ---------------- GUIDED CAMPAIGN CREATION (multi-select accounts) ----------------
async function newCampaignTemplateSelectView(page = 1) {
  const limit = 8;

  const { templates, pagination } =
    await admin.MessageTemplateService.listTemplates({
      page,
      limit,
      status: 'ACTIVE',
    });

  if (!templates.length) {
    return {
      text: '📝 *Step 1 of 3 — Choose a template*\n\nNo ACTIVE templates found. Create one with /add_template and set its status to ACTIVE first.',
      keyboard: {
        inline_keyboard: [
          [
            {
              text: '❌ Cancel',
              callback_data: 'newcamp:cancel',
            },
          ],
        ],
      },
    };
  }

  const rows = templates.map((t) => [
    {
      text: `${t.image_url ? '🖼️' : '📝'} #${t.id}  ${t.name}`,
      callback_data: `newcamp:template:${t.id}`,
    },
  ]);

  const navRow = [];

  if (pagination.prev_page) {
    navRow.push({
      text: '◀ Prev',
      callback_data: `newcamp:tlist:${pagination.prev_page}`,
    });
  }

  if (pagination.next_page) {
    navRow.push({
      text: 'Next ▶',
      callback_data: `newcamp:tlist:${pagination.next_page}`,
    });
  }

  if (navRow.length) {
    rows.push(navRow);
  }

  rows.push([
    {
      text: '❌ Cancel',
      callback_data: 'newcamp:cancel',
    },
  ]);

  return {
    text: '📝 *Step 1 of 3 — Choose a template*\n\nOnly ACTIVE templates are shown.',
    keyboard: {
      inline_keyboard: rows,
    },
  };
}

async function newCampaignAccountsSelectView(selectedIds = [], page = 1) {
  const limit = 8;

  const { accounts, pagination } =
    await admin.TelegramAccountService.listAccounts({
      page,
      limit,
      status: enums.ACCOUNT_STATUS.ACTIVE,
    });

  const rows = accounts.map((a) => {
    // Number(...) normalization: selectedIds is built from parsed
    // callback_data (JS numbers), while a.id can come back as a string
    // (Postgres BIGINT via Sequelize) — without this the checkbox
    // would never render as ticked.
    const checked = selectedIds.map(Number).includes(Number(a.id));

    const box = checked ? '☑️' : '⬜';

    return [
      {
        text: `${box} #${a.id}  ${a.phone_number}`,
        callback_data: `newcamp:toggle_acc:${a.id}`,
      },
    ];
  });

  const navRow = [];

  if (pagination.prev_page) {
    navRow.push({
      text: '◀ Prev',
      callback_data: `newcamp:alist:${pagination.prev_page}`,
    });
  }

  if (pagination.next_page) {
    navRow.push({
      text: 'Next ▶',
      callback_data: `newcamp:alist:${pagination.next_page}`,
    });
  }

  if (navRow.length) {
    rows.push(navRow);
  }

  rows.push([
    {
      text: `✅ Done (${selectedIds.length} selected)`,
      callback_data: 'newcamp:accounts_done',
    },
  ]);

  rows.push([
    {
      text: '❌ Cancel',
      callback_data: 'newcamp:cancel',
    },
  ]);

  const text = accounts.length
    ? `📱 *Step 2 of 3 — Select accounts*\n\nTap accounts to select/deselect (multiple allowed). Only ACTIVE accounts are shown.\nSelected: ${selectedIds.length}`
    : '📱 *Step 2 of 3 — Select accounts*\n\nNo ACTIVE accounts found. Connect one first with /add_account.';

  return {
    text,
    keyboard: {
      inline_keyboard: rows,
    },
  };
}

module.exports = {
  quickMenuKeyboard,
  mainMenu,
  accountsListView,
  accountDetailView,
  campaignsListView,
  campaignDetailView,
  campaignJobsSummaryView,
  confirmDialog,
  templatesListView,
  templateDetailView,
  newCampaignTemplateSelectView,
  newCampaignAccountsSelectView,
  ACCOUNT_FILTERS,
};
