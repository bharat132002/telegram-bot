const {
  authorizeControlBotMessage,
} = require('../../../middleware/v1/controlBot/ControlBotAuth');
const { ControlBotService } = require('../../../services/v1/controlBot');
const BotUIService = require('../../../services/v1/controlBot/BotUIService');
const chatState = require('../../../services/v1/controlBot/chatState');
const { ALL_COMMANDS } = require('../../../constants/botCommands');
const { AuditLog } = require('../../../models/v1');
const admin = require('../../../services/v1/admin');
const logger = require('../../../config/logger');

const HELP_TEXT = `*Available commands*

*General*
/start — open the control menu
/help — show this help
/status — system status
/health — system health

*Accounts*
/accounts [search text] — list / search Telegram accounts
/account <id> — view one account
/add_account — guided: add + login a new account
/verify_account — guided: submit the OTP you received
/discover_groups <id> — discover an account's groups
/pause_account <id>  /resume_account <id>  /logout_account <id>

*Templates*
/templates — list message templates (🖼️ = has an image)
/add_template — guided: create a template, with an optional image

*Campaigns*
/campaigns — list campaigns
/campaign <id> — view one campaign
/create_campaign — guided: pick a template, tick accounts, name it, done
/start_campaign <id>  /pause_campaign <id>  /resume_campaign <id>  /stop_campaign <id>

*Analytics & Emergency*
/analytics — analytics overview
/emergency_stop [reason]  /emergency_resume

Tip: type "/" to see every command in Telegram's native menu. Most also work
without typing an ID, via the buttons under /accounts, /templates and /campaigns,
and the 📱 Accounts / 📢 Campaigns / 📊 Analytics / 💻 Health quick-menu below the
input box. Destructive actions (logout, stop, emergency stop) always confirm first.
If a template's image link ever breaks, the message still sends — text only, no error.`;

const PERMISSION_FOR = {
  '/pause_account': 'account_pause',
  '/resume_account': 'account_resume',
  '/logout_account': 'account_logout',
  '/add_account': 'account_add',
  '/verify_account': 'account_connect',
  '/discover_groups': 'group_refresh',
  '/templates': 'template_view',
  '/add_template': 'template_create',
  '/create_campaign': 'campaign_create',
  '/start_campaign': 'campaign_start',
  '/pause_campaign': 'campaign_pause',
  '/resume_campaign': 'campaign_resume',
  '/stop_campaign': 'campaign_stop',
  '/emergency_stop': 'emergency_stop',
  '/emergency_resume': 'emergency_resume',
};

const CALLBACK_PERMISSION_FOR = {
  'acc:pause': 'account_pause',
  'acc:resume': 'account_resume',
  'acc:logout': 'account_logout',
  'acc:discover': 'group_refresh',
  'camp:start': 'campaign_start',
  'camp:pause': 'campaign_pause',
  'camp:resume': 'campaign_resume',
  'camp:stop': 'campaign_stop',
  'emg:stop': 'emergency_stop',
  'emg:resume': 'emergency_resume',
  'action:add_account': 'account_add',
  'action:add_template': 'template_create',
  'action:create_campaign': 'campaign_create',
  'newcamp:template': 'campaign_create',
  'newcamp:toggle_acc': 'campaign_create',
  'newcamp:accounts_done': 'campaign_create',
};

const DESTRUCTIVE = {
  'acc:logout': {
    prompt: (id) =>
      `Log out Telegram account #${id}? Its session will be revoked and it will stop sending messages.`,
    cancelTo: (id) => `acc:view:${id}`,
  },

  'camp:stop': {
    prompt: (id) =>
      `Stop campaign #${id}? Pending jobs will be cancelled — this can't be resumed later.`,
    cancelTo: (id) => `camp:view:${id}`,
  },

  'emg:stop': {
    prompt: () =>
      'Activate a GLOBAL emergency stop? This halts ALL new job execution across every account and campaign.',
    cancelTo: () => 'menu:emergency',
  },
};

async function registerBotCommands(bot) {
  try {
    await bot.setMyCommands(ALL_COMMANDS);
    logger.controlBot.info(
      `Registered ${ALL_COMMANDS.length} native bot commands`,
    );
  } catch (error) {
    logger.controlBot.error(
      `Failed to register bot commands: ${error.message}`,
    );
  }
}

async function typing(bot, chatId) {
  try {
    await bot.sendChatAction(chatId, 'typing');
  } catch (e) {
    // Non-critical
  }
}

async function auditAndReply(bot, chatId, user, action, arg, replyFn) {
  await AuditLog.create({
    user_id: user.id,
    action: `CONTROL_BOT_${action}`,
    entity_type: 'control_bot',
    new_data_json: { arg },
  });

  return replyFn();
}

// Sends a template preview that MAY include an image.
// If image sending fails, falls back to text.
async function sendTemplatePreview(bot, chatId, view) {
  if (view.image_url) {
    try {
      return await bot.sendPhoto(chatId, view.image_url, {
        caption: view.text,
        reply_markup: view.keyboard,
      });
    } catch (error) {
      logger.controlBot.warn(
        `Template image preview failed, falling back to text: ${error.message}`,
      );
    }
  }

  return safeSendMessage(bot, chatId, view.text, {
    parse_mode: 'Markdown',
    reply_markup: view.keyboard,
  });
}

