# 📖 Telegram Bot — पूरी Guide (Setup से लेकर हर Command तक)

यह एक ही file है जिसमें सब कुछ है — बस इसे ऊपर से नीचे पढ़ते जाओ।

---

## भाग 1 — Setup (सिर्फ एक बार करना है)

### क्या-क्या चाहिए
1. Node.js install (v18+)
2. PostgreSQL install और एक database बना हुआ
3. Telegram API ID + API Hash (my.telegram.org से)
4. Bot Token (@BotFather से)
5. एक private Telegram group जिसमें bot admin हो
6. उस group की Chat ID
7. अपना Telegram User ID (@userinfobot से)

*(अगर ये पहले नहीं किया है तो ऊपर की conversation में पूरा step-by-step तरीका दिया गया है — वहीं से कर लो।)*

### `.env` file में क्या भरना है

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=telegram_automation
DB_USER=postgres
DB_PASSWORD=<अपना postgres password>

JWT_SECRET=<generate किया हुआ लंबा random string>
SESSION_ENCRYPTION_KEY=<64 hex characters wala key>

TELEGRAM_API_ID=<my.telegram.org wala number>
TELEGRAM_API_HASH=<my.telegram.org wala hash>

TELEGRAM_CONTROL_BOT_TOKEN=<BotFather wala token>
TELEGRAM_CONTROL_GROUP_ID=<apne private group ki chat id>

