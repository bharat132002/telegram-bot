# API Documentation

Base URL — local: `http://localhost:5000/api/v1`  |  production: `https://YOUR-DOMAIN/api/v1`

All responses follow one envelope:

```
SUCCESS   { "status": 1, "message": "...", "data": {} }
FAILURE   { "status": 0, "message": "..." }
VALIDATION{ "status": 2, "message": "Validation error", "error": {} }
```

Authenticate with `Authorization: Bearer <jwt_token>` (obtained from **Login**) on every endpoint marked `Auth: JWT`.

List endpoints support pagination: `page`, `limit` — response includes:

```json
{ "total_records": 100, "total_pages": 5, "current_page": 1, "per_page": 20, "next_page": 2, "prev_page": null }
```

---

## 1. Authentication

### Login

**POST** `/api/v1/admin/login`

**Purpose:** Authenticate a registered user and issue a JWT.

**Authentication:** None

**Path Params:** None

**Query Params:** None

**Request Body:**
```json
{
  "telegram_user_id": 111222333,
  "password": "your-password"
}
```

**Validation:** telegram_user_id required; password required only if the user has a password_hash set

**Success Response:**
```json
{
  "status": 1,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOi...",
    "user": { "id": 1, "role": "OWNER", "...": "..." }
  }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Invalid credentials"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/login \
  -H "Content-Type: application/json" \
  -d '{   "telegram_user_id": 111222333,   "password": "your-password" }'
```

**Example Postman Request:** See Postman collection → *01 Authentication* → *Login* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Logout

**POST** `/api/v1/admin/logout`

**Purpose:** Invalidate the client-side session (stateless JWT — client discards the token).

**Authentication:** JWT

**Path Params:** None

**Query Params:** None

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Logged out successfully",
  "data": {}
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Unauthorized. Please log in again."
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/logout \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *01 Authentication* → *Logout* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Current User

**GET** `/api/v1/admin/me`

**Purpose:** Return the authenticated user's own profile.

**Authentication:** JWT

**Path Params:** None

**Query Params:** None

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Current user fetched successfully",
  "data": { "id": 1, "role": "OWNER", "...": "..." }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Unauthorized. Please log in again."
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/me \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *01 Authentication* → *Current User* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

## 2. Users & Permissions

### List Users

**GET** `/api/v1/admin/users`

**Purpose:** Fetch all control users with pagination.

**Authentication:** JWT  |  **Permission:** `user_manage`

**Path Params:** None

**Query Params:** page, limit

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Users fetched successfully",
  "data": { "users": [], "pagination": {} }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/users \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *02 Users & Permissions* → *List Users* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Get User

**GET** `/api/v1/admin/users/:user_id`

**Purpose:** Fetch a single control user by ID.

**Authentication:** JWT  |  **Permission:** `user_manage`

**Path Params:** user_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** user_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "User fetched successfully",
  "data": { "id": 2, "...": "..." }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/users/:user_id \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *02 Users & Permissions* → *Get User* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Create User

**POST** `/api/v1/admin/users`

**Purpose:** Register a new control user (dashboard/control-bot identity) with a role and default permissions.

**Authentication:** JWT  |  **Permission:** `user_manage`

**Path Params:** None

**Query Params:** None

**Request Body:**
```json
{
  "telegram_user_id": 55667788,
  "display_name": "Ops Operator",
  "role": "OPERATOR",
  "control_group_chat_id": -1001234567890
}
```

**Validation:** telegram_user_id required integer; role must be one of OWNER/ADMIN/OPERATOR/VIEWER

**Success Response:**
```json
{
  "status": 1,
  "message": "User created successfully",
  "data": { "id": 3, "role": "OPERATOR", "...": "..." }
}
```

**Failure Response:**
```json
{
  "status": 2,
  "message": "Validation error",
  "error": { "role": "Invalid role" }
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/users \
  -H "Authorization: Bearer {{jwt_token}}" \
  -H "Content-Type: application/json" \
  -d '{   "telegram_user_id": 55667788,   "display_name": "Ops Operator",   "role": "OPERATOR",   "control_group_chat_id": -1001234567890 }'
```

**Example Postman Request:** See Postman collection → *02 Users & Permissions* → *Create User* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Update User

**POST** `/api/v1/admin/update-user`