async function safeSendMessage(bot, chatId, text, options = {}) {
  const payload = { ...options };

  try {
    return await bot.sendMessage(chatId, text, payload);
  } catch (error) {
    const description =
      error?.response?.body?.description || error?.message || '';

    const fallbackOptions = { ...payload };
    let fallbackPerformed = false;

    if (
      description.includes("can't parse entities") ||
      description.includes('parse mode')
    ) {
      delete fallbackOptions.parse_mode;
      fallbackPerformed = true;
    }

    if (
      description.includes('Wrong reply markup') ||
      description.includes('reply_markup')
    ) {
      delete fallbackOptions.reply_markup;
      fallbackPerformed = true;
    }

    if (fallbackPerformed) {
      logger.controlBot.warn(
        'Control bot sendMessage recovered with fallback',
        {
          chatId,
          text: text?.slice(0, 200),
          original_reply_markup: payload.reply_markup
            ? typeof payload.reply_markup === 'string'
              ? payload.reply_markup
              : JSON.stringify(payload.reply_markup)
            : undefined,
          fallback_options: Object.keys(fallbackOptions),
          description,
        },
      );

      return bot.sendMessage(chatId, text, fallbackOptions);
    }

    logger.controlBot.error('Control bot sendMessage failed', {
      chatId,
      text: text?.slice(0, 200),
      reply_markup: payload.reply_markup
        ? typeof payload.reply_markup === 'string'
          ? payload.reply_markup
          : JSON.stringify(payload.reply_markup)
        : undefined,
      description,
      error: error?.response?.body || {
        name: error.name,
        message: error.message,
        stack: error.stack,
      },
    });

    throw error;
  }
}

// ----------------------------------------------------
// Guided flow starters
// ----------------------------------------------------

async function startAddAccountFlow(bot, chatId) {
  chatState.set(chatId, {
    step: 'AWAITING_PHONE_NUMBER',
  });

  return bot.sendMessage(
    chatId,
    '📱 *Add Telegram Account*\n\n' +
      'Send the phone number of the authorized account, ' +
      'with country code (e.g. `+15550001111`). ' +
      'Send /help to cancel.',
    {
      parse_mode: 'Markdown',
    },
  );
}

async function startAddTemplateFlow(bot, chatId) {
  chatState.set(chatId, {
    step: 'AWAITING_TEMPLATE_NAME',
  });

  return bot.sendMessage(
    chatId,
    '📝 *Add Message Template*\n\n' +
      'Send a short name for this template ' +
      '(e.g. `Summer Promo`). Send /help to cancel.',
    {
      parse_mode: 'Markdown',
    },
  );
}

async function startCreateCampaignFlow(bot, chatId) {
  chatState.set(chatId, {
    step: 'NEWCAMP_TEMPLATE',
  });

  const view = await BotUIService.newCampaignTemplateSelectView(1);

  return safeSendMessage(bot, chatId, view.text, {
    parse_mode: 'Markdown',
    reply_markup: view.keyboard,
  });
}

// ----------------------------------------------------
// Multi-step conversation handler
// ----------------------------------------------------