DAILY_SUMMARY_ENABLED=true
DAILY_SUMMARY_HOUR=9
```

### Chalane का तरीका

```bash
npm install          # (सिर्फ पहली बार)
npm run migrate      # (सिर्फ पहली बार — database tables बनाएगा)
node scripts/createOwner.js    # (सिर्फ पहली बार — आपको OWNER बनाएगा)
npm run dev           # बस यही रोज़ चलाना है
```

Terminal में यह दिखना चाहिए:
```
Database connection established
Scheduler started
Worker started
Registered 24 native bot commands
Control bot started (long polling)
Server listening on port 5000
```

अगर यह सब दिख गया तो **bot अब आपके real Telegram group में जिंदा है** — अब सीधे Telegram खोलो।

---

## भाग 2 — Telegram में bot कैसे खोलें

1. जिस private group में bot को add किया था, वो group खोलो
2. Message box में `/` (सिर्फ slash) type करो
3. एक list ऊपर आएगी — सारे commands descriptions के साथ
4. जो चाहिए उस पर click करो — वो अपने आप type हो जाएगा
5. या फिर सीधे `/start` भेजो — एक button-वाला मेनू खुल जाएगा

Bot सिर्फ उन लोगों की बात सुनेगा जो `users_permissions` table में registered हैं (owner बनाते वक्त आप already register हो चुके हैं)। कोई और group में bot को command भेजे तो bot उसे "not authorized" बोल देगा — यह security के लिए है, कोई bug नहीं।

---

## भाग 3 — हर Command क्या करता है (पूरी list)

### 🟢 General Commands

| Command | क्या type करें | क्या होगा |
|---|---|---|
| `/start` | बस `/start` | एक सुंदर मेनू खुलेगा — 📱 Accounts, 📢 Campaigns, 📊 Analytics, 💻 Health, 🚨 Emergency के buttons। साथ में नीचे एक permanent quick-menu keyboard भी set हो जाएगा जो हर message के नीचे रहेगा। |
| `/help` | बस `/help` | सारे commands की एक साफ list टेक्स्ट में दिखेगी |
| `/status` | बस `/status` | कितने accounts active हैं, कितने jobs pending/failed हैं — तुरंत count दिखेगा |
| `/health` | बस `/health` | Server की health (CPU, memory वगैरह) |

### 📱 Account Commands

| Command | क्या type करें | क्या होगा |
|---|---|---|
| `/accounts` | `/accounts` | सारे accounts की list buttons में — हर एक पर 🟢/⏸/🔴 icon status दिखाता है। ऊपर filter buttons भी हैं (ALL/ACTIVE/PAUSED/ERROR) — उन पर click करके सिर्फ वो status वाले accounts देख सकते हो |
| `/accounts <कुछ text>` | जैसे `/accounts 987` | फोन नंबर या username में वो text search करेगा |
| `/account <id>` | जैसे `/account 1` | उस account की पूरी detail — phone, status, कितने groups, success/fail rate (progress bar के साथ), और action buttons (Pause/Resume/Logout/Discover/Refresh) |
| `/add_account` | `/add_account` | Bot आपसे phone number माँगेगा → आप type करोगे → OTP उस Telegram account पर जाएगा → bot आपसे OTP माँगेगा → आप type करोगे → account connect हो जाएगा। (2FA password लगा हो तो वो भी माँगेगा) |
| `/verify_account` | अगर बीच में process टूट जाए | दोबारा OTP डालने के लिए |
| `/discover_groups <id>` | जैसे `/discover_groups 1` | उस account के सारे joined groups fetch करके save कर देगा |
| `/pause_account <id>` | जैसे `/pause_account 1` | Account को PAUSED कर देगा (worker इसे skip करेगा) |
| `/resume_account <id>` | जैसे `/resume_account 1` | वापस ACTIVE कर देगा |
| `/logout_account <id>` | जैसे `/logout_account 1` | पहले "पक्का करना है?" पूछेगा (✅ हाँ / ❌ नहीं) — Yes दबाने पर ही session revoke होगा |

**Buttons से भी सब कुछ होता है** — `/accounts` में account पर click करो, फिर detail screen पर सीधे Pause/Resume/Logout button दबाओ। ID याद रखने की ज़रूरत नहीं।

### 📝 Template Commands (Message + Image)

| Command | क्या type करें | क्या होगा |
|---|---|---|
| `/templates` | `/templates` | सारे templates की list — 🖼️ icon मतलब उसमें image लगी है, 📝 मतलब सिर्फ text |
| `/add_template` | `/add_template` | Bot पूछेगा: नाम? → फिर: message text? → फिर: image URL (optional, `skip` भी लिख सकते हो) — template बन जाएगा |

**Image कैसे काम करती है:**
- Template बनाते वक्त किसी भी public image का link (CDN, कोई भी hosting) दे सकते हो
- जब campaign message भेजेगा, वो image caption के साथ जाएगी
- **अगर वो image link टूट जाए, expire हो जाए, या Telegram उसे reject कर दे — कोई error नहीं आएगा।** Message अपने आप सिर्फ text के साथ चला जाएगा। कोई gap नहीं, कोई crash नहीं — यह guarantee है, code में पूरी तरह test किया हुआ है।
- Template बनने के बाद उसका status `DRAFT` रहता है — campaign में इस्तेमाल करने से पहले उसे `ACTIVE` करना होगा (REST API/Postman से, या bot में जल्द आ सकता है)

### 📢 Campaign Commands

| Command | क्या type करें | क्या होगा |
|---|---|---|
| `/campaigns` | `/campaigns` | सारी campaigns की list, status के साथ |
| `/campaign <id>` | जैसे `/campaign 1` | उस campaign की detail — status, dry-run result, target mode — और स्थिति के हिसाब से Start/Pause/Resume/Stop buttons |
| `/create_campaign` | `/create_campaign` | **यहीं है वो selection वाला feature जो आपने माँगा था:** पहले template चुनो (list में से एक क्लिक), फिर accounts चुनो — यहाँ **एक साथ कई accounts select कर सकते हो** (हर एक पर click करने से ☑️/⬜ toggle होगा), फिर "✅ Done" दबाओ, फिर campaign का नाम type करो — बस, campaign बन जाएगी और dry-run अपने आप चल जाएगा |
| `/start_campaign <id>` | जैसे `/start_campaign 1` | Campaign को RUNNING कर देगा, jobs बन जाएंगे |
| `/pause_campaign <id>` | जैसे `/pause_campaign 1` | रोक देगा (jobs delete नहीं होते) |
| `/resume_campaign <id>` | जैसे `/resume_campaign 1` | वापस चालू |
| `/stop_campaign <id>` | जैसे `/stop_campaign 1` | पहले "पक्का करना है?" पूछेगा — Yes दबाने पर ही campaign रुकेगी और pending jobs cancel होंगे |

### 📊 Analytics और 🚨 Emergency

| Command | क्या type करें | क्या होगा |
|---|---|---|
| `/analytics` | `/analytics` | कुल जितने messages गए, कितने success, कितने fail — percentage के साथ |
| `/emergency_stop [reason]` | जैसे `/emergency_stop suspicious activity` | पहले confirm पूछेगा — Yes दबाने पर **सारे accounts और campaigns के लिए तुरंत सब कुछ रुक जाएगा** |
| `/emergency_resume` | `/emergency_resume` | वापस normal चालू |

---

## भाग 4 — नई सुविधाएं जो अभी जोड़ी गई हैं

- **Typing indicator** — bot जवाब देने से पहले "typing..." दिखाएगा, robotic नहीं लगेगा
- **Confirmation dialogs** — Logout, Stop Campaign, Emergency Stop — इन तीनों पर गलती से click होने पर भी नुकसान नहीं होगा, हमेशा पहले पूछेगा
- **🔄 Refresh button** — हर detail screen पर, ताकि latest status देखने के लिए दोबारा command टाइप न करनी पड़े
- **Status filter buttons** — `/accounts` में ALL/ACTIVE/PAUSED/ERROR filter
- **Search** — `/accounts <text>` से phone/username में ढूंढ सकते हो
- **Live failure alerts** — कोई job fail हो या FloodWait लगे, bot खुद control group में message भेज देगा — पूछने की ज़रूरत नहीं
- **Daily summary** — रोज़ सुबह (`DAILY_SUMMARY_HOUR` में set किए गए समय पर) bot खुद एक summary भेजेगा: कल कितने jobs गए, कितने success/fail
- **Progress bars** — success rate अब सिर्फ number नहीं, visual bar में भी दिखता है: `██████░░░░ 62%`
- **Quick-menu keyboard** — `/start` के बाद नीचे 4 buttons हमेशा दिखते रहेंगे (📱 Accounts | 📢 Campaigns | 📊 Analytics | 💻 Health) — बार-बार command टाइप करने की ज़रूरत नहीं
- **Empty-state पर मदद** — अगर कोई account नहीं जोड़ा है, `/start` पर सीधा "➕ Add Your First Account" वाला बड़ा button दिखेगा

---

## भाग 5 — कोई दिक्कत आए तो

| दिक्कत | वजह / हल |
|---|---|
| Bot Telegram में जवाब ही नहीं दे रहा | `.env` में `TELEGRAM_CONTROL_BOT_TOKEN` गलत है, या bot को group में add नहीं किया |
| "You are not authorized" आता है | आपका Telegram User ID `users_permissions` table में नहीं है, या `TELEGRAM_CONTROL_GROUP_ID` गलत group की ID है |
| `/` type करने पर commands की list नहीं दिखती | कभी-कभी Telegram को 1-2 minute लगते हैं नई command list दिखाने में — bot restart करने के बाद थोड़ा wait करो |
| Image नहीं आई message में | कोई बात नहीं — text तो चला ही गया होगा। Image URL को browser में खोलकर check करो कि वो सही से खुलता है या नहीं |
| OTP नहीं आया | Phone number country code (`+91...`) के साथ सही से डाला था? |
| Campaign create होते वक्त "No ACTIVE templates found" | Template बना तो लिया लेकिन उसे ACTIVE नहीं किया — पहले उसे ACTIVE करना होगा |

---

बस इतना ही — अब सीधे Telegram खोलो, group में `/start` भेजो, और चलाना शुरू करो। 🚀