**Purpose:** Update a control user's profile/role/active state.

**Authentication:** JWT  |  **Permission:** `user_manage`

**Path Params:** None

**Query Params:** None

**Request Body:**
```json
{
  "user_id": 3,
  "display_name": "New Name",
  "role": "ADMIN",
  "is_active": true
}
```

**Validation:** user_id required

**Success Response:**
```json
{
  "status": 1,
  "message": "User updated successfully",
  "data": { "id": 3, "...": "..." }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/update-user \
  -H "Authorization: Bearer {{jwt_token}}" \
  -H "Content-Type: application/json" \
  -d '{   "user_id": 3,   "display_name": "New Name",   "role": "ADMIN",   "is_active": true }'
```

**Example Postman Request:** See Postman collection → *02 Users & Permissions* → *Update User* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Update User Permissions

**POST** `/api/v1/admin/update-user-permissions`

**Purpose:** Overwrite a control user's fine-grained permission list.

**Authentication:** JWT  |  **Permission:** `permission_manage`

**Path Params:** None

**Query Params:** None

**Request Body:**
```json
{
  "user_id": 3,
  "permissions": ["campaign_view", "campaign_start", "job_view"]
}
```

**Validation:** user_id integer required; permissions must be an array

**Success Response:**
```json
{
  "status": 1,
  "message": "Permissions updated successfully",
  "data": { "id": 3, "permissions_json": ["campaign_view", "campaign_start", "job_view"] }
}
```

**Failure Response:**
```json
{
  "status": 2,
  "message": "Validation error",
  "error": { "permissions": "permissions must be an array of permission keys" }
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/update-user-permissions \
  -H "Authorization: Bearer {{jwt_token}}" \
  -H "Content-Type: application/json" \
  -d '{   "user_id": 3,   "permissions": ["campaign_view", "campaign_start", "job_view"] }'
```

**Example Postman Request:** See Postman collection → *02 Users & Permissions* → *Update User Permissions* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

## 3. Telegram Accounts

### List Telegram Accounts

**GET** `/api/v1/admin/telegram-accounts`

**Purpose:** Fetch Telegram accounts.

**Authentication:** JWT  |  **Permission:** `account_view`

**Path Params:** None

**Query Params:** page, limit, search, status

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Telegram accounts fetched successfully",
  "data": { "accounts": [], "pagination": {} }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/telegram-accounts \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *03 Telegram Accounts* → *List Telegram Accounts* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Get Telegram Account

**GET** `/api/v1/admin/telegram-accounts/:account_id`

**Purpose:** Fetch one Telegram account (session_ciphertext is never returned).

**Authentication:** JWT  |  **Permission:** `account_view`