async function handleConversationState(bot, msg, user, state) {
  const chatId = msg.chat.id;
  const text = (msg.text || '').trim();

  await typing(bot, chatId);

  // --------------------------------------------------
  // Add account:
  // phone -> OTP -> optional 2FA
  // --------------------------------------------------

  if (state.step === 'AWAITING_PHONE_NUMBER') {
    if (!text || text.startsWith('/')) {
      chatState.clear(chatId);

      return bot.sendMessage(chatId, 'Add-account cancelled.');
    }

    try {
      const result = await ControlBotService.addAccountStart(user, text);

      chatState.set(chatId, {
        step: 'AWAITING_OTP',
        account_id: result.account_id,
        phone_code_hash: result.phone_code_hash,
      });

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_ADD_ACCOUNT',
        entity_type: 'control_bot',
        new_data_json: {
          phone_number: text,
        },
      });

      return bot.sendMessage(
        chatId,
        `📩 OTP sent to ${text}.\n\n` +
          'Reply with the code you received ' +
          '(or /verify_account to restart this step).',
      );
    } catch (error) {
      chatState.clear(chatId);

      logger.controlBot.error(error.message);

      return bot.sendMessage(
        chatId,
        `Could not start login: ${error.safeMessage || error.message}`,
      );
    }
  }

  // --------------------------------------------------
  // OTP verification
  // --------------------------------------------------

  if (state.step === 'AWAITING_OTP') {
    if (!text || text.startsWith('/')) {
      chatState.clear(chatId);

      return bot.sendMessage(chatId, 'Verification cancelled.');
    }

    try {
      const account = await ControlBotService.verifyAccountOtp(
        user,
        state.account_id,
        text,
        state.phone_code_hash,
      );

      chatState.clear(chatId);

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_VERIFY_ACCOUNT',
        entity_type: 'control_bot',
        entity_id: state.account_id,
      });

      const view = await BotUIService.accountDetailView(account.id);

      // IMPORTANT:
      // Account detail is intentionally sent WITHOUT
      // Markdown because dynamic values like
      // LOGGED_OUT contain "_" which breaks Telegram Markdown.
      return bot.sendMessage(
        chatId,
        `✅ Account connected successfully!\n\n${view.text}`,
        {
          reply_markup: view.keyboard,
        },
      );
    } catch (error) {
      const msgText = error.message || '';

      if (msgText.includes('SESSION_PASSWORD_NEEDED')) {
        chatState.set(chatId, {
          ...state,
          step: 'AWAITING_2FA_PASSWORD',
          otp: text,
        });

        return bot.sendMessage(
          chatId,
          '🔒 This account has 2-Step Verification enabled.\n' +
            "Reply with the account's 2FA password.",
        );
      }

      chatState.clear(chatId);

      logger.controlBot.error(msgText);

      return bot.sendMessage(
        chatId,
        `Verification failed: ${error.safeMessage || msgText}`,
      );
    }
  }

  // --------------------------------------------------
  // 2FA password
  // --------------------------------------------------

  if (state.step === 'AWAITING_2FA_PASSWORD') {
    if (!text || text.startsWith('/')) {
      chatState.clear(chatId);

      return bot.sendMessage(chatId, 'Verification cancelled.');
    }

    try {
      const account = await ControlBotService.verifyAccountOtp(
        user,
        state.account_id,
        state.otp,
        state.phone_code_hash,
        text,
      );

      chatState.clear(chatId);

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_VERIFY_ACCOUNT',
        entity_type: 'control_bot',
        entity_id: state.account_id,
      });

      const view = await BotUIService.accountDetailView(account.id);

      return bot.sendMessage(
        chatId,
        `✅ Account connected successfully!\n\n${view.text}`,
        {
          reply_markup: view.keyboard,
        },
      );
    } catch (error) {
      chatState.clear(chatId);

      logger.controlBot.error(error.message);

      return bot.sendMessage(
        chatId,
        `Verification failed: ${error.safeMessage || error.message}`,
      );
    }
  }

  // --------------------------------------------------
  // Add template:
  // name -> message text -> optional image URL
  // --------------------------------------------------

  if (state.step === 'AWAITING_TEMPLATE_NAME') {
    if (!text || text.startsWith('/')) {
      chatState.clear(chatId);

      return bot.sendMessage(chatId, 'Add-template cancelled.');
    }

    chatState.set(chatId, {
      step: 'AWAITING_TEMPLATE_TEXT',
      name: text,
    });

    return bot.sendMessage(
      chatId,
      `Got it — *${text}*.\n\n` +
        'Now send the message text this template should contain.',
      {
        parse_mode: 'Markdown',
      },
    );
  }

  if (state.step === 'AWAITING_TEMPLATE_TEXT') {
    if (!text || text.startsWith('/')) {
      chatState.clear(chatId);

      return bot.sendMessage(chatId, 'Add-template cancelled.');
    }

    chatState.set(chatId, {
      ...state,
      step: 'AWAITING_TEMPLATE_IMAGE',
      message_text: text,
    });

    return bot.sendMessage(
      chatId,
      'Optional: send an image URL to attach to this template ' +
        '(any public link — a CDN, S3, etc.), or send `skip` ' +
        'to leave it text-only.\n\n' +
        '_If the image link ever breaks later, the message still sends ' +
        'as text — never an error._',
      {
        parse_mode: 'Markdown',
      },
    );
  }

  if (state.step === 'AWAITING_TEMPLATE_IMAGE') {
    if (!text || text.startsWith('/')) {
      chatState.clear(chatId);

      return bot.sendMessage(chatId, 'Add-template cancelled.');
    }

    const imageUrl = text.toLowerCase() === 'skip' ? null : text;

    try {
      const template = await admin.MessageTemplateService.createTemplate(
        {
          name: state.name,
          message_text: state.message_text,
          image_url: imageUrl,
        },
        user.id,
      );

      chatState.clear(chatId);

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_ADD_TEMPLATE',
        entity_type: 'message_templates',
        entity_id: template.id,
      });

      const view = await BotUIService.templateDetailView(template.id);

      await bot.sendMessage(
        chatId,
        '✅ Template created! ' +
          '(status: DRAFT — set to ACTIVE via /templates before using it in a campaign)',
      );

      return sendTemplatePreview(bot, chatId, view);
    } catch (error) {
      chatState.clear(chatId);

      logger.controlBot.error(error.message);

      return bot.sendMessage(
        chatId,
        `Could not create template: ${error.safeMessage || error.message}`,
      );
    }
  }

  // --------------------------------------------------
  // Create campaign:
  // template + selected accounts -> campaign name
  // --------------------------------------------------

  if (state.step === 'NEWCAMP_NAME') {
    if (!text || text.startsWith('/')) {
      chatState.clear(chatId);

      return bot.sendMessage(chatId, 'Campaign creation cancelled.');
    }

    try {
      const campaign = await admin.CampaignService.createCampaign(
        {
          name: text,
          template_id: state.template_id,
          target_mode: 'ALL_JOINED',
          account_ids: state.selected,
          dry_run_enabled: true,
        },
        user.id,
      );

      await admin.CampaignService.runDryRun(campaign.id);

      chatState.clear(chatId);

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_CREATE_CAMPAIGN',
        entity_type: 'campaigns',
        entity_id: campaign.id,
      });

      const view = await BotUIService.campaignDetailView(campaign.id);

      return safeSendMessage(
        bot,
        chatId,
        `✅ Campaign *${text}* created and dry-run checked!\n\n${view.text}`,
        {
          parse_mode: 'Markdown',
          reply_markup: view.keyboard,
        },
      );
    } catch (error) {
      chatState.clear(chatId);

      logger.controlBot.error(error.message);

      return bot.sendMessage(
        chatId,
        `Could not create campaign: ${error.safeMessage || error.message}`,
      );
    }
  }
}

// ----------------------------------------------------
// Text / command message handler
// ----------------------------------------------------

