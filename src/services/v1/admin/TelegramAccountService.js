const { Op } = require("sequelize");
const {
  TelegramAccount,
  TelegramGroup,
  AuditLog,
} = require("../../../models/v1");

const {
  getPagination,
  buildPaginationMeta,
} = require("../../../utils/pagination");

const enums = require("../../../constants/enums");
const TelegramClientService = require("../otherServices/TelegramClientService");
const NotificationService = require("../otherServices/NotificationService");
const logger = require("../../../config/logger");

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function normalizePhoneNumber(phoneNumber) {
  return String(phoneNumber || "").trim();
}

function getDetailedError(error) {
  return {
    name: error?.name,
    message: error?.message,
    stack: error?.stack,
    errors: error?.errors?.map((item) => ({
      message: item.message,
      path: item.path,
      value: item.value,
      type: item.type,
    })),
    parent: error?.parent
      ? {
          message: error.parent.message,
          code: error.parent.code,
          detail: error.parent.detail,
          constraint: error.parent.constraint,
        }
      : undefined,
  };
}

async function createAuditLog(data) {
  try {
    await AuditLog.create(data);
  } catch (error) {
    // Audit logging must never hide the real Telegram/account error.
    logger.controlBot.error("Telegram account audit log failed", {
      error: getDetailedError(error),
      audit: data,
    });
  }
}

// --------------------------------------------------
// Accounts
// --------------------------------------------------

async function listAccounts(query = {}) {
  const { page, limit, offset } = getPagination(query);

  const where = {
    is_deleted: false,
  };

  if (query.status) {
    where.account_status = query.status;
  }

  if (query.search) {
    where[Op.or] = [
      {
        phone_number: {
          [Op.iLike]: `%${query.search}%`,
        },
      },
      {
        username: {
          [Op.iLike]: `%${query.search}%`,
        },
      },
      {
        first_name: {
          [Op.iLike]: `%${query.search}%`,
        },
      },
    ];
  }

  const {
    rows,
    count,
  } = await TelegramAccount.findAndCountAll({
    where,
    limit,
    offset,
    order: [["created_at", "DESC"]],
  });

  return {
    accounts: rows,
    pagination: buildPaginationMeta(
      count,
      page,
      limit
    ),
  };
}

async function getAccountById(account_id) {
  return TelegramAccount.findOne({
    where: {
      id: account_id,
      is_deleted: false,
    },
  });
}

// --------------------------------------------------
// Create / Start Telegram Account
// --------------------------------------------------

