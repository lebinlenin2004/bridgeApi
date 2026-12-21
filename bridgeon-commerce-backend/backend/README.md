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

## Implemented (Milestones 1-3)
| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `/login`, `/forgot-password`, `/logout`; `GET /api/auth/me` |
| Admin | `POST /api/admin/login`, `GET /api/admin/profile`, `POST /api/admin/logout` |
| User | `GET/PUT /api/user/profile`, `PUT /api/user/change-password` |

Registration creates the user, free-tier `ApiConfiguration`, today's `UsageStatistics` row and an API key, and returns the raw key once. On any failure the partial records are removed (transactions need a replica set).

## Design notes
- **API keys:** `brg_live_` + 192 random bits. Stored as HMAC-SHA256 with `API_KEY_PEPPER` (fast keyed hash suits high-entropy keys on every request). Only a short prefix is kept for masked display.
- **Tokens:** separate secrets for user and admin, so one can't be used as the other. `tokenVersion` is bumped on logout and password change, which revokes all earlier tokens.
- **Login:** constant-time comparison even for unknown emails; admin login is a separate endpoint.
- **Responses:** `{ success, message, data, pagination? }` / `{ success: false, message, errors: [{ field, message }] }`.

## Known gaps (by milestone)
- Forgot-password returns the generic response but sends no email (no provider configured).
- Auth rate limiting is in-memory; Redis-backed limiting arrives with Milestone 6.
- Cloudinary, products, categories, API-key middleware, logging, analytics and per-user docs are Milestones 4-8.