async function handleMessage(bot, msg) {
  const chatId = msg.chat.id;
  const text = (msg.text || '').trim();

  const auth = await authorizeControlBotMessage(msg);

  if (!auth.authorized) {
    if (text.startsWith('/')) {
      return bot.sendMessage(
        chatId,
        'You are not authorized to use this control bot.',
      );
    }

    return;
  }

  const { user } = auth;

  const QUICK_MAP = {
    '📱 Accounts': '/accounts',
    '📢 Campaigns': '/campaigns',
    '📊 Analytics': '/analytics',
    '💻 Health': '/health',
  };

  const normalizedText = QUICK_MAP[text] || text;

  const state = chatState.get(chatId);

  const restartCommands = [
    '/add_account',
    '/verify_account',
    '/add_template',
    '/create_campaign',
  ];

  if (state && !restartCommands.some((c) => normalizedText.startsWith(c))) {
    return handleConversationState(
      bot,
      {
        ...msg,
        text: normalizedText,
      },
      user,
      state,
    );
  }

  if (!normalizedText.startsWith('/')) {
    return;
  }

  const [commandRaw, ...args] = normalizedText.split(' ');

  const command = commandRaw.split('@')[0];

  const arg = args.join(' ').trim();

  const requiredPermission = PERMISSION_FOR[command];

  if (
    requiredPermission &&
    !ControlBotService.hasPermission(user, requiredPermission)
  ) {
    return bot.sendMessage(
      chatId,
      'You do not have permission to run this command.',
    );
  }

  await typing(bot, chatId);

  try {
    switch (command) {
      case '/start': {
        const view = await BotUIService.mainMenu();

        await bot.sendMessage(chatId, view.text, {
          parse_mode: 'Markdown',
          reply_markup: view.keyboard,
        });

        return bot.sendMessage(chatId, 'Quick menu enabled below 👇', {
          reply_markup: BotUIService.quickMenuKeyboard(),
        });
      }

      case '/help':
        return bot.sendMessage(chatId, HELP_TEXT, {
          parse_mode: 'Markdown',
        });

      case '/status':
        return bot.sendMessage(chatId, await ControlBotService.status(user));

      case '/health':
        return bot.sendMessage(chatId, await ControlBotService.health(user));

      case '/accounts': {
        const view = await BotUIService.accountsListView(1, 'ALL', arg);

        return bot.sendMessage(chatId, view.text, {
          reply_markup: view.keyboard,
        });
      }

      case '/account': {
        if (!arg) {
          const view = await BotUIService.accountsListView(1);

          return bot.sendMessage(
            chatId,
            'Select an account below, or send `/account <id>` directly:\n\n' +
              view.text,
            {
              parse_mode: 'Markdown',
              reply_markup: view.keyboard,
            },
          );
        }

        const view = await BotUIService.accountDetailView(arg);

        // IMPORTANT:
        // Do NOT use Markdown here.
        // Account status may contain values such as
        // LOGGED_OUT, which causes Telegram Markdown
        // entity parsing errors.
        return bot.sendMessage(chatId, view.text, {
          reply_markup: view.keyboard,
        });
      }

      case '/add_account':
        return startAddAccountFlow(bot, chatId);

      case '/verify_account':
        if (arg) {
          const [accId, otp] = arg.split(' ');

          if (accId && otp) {
            try {
              const account = await ControlBotService.verifyAccountOtp(
                user,
                accId,
                otp,
                chatState.get(chatId)?.phone_code_hash,
              );

              const view = await BotUIService.accountDetailView(account.id);

              return bot.sendMessage(
                chatId,
                `✅ Account connected!\n\n${view.text}`,
                {
                  reply_markup: view.keyboard,
                },
              );
            } catch (error) {
              return bot.sendMessage(
                chatId,
                `Verification failed: ${error.safeMessage || error.message}`,
              );
            }
          }
        }

        return bot.sendMessage(
          chatId,
          'Use /add_account first — it will prompt you for the OTP automatically once sent.',
        );

      case '/discover_groups':
        if (!arg) {
          return bot.sendMessage(
            chatId,
            "Usage: /discover_groups <account_id> — or use the 🔍 button on an account's detail view.",
          );
        }

        return auditAndReply(
          bot,
          chatId,
          user,
          'DISCOVER_GROUPS',
          arg,
          async () =>
            bot.sendMessage(
              chatId,
              await ControlBotService.discoverGroups(user, arg),
            ),
        );

      case '/pause_account':
        return auditAndReply(
          bot,
          chatId,
          user,
          'PAUSE_ACCOUNT',
          arg,
          async () =>
            bot.sendMessage(
              chatId,
              await ControlBotService.pauseAccount(user, arg),
            ),
        );

      case '/resume_account':
        return auditAndReply(
          bot,
          chatId,
          user,
          'RESUME_ACCOUNT',
          arg,
          async () =>
            bot.sendMessage(
              chatId,
              await ControlBotService.resumeAccount(user, arg),
            ),
        );

      case '/logout_account': {
        if (!arg) {
          return bot.sendMessage(
            chatId,
            'Usage: /logout_account <account_id> — or use the Logout button (asks for confirmation).',
          );
        }

        const d = DESTRUCTIVE['acc:logout'];

        const dlg = BotUIService.confirmDialog(
          d.prompt(arg),
          `confirm:acc:logout:${arg}`,
          d.cancelTo(arg),
        );

        return bot.sendMessage(chatId, dlg.text, {
          parse_mode: 'Markdown',
          reply_markup: dlg.keyboard,
        });
      }

      case '/templates': {
        const view = await BotUIService.templatesListView(1);

        return bot.sendMessage(chatId, view.text, {
          parse_mode: 'Markdown',
          reply_markup: view.keyboard,
        });
      }

      case '/add_template':
        return startAddTemplateFlow(bot, chatId);

      case '/campaigns': {
        const view = await BotUIService.campaignsListView(1);

        return bot.sendMessage(chatId, view.text, {
          parse_mode: 'Markdown',
          reply_markup: view.keyboard,
        });
      }

      case '/campaign': {
        if (!arg) {
          const view = await BotUIService.campaignsListView(1);

          return bot.sendMessage(
            chatId,
            'Select a campaign below, or send `/campaign <id>` directly:\n\n' +
              view.text,
            {
              parse_mode: 'Markdown',
              reply_markup: view.keyboard,
            },
          );
        }

        const view = await BotUIService.campaignDetailView(arg);

        return bot.sendMessage(chatId, view.text, {
          parse_mode: 'Markdown',
          reply_markup: view.keyboard,
        });
      }

      case '/create_campaign':
        return startCreateCampaignFlow(bot, chatId);

      case '/start_campaign':
        if (!arg) {
          return bot.sendMessage(
            chatId,
            'Usage: /start_campaign <campaign_id> — or use the Start button on a campaign detail screen.',
          );
        }

        return auditAndReply(
          bot,
          chatId,
          user,
          'START_CAMPAIGN',
          arg,
          async () =>
            bot.sendMessage(
              chatId,
              await ControlBotService.startCampaign(user, arg),
            ),
        );

      case '/pause_campaign':
        if (!arg) {
          return bot.sendMessage(
            chatId,
            'Usage: /pause_campaign <campaign_id> — or use the Pause button on a campaign detail screen.',
          );
        }

        return auditAndReply(
          bot,
          chatId,
          user,
          'PAUSE_CAMPAIGN',
          arg,
          async () =>
            bot.sendMessage(
              chatId,
              await ControlBotService.pauseCampaign(user, arg),
            ),
        );

      case '/resume_campaign':
        return auditAndReply(
          bot,
          chatId,
          user,
          'RESUME_CAMPAIGN',
          arg,
          async () =>
            bot.sendMessage(
              chatId,
              await ControlBotService.resumeCampaign(user, arg),
            ),
        );

      case '/stop_campaign': {
        if (!arg) {
          return bot.sendMessage(
            chatId,
            'Usage: /stop_campaign <campaign_id> — or use the Stop button (asks for confirmation).',
          );
        }

        const d = DESTRUCTIVE['camp:stop'];

        const dlg = BotUIService.confirmDialog(
          d.prompt(arg),
          `confirm:camp:stop:${arg}`,
          d.cancelTo(arg),
        );

        return bot.sendMessage(chatId, dlg.text, {
          parse_mode: 'Markdown',
          reply_markup: dlg.keyboard,
        });
      }

      case '/analytics':
        return bot.sendMessage(chatId, await ControlBotService.analytics(user));

      case '/emergency_stop': {
        const d = DESTRUCTIVE['emg:stop'];

        const dlg = BotUIService.confirmDialog(
          d.prompt() + (arg ? `\n\nReason: ${arg}` : ''),
          `confirm:emg:stop:${encodeURIComponent(arg || '')}`,
          d.cancelTo(),
        );

        return bot.sendMessage(chatId, dlg.text, {
          parse_mode: 'Markdown',
          reply_markup: dlg.keyboard,
        });
      }

      case '/emergency_resume':
        return auditAndReply(
          bot,
          chatId,
          user,
          'EMERGENCY_RESUME',
          arg,
          async () =>
            bot.sendMessage(
              chatId,
              await ControlBotService.emergencyResume(user),
            ),
        );

      default:
        return bot.sendMessage(
          chatId,
          'Unknown command. Send /help for the list of commands.',
        );
    }
  } catch (error) {
    logger.controlBot.error('Control bot callback failed', {
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
        errors: error.errors
          ? error.errors.map((item) => ({
              message: item.message,
              path: item.path,
              value: item.value,
              type: item.type,
            }))
          : undefined,
        response: error.response?.body,
      },
      queryData: query?.data,
      chatId,
      userId: user?.id,
    });

    return bot.sendMessage(
      chatId,
      `❌ ${error.message || 'Something went wrong while running that command.'}`,
    );
  }
}