async function createAccount(payload, actorId) {
  const phoneNumber = normalizePhoneNumber(
    payload?.phone_number
  );

  if (!phoneNumber) {
    const error = new Error(
      "Phone number is required."
    );

    error.statusCode = 400;
    error.safeMessage =
      "Phone number is required.";

    throw error;
  }

  // Phone number is UNIQUE in telegram_accounts.
  // Reuse an existing non-deleted account instead
  // of blindly creating a duplicate row.
  const existingAccount =
    await TelegramAccount.findOne({
      where: {
        phone_number: phoneNumber,
        is_deleted: false,
      },
    });

  if (existingAccount) {
    // Already connected/active account.
    if (
      existingAccount.account_status ===
      enums.ACCOUNT_STATUS.ACTIVE
    ) {
      const error = new Error(
        "Telegram account already exists and is active."
      );

      error.statusCode = 409;
      error.safeMessage =
        "This Telegram account is already connected.";

      throw error;
    }

    // Reuse an existing incomplete login account.
    if (
      existingAccount.account_status ===
        enums.ACCOUNT_STATUS.PENDING ||
      existingAccount.connection_status ===
        enums.CONNECTION_STATUS.CONNECTING ||
      existingAccount.account_status ===
        enums.ACCOUNT_STATUS.LOGGED_OUT
    ) {
      existingAccount.account_status =
        enums.ACCOUNT_STATUS.PENDING;

      existingAccount.connection_status =
        enums.CONNECTION_STATUS.DISCONNECTED;

      existingAccount.session_status =
        enums.SESSION_STATUS.VALID;

      await existingAccount.save();

      await createAuditLog({
        user_id: actorId,
        action: "ACCOUNT_ADD_REUSE",
        entity_type: "telegram_accounts",
        entity_id: existingAccount.id,
      });

      return existingAccount;
    }

    const error = new Error(
      "Telegram account already exists."
    );

    error.statusCode = 409;
    error.safeMessage =
      "This phone number is already registered.";

    throw error;
  }

  try {
    const account =
      await TelegramAccount.create({
        phone_number: phoneNumber,

        account_status:
          enums.ACCOUNT_STATUS.PENDING,

        connection_status:
          enums.CONNECTION_STATUS.DISCONNECTED,
      });

    await createAuditLog({
      user_id: actorId,
      action: "ACCOUNT_ADD",
      entity_type: "telegram_accounts",
      entity_id: account.id,
    });

    return account;
  } catch (error) {
    logger.controlBot.error(
      "TelegramAccount.create failed",
      {
        error: getDetailedError(error),
        phoneNumber,
        actorId,
      }
    );

    // PostgreSQL unique violation.
    if (
      error?.parent?.code === "23505" ||
      error?.name ===
        "SequelizeUniqueConstraintError"
    ) {
      const existing =
        await TelegramAccount.findOne({
          where: {
            phone_number: phoneNumber,
          },
          paranoid: false,
        });

      if (existing && !existing.is_deleted) {
        if (
          existing.account_status ===
          enums.ACCOUNT_STATUS.ACTIVE
        ) {
          const duplicateError =
            new Error(
              "Telegram account already exists and is active."
            );

          duplicateError.statusCode = 409;
          duplicateError.safeMessage =
            "This Telegram account is already connected.";

          throw duplicateError;
        }

        return existing;
      }
    }

    const safeError = new Error(
      error?.safeMessage ||
        error?.message ||
        "Could not create Telegram account."
    );

    safeError.statusCode =
      error?.statusCode || 500;

    safeError.originalError = error;

    throw safeError;
  }
}

// --------------------------------------------------
// Connect Telegram Account
// --------------------------------------------------