**Path Params:** account_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** account_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Telegram account fetched successfully",
  "data": { "id": 1, "phone_number": "+15550001111", "account_status": "ACTIVE" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/telegram-accounts/:account_id \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *03 Telegram Accounts* → *Get Telegram Account* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Add Telegram Account

**POST** `/api/v1/admin/telegram-accounts`

**Purpose:** Register a new phone number as a PENDING Telegram account, ready to connect.

**Authentication:** JWT  |  **Permission:** `account_add`

**Path Params:** None

**Query Params:** None

**Request Body:**
```json
{
  "phone_number": "+15550001111"
}
```

**Validation:** phone_number required string

**Success Response:**
```json
{
  "status": 1,
  "message": "Telegram account added successfully",
  "data": { "id": 1, "account_status": "PENDING" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Something went wrong"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/telegram-accounts \
  -H "Authorization: Bearer {{jwt_token}}" \
  -H "Content-Type: application/json" \
  -d '{   "phone_number": "+15550001111" }'
```

**Example Postman Request:** See Postman collection → *03 Telegram Accounts* → *Add Telegram Account* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Connect Telegram Account (step 1: send OTP)

**POST** `/api/v1/admin/telegram-accounts/:account_id/connect`

**Purpose:** Two-step login. Call with no body to trigger Telegram to send an OTP; returns phone_code_hash.

**Authentication:** JWT  |  **Permission:** `account_connect`

**Path Params:** account_id (integer)

**Query Params:** None

**Request Body:**
```json
{} (empty body)
```

**Validation:** account_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "OTP sent to Telegram account",
  "data": { "stage": "OTP_SENT", "phone_code_hash": "abc123..." }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Account not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/telegram-accounts/:account_id/connect \
  -H "Authorization: Bearer {{jwt_token}}" \
  -H "Content-Type: application/json" \
  -d '{} (empty body)'
```

**Example Postman Request:** See Postman collection → *03 Telegram Accounts* → *Connect Telegram Account (step 1: send OTP)* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Connect Telegram Account (step 2: submit OTP)

**POST** `/api/v1/admin/telegram-accounts/:account_id/connect`

**Purpose:** Completes login using the OTP the account received, plus phone_code_hash from step 1 and password if 2FA is enabled.

**Authentication:** JWT  |  **Permission:** `account_connect`

**Path Params:** account_id (integer)

**Query Params:** None

**Request Body:**
```json
{
  "phone_code": "12345",
  "phone_code_hash": "abc123...",
  "password": "two-fa-password-if-enabled"
}
```

**Validation:** account_id must be an integer; phone_code/phone_code_hash/password are strings

**Success Response:**
```json
{
  "status": 1,
  "message": "Account connected successfully",
  "data": { "stage": "CONNECTED", "account": { "id": 1, "account_status": "ACTIVE" } }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Start login again — no pending session found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/telegram-accounts/:account_id/connect \
  -H "Authorization: Bearer {{jwt_token}}" \
  -H "Content-Type: application/json" \
  -d '{   "phone_code": "12345",   "phone_code_hash": "abc123...",   "password": "two-fa-password-if-enabled" }'
```

**Example Postman Request:** See Postman collection → *03 Telegram Accounts* → *Connect Telegram Account (step 2: submit OTP)* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Logout Telegram Account

**POST** `/api/v1/admin/telegram-accounts/:account_id/logout`

**Purpose:** Disconnects the live client and revokes/clears the stored session.

**Authentication:** JWT  |  **Permission:** `account_logout`

**Path Params:** account_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** account_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Account logged out successfully",
  "data": { "id": 1, "account_status": "LOGGED_OUT" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/telegram-accounts/:account_id/logout \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *03 Telegram Accounts* → *Logout Telegram Account* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Pause Telegram Account

**POST** `/api/v1/admin/telegram-accounts/:account_id/pause`

**Purpose:** Marks the account PAUSED; the worker will skip jobs for this account.

**Authentication:** JWT  |  **Permission:** `account_pause`

**Path Params:** account_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** account_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Account paused successfully",
  "data": { "id": 1, "account_status": "PAUSED" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/telegram-accounts/:account_id/pause \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *03 Telegram Accounts* → *Pause Telegram Account* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Resume Telegram Account

**POST** `/api/v1/admin/telegram-accounts/:account_id/resume`

**Purpose:** Marks a paused account ACTIVE again.

**Authentication:** JWT  |  **Permission:** `account_resume`

**Path Params:** account_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** account_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Account resumed successfully",
  "data": { "id": 1, "account_status": "ACTIVE" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/telegram-accounts/:account_id/resume \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *03 Telegram Accounts* → *Resume Telegram Account* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Reconnect Telegram Account

**POST** `/api/v1/admin/telegram-accounts/:account_id/reconnect`

**Purpose:** Flags an account for reconnection; the worker/session layer restores the live client from the encrypted session on next use.

**Authentication:** JWT  |  **Permission:** `account_connect`

**Path Params:** account_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** account_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Reconnect requested — worker will restore session on next use",
  "data": { "id": 1, "account_status": "ACTIVE" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/telegram-accounts/:account_id/reconnect \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *03 Telegram Accounts* → *Reconnect Telegram Account* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Discover Groups

**POST** `/api/v1/admin/telegram-accounts/:account_id/discover-groups`

**Purpose:** Connects to Telegram, lists this account's joined groups/channels, upserts them into the group master table, and rewrites the account's groups_json.

**Authentication:** JWT  |  **Permission:** `group_refresh`

**Path Params:** account_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** account_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Groups discovered successfully",
  "data": { "discovered_count": 42, "groups": [ { "group_id": 101, "status": "ACTIVE" } ] }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "No session stored for this account"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/telegram-accounts/:account_id/discover-groups \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *03 Telegram Accounts* → *Discover Groups* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Delete Telegram Account

**POST** `/api/v1/admin/telegram-accounts/:account_id/delete`

**Purpose:** Soft-deletes the account, disconnects the live client, and clears the stored session.

**Authentication:** JWT  |  **Permission:** `account_delete`

**Path Params:** account_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** account_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Account deleted successfully",
  "data": { "id": 1, "is_deleted": true }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/telegram-accounts/:account_id/delete \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *03 Telegram Accounts* → *Delete Telegram Account* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

## 4. Telegram Groups

### List Telegram Groups

**GET** `/api/v1/admin/telegram-groups`

**Purpose:** Fetch the master list of unique Telegram groups/channels.

**Authentication:** JWT  |  **Permission:** `group_view`

**Path Params:** None

**Query Params:** page, limit, search, status

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Telegram groups fetched successfully",
  "data": { "groups": [], "pagination": {} }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/telegram-groups \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *04 Telegram Groups* → *List Telegram Groups* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Get Telegram Group

**GET** `/api/v1/admin/telegram-groups/:group_id`

**Purpose:** Fetch one group by its master ID.

**Authentication:** JWT  |  **Permission:** `group_view`

**Path Params:** group_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** group_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Telegram group fetched successfully",
  "data": { "id": 101, "title": "Marketing Group", "status": "ACTIVE" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/telegram-groups/:group_id \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *04 Telegram Groups* → *Get Telegram Group* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Groups For Account

**GET** `/api/v1/admin/telegram-accounts/:account_id/groups`

**Purpose:** Fetch the per-account group mapping (status, last_checked_at, etc.) joined with group master data.

**Authentication:** JWT  |  **Permission:** `group_view`

**Path Params:** account_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** account_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Account groups fetched successfully",
  "data": { "groups": [ { "group_id": 101, "status": "ACTIVE", "group": { "id": 101, "title": "..." } } ] }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/telegram-accounts/:account_id/groups \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *04 Telegram Groups* → *Groups For Account* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

## 5. Message Templates

### List Message Templates

**GET** `/api/v1/admin/message-templates`

**Purpose:** Fetch message templates.

**Authentication:** JWT  |  **Permission:** `template_view`

**Path Params:** None

**Query Params:** page, limit, status

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Message templates fetched successfully",
  "data": { "templates": [], "pagination": {} }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/message-templates \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *05 Message Templates* → *List Message Templates* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Get Message Template

**GET** `/api/v1/admin/message-templates/:template_id`

**Purpose:** Fetch one template.

**Authentication:** JWT  |  **Permission:** `template_view`

**Path Params:** template_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** template_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Message template fetched successfully",
  "data": { "id": 1, "name": "Promo1", "version_no": 1 }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/message-templates/:template_id \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *05 Message Templates* → *Get Message Template* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Create Message Template

**POST** `/api/v1/admin/message-templates`

**Purpose:** Create a new DRAFT template.

**Authentication:** JWT  |  **Permission:** `template_create`

**Path Params:** None

**Query Params:** None

**Request Body:**
```json
{
  "name": "Promo1",
  "message_text": "Hello from automation platform!"
}
```

**Validation:** name required; message_text required

**Success Response:**
```json
{
  "status": 1,
  "message": "Message template created successfully",
  "data": { "id": 1, "version_no": 1, "status": "DRAFT" }
}
```

**Failure Response:**
```json
{
  "status": 2,
  "message": "Validation error",
  "error": { "message_text": "message_text is required" }
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/message-templates \
  -H "Authorization: Bearer {{jwt_token}}" \
  -H "Content-Type: application/json" \
  -d '{   "name": "Promo1",   "message_text": "Hello from automation platform!" }'
```

**Example Postman Request:** See Postman collection → *05 Message Templates* → *Create Message Template* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Update Message Template

**POST** `/api/v1/admin/update-message-template`

**Purpose:** Update a template; changing message_text auto-increments version_no.

**Authentication:** JWT  |  **Permission:** `template_update`

**Path Params:** None

**Query Params:** None

**Request Body:**
```json
{
  "template_id": 1,
  "message_text": "Updated message text",
  "status": "ACTIVE"
}
```

**Validation:** template_id integer required

**Success Response:**
```json
{
  "status": 1,
  "message": "Message template updated successfully",
  "data": { "id": 1, "version_no": 2, "status": "ACTIVE" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/update-message-template \
  -H "Authorization: Bearer {{jwt_token}}" \
  -H "Content-Type: application/json" \
  -d '{   "template_id": 1,   "message_text": "Updated message text",   "status": "ACTIVE" }'
```

**Example Postman Request:** See Postman collection → *05 Message Templates* → *Update Message Template* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Delete Message Template

**POST** `/api/v1/admin/delete-message-template`

**Purpose:** Archives a template (status = ARCHIVED); templates are never hard-deleted since campaigns may reference them historically.

**Authentication:** JWT  |  **Permission:** `template_delete`

**Path Params:** None

**Query Params:** None

**Request Body:**
```json
{
  "template_id": 1
}
```

**Validation:** template_id required

**Success Response:**
```json
{
  "status": 1,
  "message": "Message template archived successfully",
  "data": { "id": 1, "status": "ARCHIVED" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/delete-message-template \
  -H "Authorization: Bearer {{jwt_token}}" \
  -H "Content-Type: application/json" \
  -d '{   "template_id": 1 }'
```

**Example Postman Request:** See Postman collection → *05 Message Templates* → *Delete Message Template* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

## 6. Campaigns

### List Campaigns

**GET** `/api/v1/admin/campaigns`

**Purpose:** Fetch campaigns.

**Authentication:** JWT  |  **Permission:** `campaign_view`

**Path Params:** None

**Query Params:** page, limit, status

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Campaigns fetched successfully",
  "data": { "campaigns": [], "pagination": {} }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/campaigns \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *06 Campaigns* → *List Campaigns* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Get Campaign

**GET** `/api/v1/admin/campaigns/:campaign_id`

**Purpose:** Fetch one campaign.

**Authentication:** JWT  |  **Permission:** `campaign_view`

**Path Params:** campaign_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** campaign_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Campaign fetched successfully",
  "data": { "id": 1, "status": "DRAFT" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/campaigns/:campaign_id \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *06 Campaigns* → *Get Campaign* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Create Campaign

**POST** `/api/v1/admin/campaigns`

**Purpose:** Create a DRAFT campaign with a template, target accounts/groups, and target mode.

**Authentication:** JWT  |  **Permission:** `campaign_create`

**Path Params:** None

**Query Params:** None

**Request Body:**
```json
{
  "name": "Test Campaign",
  "template_id": 1,
  "target_mode": "ALL_JOINED",
  "account_ids": [1, 2, 3],
  "group_ids": [],
  "schedule_id": null,
  "dry_run_enabled": true
}
```

**Validation:** name required; template_id integer required; target_mode must be ALL_JOINED or SELECTED; account_ids must be a non-empty array

**Success Response:**
```json
{
  "status": 1,
  "message": "Campaign created successfully",
  "data": { "id": 1, "status": "DRAFT", "dry_run_status": "NOT_RUN" }
}
```

**Failure Response:**
```json
{
  "status": 2,
  "message": "Validation error",
  "error": { "account_ids": "account_ids must be a non-empty array" }
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/campaigns \
  -H "Authorization: Bearer {{jwt_token}}" \
  -H "Content-Type: application/json" \
  -d '{   "name": "Test Campaign",   "template_id": 1,   "target_mode": "ALL_JOINED",   "account_ids": [1, 2, 3],   "group_ids": [],   "schedule_id": null,   "dry_run_enabled": true }'
```

**Example Postman Request:** See Postman collection → *06 Campaigns* → *Create Campaign* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Dry Run Campaign

**POST** `/api/v1/admin/campaigns/:campaign_id/dry-run`

**Purpose:** Validates the campaign selection without creating jobs: computes expected job count, invalid accounts, inaccessible groups, and warnings.

**Authentication:** JWT  |  **Permission:** `campaign_view`

**Path Params:** campaign_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** campaign_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Dry run completed",
  "data": { "dry_run_status": "PASSED", "dry_run_report_json": { "expected_jobs": 42, "warnings": [] } }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/campaigns/:campaign_id/dry-run \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *06 Campaigns* → *Dry Run Campaign* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Start Campaign

**POST** `/api/v1/admin/campaigns/:campaign_id/start`

**Purpose:** Materializes one job per (active account × active group) pair and sets the campaign to RUNNING. Blocked if an emergency stop is active for this campaign or globally.

**Authentication:** JWT  |  **Permission:** `campaign_start`

**Path Params:** campaign_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** campaign_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Campaign started successfully",
  "data": { "campaign": { "status": "RUNNING" }, "jobs_created": 42 }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Emergency stop is active. Cannot start campaign."
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/campaigns/:campaign_id/start \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *06 Campaigns* → *Start Campaign* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Pause Campaign

**POST** `/api/v1/admin/campaigns/:campaign_id/pause`

**Purpose:** Sets campaign status to PAUSED (existing jobs are left as-is; the scheduler will not create new ones while paused).

**Authentication:** JWT  |  **Permission:** `campaign_pause`

**Path Params:** campaign_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** campaign_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Campaign paused successfully",
  "data": { "id": 1, "status": "PAUSED" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/campaigns/:campaign_id/pause \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *06 Campaigns* → *Pause Campaign* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Resume Campaign

**POST** `/api/v1/admin/campaigns/:campaign_id/resume`

**Purpose:** Sets a paused campaign back to RUNNING.

**Authentication:** JWT  |  **Permission:** `campaign_resume`

**Path Params:** campaign_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** campaign_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Campaign resumed successfully",
  "data": { "id": 1, "status": "RUNNING" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/campaigns/:campaign_id/resume \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *06 Campaigns* → *Resume Campaign* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Stop Campaign

**POST** `/api/v1/admin/campaigns/:campaign_id/stop`

**Purpose:** Sets campaign status to STOPPED and cancels its PENDING/RETRY_WAIT jobs.

**Authentication:** JWT  |  **Permission:** `campaign_stop`

**Path Params:** campaign_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** campaign_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Campaign stopped successfully",
  "data": { "id": 1, "status": "STOPPED" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/campaigns/:campaign_id/stop \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *06 Campaigns* → *Stop Campaign* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

## 7. Schedules

### List Schedules

**GET** `/api/v1/admin/schedules`

**Purpose:** Fetch schedules.

**Authentication:** JWT  |  **Permission:** `schedule_view`

**Path Params:** None

**Query Params:** page, limit

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Schedules fetched successfully",
  "data": { "schedules": [], "pagination": {} }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/schedules \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *07 Schedules* → *List Schedules* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Get Schedule

**GET** `/api/v1/admin/schedules/:schedule_id`

**Purpose:** Fetch one schedule.

**Authentication:** JWT  |  **Permission:** `schedule_view`

**Path Params:** schedule_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** schedule_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Schedule fetched successfully",
  "data": { "id": 1, "schedule_type": "INTERVAL", "next_run_at": "..." }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/schedules/:schedule_id \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *07 Schedules* → *Get Schedule* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Create Schedule

**POST** `/api/v1/admin/schedules`

**Purpose:** Create an INTERVAL/DAILY/WEEKLY/ONCE schedule; next_run_at is computed automatically.

**Authentication:** JWT  |  **Permission:** `schedule_create`

**Path Params:** None

**Query Params:** None

**Request Body:**
```json
{
  "schedule_type": "INTERVAL",
  "interval_minutes": 10,
  "timezone": "Asia/Kolkata"
}
```

**Validation:** schedule_type must be one of INTERVAL/DAILY/WEEKLY/ONCE; interval_minutes ≥ 1 if provided

**Success Response:**
```json
{
  "status": 1,
  "message": "Schedule created successfully",
  "data": { "id": 1, "next_run_at": "..." }
}
```

**Failure Response:**
```json
{
  "status": 2,
  "message": "Validation error",
  "error": { "schedule_type": "Invalid value" }
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/schedules \
  -H "Authorization: Bearer {{jwt_token}}" \
  -H "Content-Type: application/json" \
  -d '{   "schedule_type": "INTERVAL",   "interval_minutes": 10,   "timezone": "Asia/Kolkata" }'
```

**Example Postman Request:** See Postman collection → *07 Schedules* → *Create Schedule* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Activate Schedule

**POST** `/api/v1/admin/schedules/:schedule_id/activate`

**Purpose:** Sets is_active = true and (re)computes next_run_at if missing.

**Authentication:** JWT  |  **Permission:** `schedule_update`

**Path Params:** schedule_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** schedule_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Schedule activated successfully",
  "data": { "id": 1, "is_active": true }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/schedules/:schedule_id/activate \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *07 Schedules* → *Activate Schedule* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Deactivate Schedule

**POST** `/api/v1/admin/schedules/:schedule_id/deactivate`

**Purpose:** Sets is_active = false; the scheduler will skip it.

**Authentication:** JWT  |  **Permission:** `schedule_update`

**Path Params:** schedule_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** schedule_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Schedule deactivated successfully",
  "data": { "id": 1, "is_active": false }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/schedules/:schedule_id/deactivate \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *07 Schedules* → *Deactivate Schedule* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

## 8. Jobs

### List Jobs

**GET** `/api/v1/admin/jobs`

**Purpose:** Fetch jobs across all campaigns.

**Authentication:** JWT  |  **Permission:** `job_view`

**Path Params:** None

**Query Params:** page, limit, status, campaign_id, account_id

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Jobs fetched successfully",
  "data": { "jobs": [], "pagination": {} }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/jobs \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *08 Jobs* → *List Jobs* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Get Job

**GET** `/api/v1/admin/jobs/:job_id`

**Purpose:** Fetch one job.

**Authentication:** JWT  |  **Permission:** `job_view`

**Path Params:** job_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Job fetched successfully",
  "data": { "id": 1, "status": "SUCCESS" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/jobs/:job_id \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *08 Jobs* → *Get Job* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Jobs For Campaign

**GET** `/api/v1/admin/campaigns/:campaign_id/jobs`

**Purpose:** Fetch all jobs belonging to one campaign.

**Authentication:** JWT  |  **Permission:** `job_view`

**Path Params:** campaign_id (integer)

**Query Params:** page, limit, status

**Request Body:** None

**Validation:** campaign_id must be an integer

**Success Response:**
```json
{
  "status": 1,
  "message": "Campaign jobs fetched successfully",
  "data": { "jobs": [], "pagination": {} }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Something went wrong"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/campaigns/:campaign_id/jobs \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *08 Jobs* → *Jobs For Campaign* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

## 9. Execution Logs

### List Execution Logs

**GET** `/api/v1/admin/execution-logs`

**Purpose:** Fetch execution logs/alerts across the platform.

**Authentication:** JWT  |  **Permission:** `logs_view`

**Path Params:** None

**Query Params:** page, limit, severity, campaign_id, account_id

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Execution logs fetched successfully",
  "data": { "logs": [], "pagination": {} }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/execution-logs \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *09 Execution Logs* → *List Execution Logs* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Get Execution Log

**GET** `/api/v1/admin/execution-logs/:log_id`

**Purpose:** Fetch one execution log entry.

**Authentication:** JWT  |  **Permission:** `logs_view`

**Path Params:** log_id (integer)

**Query Params:** None

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Execution log fetched successfully",
  "data": { "id": 5, "event_type": "JOB_SUCCESS" }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "Requested resource was not found"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/execution-logs/:log_id \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *09 Execution Logs* → *Get Execution Log* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

## 10. Analytics

### Analytics Overview

**GET** `/api/v1/admin/analytics/overview`

**Purpose:** Aggregate job counters and success rate across the whole platform.

**Authentication:** JWT  |  **Permission:** `analytics_view`

**Path Params:** None

**Query Params:** None

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Analytics overview fetched successfully",
  "data": { "jobs_total": 100, "jobs_success": 92, "success_rate": 92.0 }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/analytics/overview \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *10 Analytics* → *Analytics Overview* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Analytics Daily

**GET** `/api/v1/admin/analytics/daily`

**Purpose:** Fetch pre-aggregated daily analytics rows.

**Authentication:** JWT  |  **Permission:** `analytics_view`

**Path Params:** None

**Query Params:** page, limit, account_id, campaign_id

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Daily analytics fetched successfully",
  "data": { "analytics": [], "pagination": {} }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/analytics/daily \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *10 Analytics* → *Analytics Daily* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Analytics Per Account

**GET** `/api/v1/admin/analytics/accounts`

**Purpose:** Live job-count breakdown grouped by account.

**Authentication:** JWT  |  **Permission:** `analytics_view`

**Path Params:** None

**Query Params:** None

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Account analytics fetched successfully",
  "data": { "accounts": [ { "account_id": 1, "jobs_total": 40, "jobs_success": 38 } ] }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/analytics/accounts \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *10 Analytics* → *Analytics Per Account* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Analytics Per Campaign

**GET** `/api/v1/admin/analytics/campaigns`

**Purpose:** Live job-count breakdown grouped by campaign.

**Authentication:** JWT  |  **Permission:** `analytics_view`

**Path Params:** None

**Query Params:** None

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "Campaign analytics fetched successfully",
  "data": { "campaigns": [ { "campaign_id": 1, "jobs_total": 42, "jobs_success": 40 } ] }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/analytics/campaigns \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *10 Analytics* → *Analytics Per Campaign* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

## 11. System & Emergency Controls

### System Health

**GET** `/api/v1/admin/system/health`

**Purpose:** Live CPU/memory snapshot plus the most recent stored system_health rows.

**Authentication:** JWT  |  **Permission:** `system_health_view`

**Path Params:** None

**Query Params:** None

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "System health fetched successfully",
  "data": { "live": { "cpu_load_1m": 0.4, "memory_used_percent": 32.1 }, "recent_checks": [] }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/system/health \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *11 System & Emergency Controls* → *System Health* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### System Status

**GET** `/api/v1/admin/system/status`

**Purpose:** Quick counters: active accounts, pending jobs, failed jobs, server time.

**Authentication:** JWT  |  **Permission:** `system_health_view`

**Path Params:** None

**Query Params:** None

**Request Body:** None

**Validation:** None

**Success Response:**
```json
{
  "status": 1,
  "message": "System status fetched successfully",
  "data": { "active_accounts": 10, "pending_jobs": 3, "failed_jobs": 1 }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X GET http://localhost:5000/api/v1/admin/system/status \
  -H "Authorization: Bearer {{jwt_token}}"
```

**Example Postman Request:** See Postman collection → *11 System & Emergency Controls* → *System Status* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Emergency Stop

**POST** `/api/v1/admin/emergency-stop`

**Purpose:** Activates an emergency stop at GLOBAL, CAMPAIGN, or ACCOUNT scope. Blocks campaign starts and worker execution within that scope.

**Authentication:** JWT  |  **Permission:** `emergency_stop`

**Path Params:** None

**Query Params:** None

**Request Body:**
```json
{
  "scope_type": "GLOBAL",
  "scope_id": null,
  "reason": "Suspicious activity detected"
}
```

**Validation:** scope_type required (GLOBAL/CAMPAIGN/ACCOUNT); scope_id required for CAMPAIGN/ACCOUNT scope

**Success Response:**
```json
{
  "status": 1,
  "message": "Emergency stop activated",
  "data": { "id": 1, "scope_type": "GLOBAL", "is_active": true }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/emergency-stop \
  -H "Authorization: Bearer {{jwt_token}}" \
  -H "Content-Type: application/json" \
  -d '{   "scope_type": "GLOBAL",   "scope_id": null,   "reason": "Suspicious activity detected" }'
```

**Example Postman Request:** See Postman collection → *11 System & Emergency Controls* → *Emergency Stop* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---

### Emergency Resume

**POST** `/api/v1/admin/emergency-resume`

**Purpose:** Deactivates all active emergency controls matching the given scope.

**Authentication:** JWT  |  **Permission:** `emergency_resume`

**Path Params:** None

**Query Params:** None

**Request Body:**
```json
{
  "scope_type": "GLOBAL",
  "scope_id": null
}
```

**Validation:** scope_type required

**Success Response:**
```json
{
  "status": 1,
  "message": "Emergency resume completed",
  "data": { "resumed": 1 }
}
```

**Failure Response:**
```json
{
  "status": 0,
  "message": "You do not have permission to perform this action"
}
```

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/v1/admin/emergency-resume \
  -H "Authorization: Bearer {{jwt_token}}" \
  -H "Content-Type: application/json" \
  -d '{   "scope_type": "GLOBAL",   "scope_id": null }'
```

**Example Postman Request:** See Postman collection → *11 System & Emergency Controls* → *Emergency Resume* (uses `{{base_url}}` and `{{jwt_token}}` environment variables).

---
