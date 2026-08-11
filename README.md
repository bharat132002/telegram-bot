# Telegram Automation Control Platform

A production-style backend for managing multiple **authorized** Telegram user accounts,
discovering their joined groups, and running scheduled, monitored, rate-limit-aware
messaging campaigns — from an Angular-ready REST API, a live Socket.io feed, and a
private Telegram control bot.

> **Platform safety.** This project is built for authorized Telegram accounts and
> authorized target groups only. It detects FloodWait/rate-limit/permission errors,
> stores the safe error code, updates account/job state, and retries only according to
> a safe policy — it never attempts to bypass Telegram restrictions.

---

## 1. Features

- 10 authorized Telegram user accounts × 100+ groups each, managed centrally
- Phone + OTP login (GramJS) with encrypted (AES-256-GCM) session storage
- Group discovery per account, deduplicated into a single group master table
- Message templates with automatic versioning
- Campaigns: select accounts/groups (or "all joined"), dry-run validation, start/pause/resume/stop
- Schedules: INTERVAL / DAILY / WEEKLY / ONCE, timezone-aware
- Job queue + worker with `SKIP LOCKED` claiming, retry/backoff, FloodWait-aware waits
- Execution logs + alerts, daily analytics, audit trail
- Emergency stop at GLOBAL / CAMPAIGN / ACCOUNT scope
- Live Socket.io events for the dashboard
- Private Telegram control bot (same backend services, no duplicated logic)
- Crash recovery: stale `PROCESSING` jobs are safely reconciled on startup
- Graceful shutdown (SIGTERM/SIGINT)

## 2. Architecture

```
Routes → Middleware/Validation → Controller → Service → Model → PostgreSQL

Scheduler → Job Queue → Worker → Telegram Client (GramJS) → Execution Log
Service → Socket.io → Dashboard
Telegram Control Bot → Controller/Service → same backend services → PostgreSQL
```

Stack: Node.js, Express, PostgreSQL, Sequelize, CommonJS (`require`/`module.exports`),
express-validator, JWT, bcryptjs, Socket.io, GramJS (`telegram`) for user accounts,
`node-telegram-bot-api` for the control bot.

## 3. Requirements

- Node.js ≥ 18 (`node -v`)
- npm ≥ 9 (`npm -v`)
- PostgreSQL ≥ 14

## 4. Installation

```bash
git clone <your-repo-url>
cd telegram-automation
npm install
cp .env.example .env
# edit .env — see docs/SETUP_AND_CREDENTIALS.md for every value
```

## 5. Environment Variables

See `.env.example` for the full list and `docs/SETUP_AND_CREDENTIALS.md` for where to
obtain each credential (PostgreSQL, Telegram API ID/Hash, Control Bot token, JWT
secret, session encryption key).

## 6. Database Setup

```bash
# create the database (adjust to your Postgres install)
createdb telegram_automation

# run all 13 migrations
npm run migrate
```

This creates exactly the 13 tables: `users_permissions`, `telegram_accounts`,
`telegram_groups`, `message_templates`, `campaigns`, `schedules`, `jobs`,
`execution_logs`, `analytics_daily`, `emergency_controls`, `audit_logs`,
`system_settings`, `system_health`.

To undo: `npm run migrate:undo` (last migration) or `npm run migrate:undo:all` (all).

## 7. First Owner / First Login

```bash
node scripts/createOwner.js
```

Follow the prompts (Telegram numeric user ID, display name, dashboard password).
Then log in:

```bash
curl -X POST http://localhost:5000/api/v1/admin/login \
  -H "Content-Type: application/json" \
  -d '{"telegram_user_id": 111222333, "password": "your-password"}'
```

Copy the returned `data.token` into the `Authorization: Bearer <token>` header (or the
`{{jwt_token}}` Postman variable) for every other request.

## 8. Starting the Backend

```bash
npm run dev     # development, auto-reload via nodemon
npm start       # production
```

- Local API base URL: `http://localhost:5000/api/v1`
- Socket.io: same host/port as the API (`http://localhost:5000`)
- Health check: `GET http://localhost:5000/api/v1/admin/system/health` (requires JWT)
- Unauthenticated root: `GET http://localhost:5000/` confirms the server is up

## 9. Telegram Setup Summary

1. Get `TELEGRAM_API_ID` / `TELEGRAM_API_HASH` from https://my.telegram.org (see docs/SETUP_AND_CREDENTIALS.md).
2. Add a Telegram account: `POST /telegram-accounts` with `phone_number`.
3. Start login: `POST /telegram-accounts/:id/connect` (no `phone_code`) → sends OTP, returns `phone_code_hash`.
4. Complete login: `POST /telegram-accounts/:id/connect` again with `phone_code`, `phone_code_hash`, and `password` if 2FA is enabled.
5. Discover groups: `POST /telegram-accounts/:id/discover-groups`.

## 10. Control Bot Setup Summary

1. Create a bot with **@BotFather**, obtain `TELEGRAM_CONTROL_BOT_TOKEN`.
2. Create a **private** Telegram group, add the bot as admin, obtain its chat ID
   (see docs/SETUP_AND_CREDENTIALS.md), set `TELEGRAM_CONTROL_GROUP_ID`.
3. Restart the server — the bot logs `Control bot started (long polling)` and
   `Registered 21 native bot commands`.
