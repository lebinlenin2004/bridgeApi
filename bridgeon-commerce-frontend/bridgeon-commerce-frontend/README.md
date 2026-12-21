# Bridgeon Commerce API – Frontend

React + Vite + Tailwind + TanStack Query. See the project brief for the full scope.

## Run
```bash
npm install
cp .env.example .env   # set VITE_API_BASE_URL
npm run dev
```

## Backend contract assumed by the auth module (edit `src/services/auth.service.js` if different)
| Endpoint | Response |
|---|---|
| `POST /auth/register` | `{ token, user, apiKey }` (key returned once) |
| `POST /auth/login` | `{ token, user }` |
| `GET /auth/me` | `{ user }` |
| `POST /auth/forgot-password` | `{ message }` |

`user = { id, name, email, role: "admin" | "user" }`. Validation errors: `{ message, errors: { field: "text" } }`.

## Build phases
1. **Done:** setup, API client, auth, route guards, layouts, auth pages, show-once API key
2. Admin dashboard and API monitoring
3. Products and categories
4. User management
5. User dashboard (docs, keys, activity, usage, profile)

## Backend integration
Auth talks to the `backend/` project: set `VITE_API_BASE_URL=http://localhost:5000/api`. One login form serves both account types (developer login first, then admin login).