// Two-phase login:
//
// Phase 1:
// connectAccount(accountId, {})
// -> sends Telegram OTP
// -> stores pending GramJS client
// -> returns phoneCodeHash
//
// Phase 2:
// connectAccount(accountId, { otp, phone_code_hash, password })
// -> verifies OTP / 2FA
// -> stores encrypted session
// -> marks account ACTIVE
//
async function connectAccount(
  account_id,
  {
    otp,
    phone_code_hash,
    password,
  } = {},
  pendingClients,
  actorId
) {
  const account =
    await getAccountById(account_id);

  if (!account) {
    const error = new Error(
      "Telegram account not found."
    );

    error.statusCode = 404;
    error.safeMessage =
      "Account not found.";

    throw error;
  }

  // ------------------------------------------------
  // PHASE 1 — Send OTP
  // ------------------------------------------------

  if (!otp) {
    if (!pendingClients) {
      const error = new Error(
        "Pending login registry is unavailable."
      );

      error.statusCode = 500;
      error.safeMessage =
        "Unable to start login right now.";

      throw error;
    }

    try {
      const {
        client,
        phoneCodeHash,
      } =
        await TelegramClientService.startPhoneLogin(
          account.phone_number
        );

      pendingClients.set(
        account_id,
        client
      );

      account.connection_status =
        enums.CONNECTION_STATUS.CONNECTING;

      account.account_status =
        enums.ACCOUNT_STATUS.PENDING;

      await account.save();

      return {
        stage: "OTP_SENT",
        phone_code_hash: phoneCodeHash,
      };
    } catch (error) {
      logger.controlBot.error(
        "Telegram startPhoneLogin failed",
        {
          error: getDetailedError(error),
          accountId: account_id,
          phoneNumber: account.phone_number,
        }
      );

      // Do not leave the account stuck in CONNECTING
      // if Telegram rejected the login start.
      try {
        account.connection_status =
          enums.CONNECTION_STATUS.DISCONNECTED;

        await account.save();
      } catch (saveError) {
        logger.controlBot.error(
          "Failed to reset account connection status after login-start failure",
          {
            error: getDetailedError(
              saveError
            ),
            accountId: account_id,
          }
        );
      }

      const safeError = new Error(
        error?.safeMessage ||
          error?.message ||
          "Could not start Telegram login."
      );

      safeError.statusCode =
        error?.statusCode || 500;

      safeError.originalError = error;

      throw safeError;
    }
  }

  // ------------------------------------------------
  // PHASE 2 — Verify OTP / 2FA
  // ------------------------------------------------

  if (!pendingClients) {
    const error = new Error(
      "Pending login registry is unavailable."
    );

    error.statusCode = 500;
    error.safeMessage =
      "Unable to continue login right now.";

    throw error;
  }

  const client =
    pendingClients.get(account_id);

  if (!client) {
    const error = new Error(
      "No pending Telegram login session found."
    );

    error.statusCode = 400;
    error.safeMessage =
      "Start login again — no pending session found.";

    throw error;
  }

  try {
    const {
      sessionString,
      me,
    } =
      await TelegramClientService.completePhoneLogin(
        client,
        account.phone_number,
        phone_code_hash,
        otp,
        password
      );

    const sealed =
      TelegramClientService.sealForStorage(
        sessionString
      );

    account.telegram_user_id =
      me.id.toString();

    account.first_name =
      me.firstName || null;

    account.last_name =
      me.lastName || null;

    account.username =
      me.username || null;

    account.session_ciphertext =
      sealed.session_ciphertext;

    account.encryption_key_ref =
      sealed.encryption_key_ref;

    account.session_status =
      enums.SESSION_STATUS.VALID;

    account.connection_status =
      enums.CONNECTION_STATUS.CONNECTED;

    account.account_status =
      enums.ACCOUNT_STATUS.ACTIVE;

    account.last_connected_at =
      new Date();

    await account.save();

    pendingClients.delete(account_id);

    await createAuditLog({
      user_id: actorId,
      action: "ACCOUNT_CONNECT",
      entity_type: "telegram_accounts",
      entity_id: account.id,
    });

    try {
      await NotificationService.record({
        account_id: account.id,
        event_type:
          "ACCOUNT_CONNECTED",
        severity:
          enums.LOG_SEVERITY.INFO,
        message:
          "Account connected successfully",
      });
    } catch (notificationError) {
      logger.controlBot.error(
        "Account connected but notification failed",
        {
          error: getDetailedError(
            notificationError
          ),
          accountId: account.id,
        }
      );
    }

    return {
      stage: "CONNECTED",
      account,
    };
  } catch (error) {
    logger.controlBot.error(
      "Telegram completePhoneLogin failed",
      {
        error: getDetailedError(error),
        accountId: account_id,
        phoneNumber: account.phone_number,
      }
    );

    // Keep the pending client if this is a 2FA-required
    // or OTP retry situation.
    //
    // The controller can then ask for the 2FA password.
    if (
      String(error?.message || "").includes(
        "SESSION_PASSWORD_NEEDED"
      )
    ) {
      throw error;
    }

    // For a real failed login, remove the
    // temporary pending client.
    pendingClients.delete(account_id);

    try {
      account.connection_status =
        enums.CONNECTION_STATUS.DISCONNECTED;

      await account.save();
    } catch (saveError) {
      logger.controlBot.error(
        "Failed to reset account after OTP failure",
        {
          error: getDetailedError(
            saveError
          ),
          accountId: account_id,
        }
      );
    }

    const safeError = new Error(
      error?.safeMessage ||
        error?.message ||
        "Telegram verification failed."
    );

    safeError.statusCode =
      error?.statusCode || 400;

    safeError.originalError = error;

    throw safeError;
  }
}

// --------------------------------------------------
// Logout
// --------------------------------------------------

async function logoutAccount(
  account_id,
  actorId
) {
  const account =
    await getAccountById(account_id);

  if (!account) {
    return null;
  }

  try {
    await TelegramClientService.disconnectClient(
      account_id
    );
  } catch (error) {
    logger.controlBot.warn(
      "Telegram client disconnect failed during logout",
      {
        error: getDetailedError(error),
        accountId: account_id,
      }
    );
  }

  account.account_status =
    enums.ACCOUNT_STATUS.LOGGED_OUT;

  account.connection_status =
    enums.CONNECTION_STATUS.DISCONNECTED;

  account.session_status =
    enums.SESSION_STATUS.REVOKED;

  account.session_ciphertext = null;

  await account.save();

  await createAuditLog({
    user_id: actorId,
    action: "ACCOUNT_LOGOUT",
    entity_type: "telegram_accounts",
    entity_id: account.id,
  });

  return account;
}