4. In the control group, type `/` to see the native Telegram command menu, or send
   `/start` for a button-driven main menu (Accounts / Campaigns / Analytics / Health /
   Emergency). Only registered `users_permissions` rows with a matching
   `telegram_user_id` and `is_active = true` are authorized.

**Bot UX:** `/accounts`, `/templates` and `/campaigns` show tap-to-select inline-keyboard
lists (paginated, filterable, searchable) instead of requiring you to type IDs.
`/add_account` walks you through phone number → OTP → (2FA password if enabled) as a
guided conversation. `/add_template` lets you attach an optional image URL to a
template — if that image link ever breaks or Telegram rejects it, the message still
sends as text-only, automatically, with no error and no gap. `/create_campaign` is a
fully guided flow: pick a template, tick multiple accounts with checkboxes, name it,
done — dry-run runs automatically. Destructive actions (logout, stop campaign,
emergency stop) always show a confirmation dialog first. The bot also pushes live
failure/FloodWait alerts and a daily summary straight into the control group. See
`TELEGRAM_BOT_COMPLETE_GUIDE.md` in the project root for the full command-by-command
walkthrough. Every button and typed command still goes through the same permission
checks, audit logging, and admin services as the REST API and the dashboard.

## 11. Project Folder Structure

```
telegram-automation/
├── src/
│   ├── config/            # db, app config, table names, logger, telegram config
│   ├── constants/         # enums, permissions, telegram error codes, messages
│   ├── controllers/v1/    # admin/*, controlBot/*
│   ├── services/v1/       # admin/*, controlBot/*, otherServices/* (scheduler, worker, socket, health, recovery...)
│   ├── middleware/v1/     # JWT guard, permission guard, express-validator chains
│   ├── models/v1/         # 13 Sequelize models + index.js (associations)
│   ├── migrations/        # 13 Sequelize migrations
│   ├── routes/            # adminRoutes.js, controlBotRoutes.js
│   ├── helpers/           # sendResponse, session sealing, campaign dry-run logic
│   ├── utils/             # encryption, JWT, pagination, telegram error normalizer
│   ├── workers/           # JobWorker.js, SchedulerWorker.js (thin wrappers)
│   └── server.js
├── docs/                  # SETUP_AND_CREDENTIALS.md, API_DOCUMENTATION.md
├── postman/               # Telegram-Automation.postman_collection.json
├── scripts/createOwner.js
├── logs/                  # application/scheduler/worker/database/socket/control-bot logs
├── .env.example
└── package.json
```

## 12. Common Commands

| Command | Purpose |
|---|---|
| `npm install` | install dependencies |
| `npm run dev` | start with nodemon (auto-reload) |
| `npm start` | start in production mode |
| `npm run migrate` | run all pending migrations |
| `npm run migrate:undo` | undo the last migration |
| `npm run migrate:undo:all` | undo all migrations |
| `node scripts/createOwner.js` | create the first OWNER user |
| `pm2 start src/server.js --name telegram-automation` | run under PM2 (production) |

## 13. Troubleshooting

See the full table in `docs/SETUP_AND_CREDENTIALS.md` §8. Quick pointers:

- **DB connection failed** → check `DB_HOST/PORT/NAME/USER/PASSWORD` in `.env`, confirm PostgreSQL is running.
- **Migration failed** → confirm the database exists and the user has CREATE privileges.
- **JWT invalid** → confirm `JWT_SECRET` matches between the token that issued it and the running server (don't rotate it while tokens are in use).
- **Telegram API credentials invalid** → re-check `TELEGRAM_API_ID`/`TELEGRAM_API_HASH` at https://my.telegram.org.
- **Control Bot not responding** → confirm `TELEGRAM_CONTROL_BOT_TOKEN` is set, the bot was added to the control group, and `TELEGRAM_CONTROL_GROUP_ID` matches that group's chat ID exactly.
- **Jobs stuck in PROCESSING** → only happens if the process crashed mid-job; on next restart `RecoveryService` reconciles them automatically.

## 14. Production / VPS Deployment

Full step-by-step (SSH, Node.js, PostgreSQL, PM2, Nginx, HTTPS, firewall,
verification) is in `docs/SETUP_AND_CREDENTIALS.md` §7.

## 15. Security Checklist (implemented)

- `session_ciphertext` is AES-256-GCM encrypted and excluded from the default model scope (never returned by any API)
- OTP is never persisted, only used in-memory during the two-step connect flow
- JWT secret, API hash, bot token all come from environment variables, never hardcoded
- Sequelize parameterized queries throughout (no raw string interpolation)
- express-validator on all mutating endpoints
- Permission-based authorization (`requirePermission`) on every protected route
- Control bot verifies chat ID + Telegram user ID + `is_active` + permission before executing any command
- Audit log entry on every state-changing action
- Generic error messages in production responses (no stack traces, no SQL, no secrets)
- Helmet + CORS + rate limiting on the login endpoint

## 16. Known Limitations (read before "100% working" claims)

- GramJS (`telegram` npm package) is archived upstream; it still functions for
  standard MTProto client operations but consider migrating to its maintained fork
  (`teleproto`) for long-term production use.
- Verified in this environment: migrations run cleanly, the server boots, JWT
  auth/permissions work, campaigns/dry-run/jobs/worker/scheduler/emergency-stop were
  exercised end-to-end against a local PostgreSQL instance. **Not** verified here:
  a real Telegram OTP login and a live VPS deployment — both require your real
  Telegram API credentials / phone number and a real server, which this environment
  does not have.