// ----------------------------------------------------
// Executes actual mutation for a given action.
// Shared by direct button presses and confirmations.
// ----------------------------------------------------

async function executeAction(user, ns, action, arg) {
  const key = `${ns}:${action}`;

  switch (key) {
    case 'acc:pause':
      await ControlBotService.pauseAccount(user, arg);

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_PAUSE_ACCOUNT',
        entity_type: 'telegram_accounts',
        entity_id: arg,
      });

      return {
        view: await BotUIService.accountDetailView(arg),
        alertText: 'Account paused',
      };

    case 'acc:resume':
      await ControlBotService.resumeAccount(user, arg);

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_RESUME_ACCOUNT',
        entity_type: 'telegram_accounts',
        entity_id: arg,
      });

      return {
        view: await BotUIService.accountDetailView(arg),
        alertText: 'Account resumed',
      };

    case 'acc:logout': {
      try {
        await ControlBotService.logoutAccount(user, arg);
      } catch (error) {
        logger.controlBot.error('LOGOUT ACCOUNT FAILED', {
          name: error.name,
          message: error.message,
          stack: error.stack,
          errors: error.errors?.map((e) => ({
            message: e.message,
            path: e.path,
            value: e.value,
            type: e.type,
          })),
          accountId: arg,
          userId: user.id,
        });

        throw error;
      }

      try {
        await AuditLog.create({
          user_id: user.id,
          action: 'CONTROL_BOT_LOGOUT_ACCOUNT',
          entity_type: 'telegram_accounts',
          entity_id: arg,
        });
      } catch (error) {
        logger.controlBot.error('LOGOUT AUDIT LOG FAILED', {
          name: error.name,
          message: error.message,
          stack: error.stack,
          errors: error.errors?.map((e) => ({
            message: e.message,
            path: e.path,
            value: e.value,
            type: e.type,
          })),
          accountId: arg,
          userId: user.id,
        });

        throw error;
      }

      return {
        view: await BotUIService.accountDetailView(arg),
        alertText: 'Account logged out',
      };
    }
    case 'acc:discover': {
      const resultMsg = await ControlBotService.discoverGroups(user, arg);

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_DISCOVER_GROUPS',
        entity_type: 'telegram_accounts',
        entity_id: arg,
      });

      return {
        view: await BotUIService.accountDetailView(arg),
        alertText: resultMsg.slice(0, 190),
      };
    }

    case 'camp:start': {
      const resultMsg = await ControlBotService.startCampaign(user, arg);

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_START_CAMPAIGN',
        entity_type: 'campaigns',
        entity_id: arg,
      });

      return {
        view: await BotUIService.campaignDetailView(arg),
        alertText: resultMsg.slice(0, 190),
      };
    }

    case 'camp:pause':
      await ControlBotService.pauseCampaign(user, arg);

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_PAUSE_CAMPAIGN',
        entity_type: 'campaigns',
        entity_id: arg,
      });

      return {
        view: await BotUIService.campaignDetailView(arg),
        alertText: 'Campaign paused',
      };

    case 'camp:resume':
      await ControlBotService.resumeCampaign(user, arg);

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_RESUME_CAMPAIGN',
        entity_type: 'campaigns',
        entity_id: arg,
      });

      return {
        view: await BotUIService.campaignDetailView(arg),
        alertText: 'Campaign resumed',
      };

    case 'camp:stop':
      await ControlBotService.stopCampaign(user, arg);

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_STOP_CAMPAIGN',
        entity_type: 'campaigns',
        entity_id: arg,
      });

      return {
        view: await BotUIService.campaignDetailView(arg),
        alertText: 'Campaign stopped',
      };

    case 'emg:stop': {
      const reason =
        decodeURIComponent(arg || '') || 'Triggered via control bot';

      const msg = await ControlBotService.emergencyStop(user, reason);

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_EMERGENCY_STOP',
        entity_type: 'control_bot',
      });

      return {
        view: await BotUIService.mainMenu(),
        alertText: '🚨 Emergency stop activated',
        plainMessage: msg,
      };
    }

    case 'emg:resume': {
      const msg = await ControlBotService.emergencyResume(user);

      await AuditLog.create({
        user_id: user.id,
        action: 'CONTROL_BOT_EMERGENCY_RESUME',
        entity_type: 'control_bot',
      });

      return {
        view: await BotUIService.mainMenu(),
        alertText: 'Emergency resume completed',
        plainMessage: msg,
      };
    }

    default:
      return {
        view: null,
        alertText: 'Unknown action.',
      };
  }
}