// --------------------------------------------------
// Pause
// --------------------------------------------------

async function pauseAccount(
  account_id,
  actorId
) {
  const account =
    await getAccountById(account_id);

  if (!account) {
    return null;
  }

  account.account_status =
    enums.ACCOUNT_STATUS.PAUSED;

  await account.save();

  await createAuditLog({
    user_id: actorId,
    action: "ACCOUNT_PAUSE",
    entity_type: "telegram_accounts",
    entity_id: account.id,
  });

  return account;
}

// --------------------------------------------------
// Resume
// --------------------------------------------------

async function resumeAccount(
  account_id,
  actorId
) {
  const account =
    await getAccountById(account_id);

  if (!account) {
    return null;
  }

  account.account_status =
    enums.ACCOUNT_STATUS.ACTIVE;

  await account.save();

  await createAuditLog({
    user_id: actorId,
    action: "ACCOUNT_RESUME",
    entity_type: "telegram_accounts",
    entity_id: account.id,
  });

  return account;
}

// --------------------------------------------------
// Delete
// --------------------------------------------------

async function deleteAccount(
  account_id,
  actorId
) {
  const account =
    await getAccountById(account_id);

  if (!account) {
    return null;
  }

  try {
    await TelegramClientService.disconnectClient(
      account_id
    );
  } catch (error) {
    logger.controlBot.warn(
      "Telegram client disconnect failed during account delete",
      {
        error: getDetailedError(error),
        accountId: account_id,
      }
    );
  }

  account.is_deleted = true;

  account.session_ciphertext = null;

  account.account_status =
    enums.ACCOUNT_STATUS.LOGGED_OUT;

  account.connection_status =
    enums.CONNECTION_STATUS.DISCONNECTED;

  account.session_status =
    enums.SESSION_STATUS.REVOKED;

  await account.save();

  await createAuditLog({
    user_id: actorId,
    action: "ACCOUNT_DELETE",
    entity_type: "telegram_accounts",
    entity_id: account.id,
  });

  return account;
}

// --------------------------------------------------
// Discover Groups
// --------------------------------------------------

async function discoverGroups(
  account_id
) {
  const account =
    await getAccountById(account_id);

  if (!account) {
    const error = new Error(
      "Telegram account not found."
    );

    error.statusCode = 404;
    error.safeMessage =
      "Account not found.";

    throw error;
  }

  const client =
    await TelegramClientService.getOrRestoreClient(
      account
    );

  const discovered =
    await TelegramClientService.fetchJoinedGroups(
      client
    );

  const groupEntries = [];

  for (const g of discovered) {
    const [
      groupRow,
    ] =
      await TelegramGroup.findOrCreate({
        where: {
          telegram_chat_id:
            g.telegram_chat_id,
        },
        defaults: {
          title: g.title,
          username: g.username,
          group_type: g.group_type,
          member_count:
            g.member_count,
          status:
            enums.GROUP_STATUS.ACTIVE,
          last_discovered_at:
            new Date(),
        },
      });

    groupRow.title =
      g.title || groupRow.title;

    groupRow.last_discovered_at =
      new Date();

    await groupRow.save();

    groupEntries.push({
      group_id: groupRow.id,
      status: "ACTIVE",
      last_checked_at:
        new Date().toISOString(),
      last_success_at: null,
      last_error_code: null,
    });
  }

  account.groups_json = {
    groups: groupEntries,
  };

  account.group_count =
    groupEntries.length;

  await account.save();

  return {
    discovered_count:
      groupEntries.length,
    groups: groupEntries,
  };
}

// --------------------------------------------------
// Exports
// --------------------------------------------------

module.exports = {
  listAccounts,
  getAccountById,
  createAccount,
  connectAccount,
  logoutAccount,
  pauseAccount,
  resumeAccount,
  deleteAccount,
  discoverGroups,
};

