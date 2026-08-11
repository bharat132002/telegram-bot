# Setup & Credentials Guide

Complete, step-by-step instructions for local development and VPS production
deployment, plus exactly where every credential comes from.

---

## 1. Node.js

Download from https://nodejs.org (LTS, ≥ v18) or use a version manager (`nvm`).

Verify:
```bash
node -v
npm -v
```

## 2. PostgreSQL

**Install** (Ubuntu/Debian):
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo service postgresql start
```
macOS: `brew install postgresql@16 && brew services start postgresql@16`
Windows: use the official installer from https://www.postgresql.org/download/windows/

**Create database + user:**
```bash
sudo -u postgres psql
```
```sql
ALTER USER postgres PASSWORD 'your_password';
CREATE DATABASE telegram_automation;
\q
```

**Set in `.env`:**
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=telegram_automation
DB_USER=postgres
DB_PASSWORD=your_password
```

## 3. Telegram API Credentials (for the automated user accounts)

1. Go to https://my.telegram.org and log in with the phone number you want to use
   for API access (this can be any Telegram account — it does not have to be one of
   the automated accounts).
2. Click **API development tools**.
3. Fill in the short form (App title, Short name — any values are fine for a
   private tool; you don't need a public listing).
4. You'll receive:
   - **App api_id** — a number → `TELEGRAM_API_ID`
   - **App api_hash** — a hex string → `TELEGRAM_API_HASH`
5. Put both in `.env`. These are shared across all Telegram accounts this platform
   manages — you do **not** get a separate api_id/api_hash per automated account.

**Never** commit these values or log them. `TelegramClientService` reads them only
from `src/config/telegram.js` (which reads `.env`).

## 4. Telegram Control Bot Token

1. Open a chat with **@BotFather** on Telegram.
2. Send `/newbot`, follow the prompts (name, username ending in `bot`).
3. BotFather returns a token like `123456789:AAExxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`
   → set as `TELEGRAM_CONTROL_BOT_TOKEN`.
4. Create a **private** Telegram group (this is your control room).
5. Add your bot to that group and promote it to **admin** (needed so it can read
   every message; a plain group also works if you disable Privacy Mode via
   `/setprivacy` in BotFather, but admin is simpler and more reliable).
6. **Find the control group's chat ID:**
   - Send any message in the group.
   - Temporarily call `GET https://api.telegram.org/bot<token>/getUpdates` in a
     browser or `curl`, and read `message.chat.id` from the response (it will be a
     negative number for groups, e.g. `-1001234567890`).
7. Set `TELEGRAM_CONTROL_GROUP_ID` to that value.
8. Register yourself as a user: create a `users_permissions` row with your personal
   `telegram_user_id` (find it via **@userinfobot**) and role `OWNER`/`ADMIN`/etc. —
   `scripts/createOwner.js` does this for the very first user.

Only messages from `TELEGRAM_CONTROL_GROUP_ID` **and** a registered, active
`users_permissions.telegram_user_id` are executed — everyone else gets an
"unauthorized" reply.

## 5. JWT

```
JWT_SECRET=<a long random string>
JWT_EXPIRES_IN=7d
```

Generate a strong secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Use a different, longer secret in production than in development. Never commit it.

## 6. Session Encryption Key

```
SESSION_ENCRYPTION_KEY=<64 hex characters = 32 bytes>
```

Generate:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Why it's required:** every Telegram account's login session string (the
equivalent of being permanently logged in) is encrypted with AES-256-GCM before
it's stored in `telegram_accounts.session_ciphertext`. Without this key the
platform cannot decrypt sessions to reconnect accounts.

**Where it's stored:** only in `.env` (or your production secret manager). It is
never written to the database, never logged, never returned by any API.

**Why it must never be committed to Git:** anyone with this key **and** a copy of
your database could decrypt every connected Telegram account's session and take
control of those accounts. Treat it like a master password.

If you rotate this key, every existing `session_ciphertext` becomes undecryptable —
accounts would need to reconnect (re-login) to get sessions encrypted under the new key.

## 7. `.env` — every variable explained

```
NODE_ENV=development|production
PORT=5000                          # HTTP port the API listens on
APP_URL=http://localhost:5000      # used for self-referencing links only

DB_HOST=localhost
DB_PORT=5432
DB_NAME=telegram_automation
DB_USER=postgres
DB_PASSWORD=your_password
DB_SSL=false                       # true on most managed Postgres providers

JWT_SECRET=...                     # §5 above
JWT_EXPIRES_IN=7d

TELEGRAM_API_ID=...                # §3 above
TELEGRAM_API_HASH=...

TELEGRAM_CONTROL_BOT_TOKEN=...     # §4 above
TELEGRAM_CONTROL_GROUP_ID=...

SESSION_ENCRYPTION_KEY=...         # §6 above

SOCKET_ENABLED=true                # disable Socket.io entirely if not needed
SCHEDULER_ENABLED=true             # disable the scheduler loop
WORKER_ENABLED=true                # disable the job worker loop
WORKER_POLL_INTERVAL_MS=5000
SCHEDULER_POLL_INTERVAL_MS=15000
DEFAULT_RETRY_COUNT=3
LOG_RETENTION_DAYS=30              # informational; wire into your own log rotation cron

CORS_ORIGIN=http://localhost:4200  # your Angular dev server, or your dashboard domain in production
```

---

## VPS Production Deployment

### A. Create the VPS
Provision an Ubuntu 22.04/24.04 server from your provider of choice. You'll need:
the VPS **IP**, an **SSH username** (often `root` or `ubuntu`), and either an SSH
key or password, plus a **domain name** pointed at the VPS IP (an A record) if you
want HTTPS.

### B. SSH in and update packages
```bash
ssh youruser@YOUR_VPS_IP
sudo apt update && sudo apt upgrade -y
```

### C. Install Node.js
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v
```

### D. Install PostgreSQL
```bash
sudo apt install -y postgresql postgresql-contrib
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'a_strong_password';"
sudo -u postgres createdb telegram_automation
```

### E. Install Git
```bash
sudo apt install -y git
```

### F. Clone and install
```bash
git clone <your-repo-url>
cd telegram-automation
npm install --production
```

### G. Create the production `.env`
```bash
cp .env.example .env
nano .env
```
Set `NODE_ENV=production`, real DB credentials, real Telegram credentials, a
production `JWT_SECRET` and `SESSION_ENCRYPTION_KEY` (do **not** reuse development
values), and `CORS_ORIGIN` to your dashboard's real domain.

### H. Run migrations
```bash
npm run migrate
```

### I. Start with PM2
```bash
sudo npm install -g pm2
pm2 start src/server.js --name telegram-automation
pm2 save
pm2 startup     # follow the printed command to enable boot startup
```

Useful PM2 commands:
```bash
pm2 status
pm2 logs telegram-automation
pm2 restart telegram-automation
pm2 stop telegram-automation
```

### J. Configure Nginx (reverse proxy + WebSocket/Socket.io support)
```bash
sudo apt install -y nginx
sudo nano /etc/nginx/sites-available/telegram-automation
```
```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";   # required for Socket.io
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/telegram-automation /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### K. HTTPS
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourdomain.com
```

### L. Firewall
```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

### M. Verify everything
```bash
curl https://api.yourdomain.com/api/v1/admin/system/status   # (after login, with a JWT)
pm2 logs telegram-automation --lines 50
```
Confirm in the logs: `Database connection established`, `Scheduler started`,
`Worker started`, `Control bot started (long polling)`, `Server listening on port 5000`.
Then confirm Socket.io connects from your dashboard, and that a real Telegram
account can complete `connect` → OTP → `ACTIVE`.

---

## 8. Troubleshooting

| Problem | Likely cause / fix |
|---|---|
| DB connection failed | Wrong `DB_*` values, or PostgreSQL not running (`sudo service postgresql status`) |
| Migration failed | Database doesn't exist yet, or user lacks privileges — create it first |
| Port already in use | Another process is on `PORT` — change `PORT` or stop the other process |
| JWT invalid | `JWT_SECRET` changed after the token was issued, or token expired — log in again |
| Telegram API credentials invalid | Re-verify `TELEGRAM_API_ID`/`TELEGRAM_API_HASH` at https://my.telegram.org |
| Telegram session invalid | Session was revoked/expired — logout then reconnect the account |
| OTP / login failure | Wrong code, expired `phone_code_hash` (start login again), or 2FA password required and not supplied |
| Telegram account disconnected | Check `last_error_code` on the account; reconnect via `/telegram-accounts/:id/connect` |
| Group inaccessible | Bot/account was removed from the group, or lacks permission — status will show `INACCESSIBLE` |
| Permission denied (403) | Your `users_permissions` role/permissions_json doesn't include that action |
| Rate-limit / FloodWait | Expected platform behavior — job auto-retries after the required wait; do not attempt to bypass |
| Scheduler not running | `SCHEDULER_ENABLED=false` in `.env`, or check `logs/scheduler.log` |
| Jobs stuck in PROCESSING | Only happens after a crash; restart the server — `RecoveryService` reconciles automatically |
| Jobs stuck in RETRY_WAIT | Check `next_retry_at` — the worker only picks it up once that time has passed |
| Socket.io not connecting | Check `CORS_ORIGIN`, and that Nginx passes `Upgrade`/`Connection` headers (§J) |
| Control Bot not responding | `TELEGRAM_CONTROL_BOT_TOKEN` missing/wrong, or long-polling blocked by firewall/proxy |
| Control group unauthorized | `TELEGRAM_CONTROL_GROUP_ID` doesn't match the group's real chat ID, or your `telegram_user_id` isn't registered/active |
| PM2 process stopped | `pm2 status`, `pm2 logs telegram-automation`, `pm2 restart telegram-automation` |
| Nginx 502 | Backend process isn't running — check `pm2 status` and `pm2 logs` |
| WebSocket not working through Nginx | Missing `Upgrade`/`Connection "upgrade"` headers in the Nginx config |
| PostgreSQL unavailable | `sudo service postgresql status` / `restart` |
| VPS disk full | Check `logs/` growth and rotate/prune old log files; check Postgres data directory size |

## 9. Backup Strategy

- **PostgreSQL:** `pg_dump telegram_automation > backup_$(date +%F).sql` on a cron
  schedule; store off-server.
- **Restore:** `psql telegram_automation < backup_file.sql`
- **`.env` / `SESSION_ENCRYPTION_KEY`:** back up separately, encrypted, outside Git —
  losing this key makes existing sessions undecryptable.
- **Logs:** rotate based on `LOG_RETENTION_DAYS`; ship to external storage if you
  need long-term retention.
- **Migrations:** always run `npm run migrate` as part of your deploy process — never
  hand-edit the schema in production.