// ----------------------------------------------------
// Inline button / callback_query handler
// ----------------------------------------------------

function isMessageNotModifiedError(description) {
  if (!description) return false;
  const d = String(description).toLowerCase();
  return (
    d.includes('message is not modified') ||
    d.includes('message is not modified:') ||
    d.includes('exactly the same as a current')
  );
}

async function safeEditMessageText(bot, text, options) {
  try {
    return await bot.editMessageText(text, options);
  } catch (error) {
    const description =
      error?.response?.body?.description || error?.message || '';

    if (isMessageNotModifiedError(description)) {
      return null;
    }

    const fallbackOptions = { ...options };
    let fallbackPerformed = false;

    if (
      description.includes("can't parse entities") ||
      description.includes('parse mode')
    ) {
      delete fallbackOptions.parse_mode;
      fallbackPerformed = true;
    }

    if (
      description.includes('Wrong reply markup') ||
      description.includes('reply_markup')
    ) {
      delete fallbackOptions.reply_markup;
      fallbackPerformed = true;
    }

    if (fallbackPerformed) {
      logger.controlBot.warn(
        'Control bot editMessageText recovered with fallback',
        {
          chatId: options.chat_id,
          messageId: options.message_id,
          description,
          fallbackOptions: Object.keys(fallbackOptions),
        },
      );

      try {
        return await bot.editMessageText(text, fallbackOptions);
      } catch (fallbackError) {
        const fallbackDesc =
          fallbackError?.response?.body?.description ||
          fallbackError?.message ||
          '';
        if (isMessageNotModifiedError(fallbackDesc)) {
          return null;
        }
        throw fallbackError;
      }
    }

    throw error;
  }
}

