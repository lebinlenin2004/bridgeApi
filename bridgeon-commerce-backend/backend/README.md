# Bridgeon Commerce API – Backend

Node.js, Express 4, MongoDB (Mongoose), JWT, Zod. ES modules.

## Setup
```bash
npm install
cp .env.example .env        # fill in MONGODB_URI and the three secrets
npm run seed:admin          # creates the super-admin from ADMIN_SEED_* (no public admin signup exists)
npm run dev                 # http://localhost:5000, Swagger UI at /api-docs (non-production)
npm test
```

## Implemented
| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `/login`, `/forgot-password`, `/logout`; `GET /api/auth/me` |
| Admin | `POST /api/admin/login`, `GET /api/admin/profile`, `POST /api/admin/logout` |
| User | `GET/PUT /api/user/profile`, `PUT /api/user/change-password` |
| Commerce API (`x-api-key`) | `GET /api/products`, `/api/categories` |
| API keys | `GET/POST /api/user/api-keys`, `DELETE /api/user/api-keys/:id` |
| Request logs | `GET /api/user/logs`, `GET /api/admin/logs` |
| Account control | `GET /api/admin/users/:id`, `PATCH /api/admin/users/:id/status`, `POST /api/admin/users/:id/api-keys/:keyId/revoke` |
| Images | `POST /api/admin/images` (PNG/JPEG/WebP, 5 MB) |

Registration creates the user, free-tier `ApiConfiguration`, today's `UsageStatistics` row and an API key, and returns the raw key once. On any failure the partial records are removed (transactions need a replica set).

## Design notes
- **API keys:** `brg_live_` + 192 random bits. Stored as HMAC-SHA256 with `API_KEY_PEPPER` (fast keyed hash suits high-entropy keys on every request). Only a short prefix is kept for masked display.
- **Tokens:** separate secrets for user and admin, so one can't be used as the other. `tokenVersion` is bumped on logout and password change, which revokes all earlier tokens.
- **Login:** constant-time comparison even for unknown emails; admin login is a separate endpoint.
- **Responses:** `{ success, message, data, pagination? }` / `{ success: false, message, errors: [{ field, message }] }`.

## Operational notes
- Requests with a recognised key are logged (no keys, query strings or bodies) and kept for `LOG_RETENTION_DAYS`. Unknown keys are not logged.
- Changing `LOG_RETENTION_DAYS` later requires dropping the `createdAt_1` index on `requestlogs`.
- Daily limits are enforced in MongoDB; per-minute limits are in memory, so they apply per server instance.
- Uploads are stored in `src/public/uploads/`. Hosts with temporary disks will lose them; use a persistent volume or object storage there.
- The one-active-key index will not build if existing data already has two active keys for a user.

## Testing
`npm test` runs without a database. To also run the end-to-end tests, point them at a disposable database (it is dropped):
```bash
E2E_MONGODB_URI=mongodb://127.0.0.1:27017/bridgeon_e2e npm test
```

## Known gaps
- Forgot-password returns the generic response but sends no email (no provider configured).