async function handleCallbackQuery(bot, query) {
  const chatId = query.message.chat.id;

  const messageId = query.message.message_id;

  const data = query.data || '';

  const parts = data.split(':');

  const auth = await authorizeControlBotMessage({
    chat: query.message.chat,
    from: query.from,
    text: '',
  });

  if (!auth.authorized) {
    return bot.answerCallbackQuery(query.id, {
      text: 'Not authorized.',
      show_alert: true,
    });
  }

  const { user } = auth;

  try {
    // ------------------------------------------------
    // Navigation / read-only views
    // ------------------------------------------------

    if (data === 'noop') {
      return bot.answerCallbackQuery(query.id);
    }

    if (data === 'menu:main') {
      const view = await BotUIService.mainMenu();

      await bot.answerCallbackQuery(query.id);

      return safeEditMessageText(bot, view.text, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: 'Markdown',
        reply_markup: view.keyboard,
      });
    }

    if (data === 'menu:help') {
      await bot.answerCallbackQuery(query.id);

      return bot.sendMessage(chatId, HELP_TEXT, {
        parse_mode: 'Markdown',
      });
    }

    if (data === 'menu:analytics') {
      await bot.answerCallbackQuery(query.id);

      return bot.sendMessage(chatId, await ControlBotService.analytics(user));
    }

    if (data === 'menu:health') {
      await bot.answerCallbackQuery(query.id);

      return bot.sendMessage(chatId, await ControlBotService.health(user));
    }

    if (data === 'menu:emergency') {
      const kb = {
        inline_keyboard: [
          [
            {
              text: '🚨 Emergency Stop',
              callback_data: 'emg:stop',
            },
            {
              text: '✅ Resume',
              callback_data: 'emg:resume',
            },
          ],
          [
            {
              text: '⬅ Menu',
              callback_data: 'menu:main',
            },
          ],
        ],
      };

      await bot.answerCallbackQuery(query.id);

      return safeEditMessageText(
        bot,
        '🚨 *Emergency Controls*\n\n' +
          'Use with care — Emergency Stop ' +
          'halts all new job execution globally.',
        {
          chat_id: chatId,
          message_id: messageId,
          parse_mode: 'Markdown',
          reply_markup: kb,
        },
      );
    }

    // ------------------------------------------------
    // Quick actions
    // ------------------------------------------------

    if (data === 'action:add_account') {
      if (!ControlBotService.hasPermission(user, 'account_add')) {
        return bot.answerCallbackQuery(query.id, {
          text: 'No permission.',
          show_alert: true,
        });
      }

      await bot.answerCallbackQuery(query.id);

      return startAddAccountFlow(bot, chatId);
    }

    if (data === 'action:add_template') {
      if (!ControlBotService.hasPermission(user, 'template_create')) {
        return bot.answerCallbackQuery(query.id, {
          text: 'No permission.',
          show_alert: true,
        });
      }

      await bot.answerCallbackQuery(query.id);

      return startAddTemplateFlow(bot, chatId);
    }

    // ------------------------------------------------
    // Account list
    // ------------------------------------------------

    if (parts[0] === 'acc' && parts[1] === 'list') {
      const view = await BotUIService.accountsListView(
        parseInt(parts[2], 10) || 1,
        parts[3] || 'ALL',
      );

      await bot.answerCallbackQuery(query.id);

      return safeEditMessageText(bot, view.text, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: 'Markdown',
        reply_markup: view.keyboard,
      });
    }

    // ------------------------------------------------
    // Account detail
    //
    // IMPORTANT:
    // NO parse_mode Markdown here.
    // This fixes Telegram errors caused by dynamic
    // account statuses such as LOGGED_OUT.
    // ------------------------------------------------

    if (parts[0] === 'acc' && parts[1] === 'view') {
      const view = await BotUIService.accountDetailView(parts[2]);

      await bot.answerCallbackQuery(query.id);

      return safeEditMessageText(bot, view.text, {
        chat_id: chatId,
        message_id: messageId,
        reply_markup: view.keyboard,
      });
    }

    // ------------------------------------------------
    // Template list
    // ------------------------------------------------

    if (parts[0] === 'tmpl' && parts[1] === 'list') {
      const view = await BotUIService.templatesListView(
        parseInt(parts[2], 10) || 1,
      );

      await bot.answerCallbackQuery(query.id);

      return safeEditMessageText(bot, view.text, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: 'Markdown',
        reply_markup: view.keyboard,
      });
    }

    // ------------------------------------------------
    // Template detail
    // ------------------------------------------------

    if (parts[0] === 'tmpl' && parts[1] === 'view') {
      const view = await BotUIService.templateDetailView(parts[2]);

      await bot.answerCallbackQuery(query.id);

      return sendTemplatePreview(bot, chatId, view);
    }

    // ------------------------------------------------
    // Campaign list
    // ------------------------------------------------

    if (parts[0] === 'camp' && parts[1] === 'list') {
      const view = await BotUIService.campaignsListView(
        parseInt(parts[2], 10) || 1,
      );

      await bot.answerCallbackQuery(query.id);

      return safeEditMessageText(bot, view.text, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: 'Markdown',
        reply_markup: view.keyboard,
      });
    }

    // ------------------------------------------------
    // Campaign detail
    // ------------------------------------------------

    if (parts[0] === 'camp' && parts[1] === 'view') {
      const view = await BotUIService.campaignDetailView(parts[2]);

      await bot.answerCallbackQuery(query.id);

      return safeEditMessageText(bot, view.text, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: 'Markdown',
        reply_markup: view.keyboard,
      });
    }

    // ------------------------------------------------
    // Campaign jobs
    // ------------------------------------------------

    if (parts[0] === 'camp' && parts[1] === 'jobs') {
      const view = await BotUIService.campaignJobsSummaryView(parts[2]);

      await bot.answerCallbackQuery(query.id);

      return safeEditMessageText(bot, view.text, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: 'Markdown',
        reply_markup: view.keyboard,
      });
    }

    // ------------------------------------------------
    // Guided campaign creation
    //
    // template -> accounts -> campaign name
    // ------------------------------------------------

    if (data === 'newcamp:cancel') {
      chatState.clear(chatId);

      await bot.answerCallbackQuery(query.id, {
        text: 'Cancelled',
      });

      const view = await BotUIService.mainMenu();

      return safeEditMessageText(bot, view.text, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: 'Markdown',
        reply_markup: view.keyboard,
      });
    }

    if (parts[0] === 'newcamp' && parts[1] === 'tlist') {
      const view = await BotUIService.newCampaignTemplateSelectView(
        parseInt(parts[2], 10) || 1,
      );

      await bot.answerCallbackQuery(query.id);

      return safeEditMessageText(bot, view.text, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: 'Markdown',
        reply_markup: view.keyboard,
      });
    }

    if (parts[0] === 'newcamp' && parts[1] === 'template') {
      if (!ControlBotService.hasPermission(user, 'campaign_create')) {
        return bot.answerCallbackQuery(query.id, {
          text: 'No permission.',
          show_alert: true,
        });
      }

      chatState.set(chatId, {
        step: 'NEWCAMP_ACCOUNTS',
        template_id: parts[2],
        selected: [],
      });

      const view = await BotUIService.newCampaignAccountsSelectView([], 1);

      await bot.answerCallbackQuery(query.id);

      return safeEditMessageText(bot, view.text, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: 'Markdown',
        reply_markup: view.keyboard,
      });
    }

    if (parts[0] === 'newcamp' && parts[1] === 'alist') {
      const state = chatState.get(chatId) || {
        selected: [],
      };

      const view = await BotUIService.newCampaignAccountsSelectView(
        state.selected || [],
        parseInt(parts[2], 10) || 1,
      );

      await bot.answerCallbackQuery(query.id);

      return safeEditMessageText(bot, view.text, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: 'Markdown',
        reply_markup: view.keyboard,
      });
    }

    if (parts[0] === 'newcamp' && parts[1] === 'toggle_acc') {
      const state = chatState.get(chatId);

      if (!state || state.step !== 'NEWCAMP_ACCOUNTS') {
        return bot.answerCallbackQuery(query.id, {
          text: 'This selection expired — start again with /create_campaign.',
          show_alert: true,
        });
      }

      const id = parseInt(parts[2], 10);

      const selected = state.selected.includes(id)
        ? state.selected.filter((x) => x !== id)
        : [...state.selected, id];

      chatState.set(chatId, {
        ...state,
        selected,
      });

      const view = await BotUIService.newCampaignAccountsSelectView(
        selected,
        1,
      );

      await bot.answerCallbackQuery(query.id);

      return safeEditMessageText(bot, view.text, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: 'Markdown',
        reply_markup: view.keyboard,
      });
    }

    if (data === 'newcamp:accounts_done') {
      const state = chatState.get(chatId);

      if (!state || !state.selected || !state.selected.length) {
        return bot.answerCallbackQuery(query.id, {
          text: 'Select at least one account first.',
          show_alert: true,
        });
      }

      chatState.set(chatId, {
        ...state,
        step: 'NEWCAMP_NAME',
      });

      await bot.answerCallbackQuery(query.id);

      return bot.sendMessage(
        chatId,
        `✅ ${state.selected.length} account(s) selected.\n\n` +
          'Now send a name for this campaign ' +
          '(e.g. `Diwali Blast`).',
        {
          parse_mode: 'Markdown',
        },
      );
    }

    // ------------------------------------------------
    // Cancel confirmation
    // ------------------------------------------------

    if (parts[0] === 'cancel') {
      await bot.answerCallbackQuery(query.id, {
        text: 'Cancelled',
      });

      const backKey = parts.slice(1).join(':');

      return handleCallbackQuery(bot, {
        ...query,
        data: backKey,
      });
    }

    // ------------------------------------------------
    // Confirmation step
    // ------------------------------------------------

    if (parts[0] === 'confirm') {
      const [, ns, action, arg] = parts;

      const key = `${ns}:${action}`;

      const requiredPermission = CALLBACK_PERMISSION_FOR[key];

      if (
        requiredPermission &&
        !ControlBotService.hasPermission(user, requiredPermission)
      ) {
        return bot.answerCallbackQuery(query.id, {
          text: 'You do not have permission for this action.',
          show_alert: true,
        });
      }

      const { view, alertText, plainMessage } = await executeAction(
        user,
        ns,
        action,
        arg,
      );

      await bot.answerCallbackQuery(query.id, {
        text: alertText,
        show_alert: true,
      });

      if (plainMessage) {
        await bot.sendMessage(chatId, plainMessage);
      }

      if (view) {
        const options = {
          chat_id: chatId,
          message_id: messageId,
          reply_markup: view.keyboard,
        };

        // Account detail is plain text.
        // LOGGED_OUT contains "_" and must not be parsed as Markdown.
        if (ns !== 'acc') {
          options.parse_mode = 'Markdown';
        }

        return safeEditMessageText(bot, view.text, options);
      }

      return;
    }

    // ------------------------------------------------
    // Direct action buttons
    // ------------------------------------------------

    const key = `${parts[0]}:${parts[1]}`;

    const arg = parts[2];

    const requiredPermission = CALLBACK_PERMISSION_FOR[key];

    if (
      requiredPermission &&
      !ControlBotService.hasPermission(user, requiredPermission)
    ) {
      return bot.answerCallbackQuery(query.id, {
        text: 'You do not have permission for this action.',
        show_alert: true,
      });
    }

    // ------------------------------------------------
    // Destructive actions
    // ------------------------------------------------

    if (DESTRUCTIVE[key]) {
      const d = DESTRUCTIVE[key];

      const dlg = BotUIService.confirmDialog(
        d.prompt(arg),
        `confirm:${key}:${arg || ''}`,
        d.cancelTo(arg),
      );

      await bot.answerCallbackQuery(query.id);

      return safeEditMessageText(bot, dlg.text, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: 'Markdown',
        reply_markup: dlg.keyboard,
      });
    }

    // ------------------------------------------------
    // Non-destructive actions
    // ------------------------------------------------

    if (
      [
        'acc:pause',
        'acc:resume',
        'acc:discover',
        'camp:start',
        'camp:pause',
        'camp:resume',
        'emg:resume',
      ].includes(key)
    ) {
      const { view, alertText, plainMessage } = await executeAction(
        user,
        parts[0],
        parts[1],
        arg,
      );

      await bot.answerCallbackQuery(query.id, {
        text: alertText,
      });

      if (plainMessage) {
        await bot.sendMessage(chatId, plainMessage);
      }

      if (view) {
        const options = {
          chat_id: chatId,
          message_id: messageId,
          reply_markup: view.keyboard,
        };

        // For account detail views we intentionally
        // avoid Markdown because dynamic account
        // values may contain underscores.
        if (parts[0] !== 'acc') {
          options.parse_mode = 'Markdown';
        }

        return safeEditMessageText(bot, view.text, options);
      }

      return;
    }

    return bot.answerCallbackQuery(query.id, {
      text: 'Unknown action.',
    });
  } catch (error) {
    logger.controlBot.error(error.stack || error.message, {
      error: {
        message: error.message,
        stack: error.stack,
      },
    });

    bot
      .answerCallbackQuery(query.id, {
        text: 'Something went wrong.',
        show_alert: true,
      })
      .catch(() => {});
  }
}

module.exports = {
  handleMessage,
  handleCallbackQuery,
  registerBotCommands,
  HELP_TEXT,
};
