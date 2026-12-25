# Backend rules: Hostel Complaint Tracker

Always follow these. The frontend, security and deployment members depend on them.

## Stack
Node.js, Express, Supabase Postgres with `@supabase/supabase-js`, CommonJS (`require`). No TypeScript.
Packages: express, @supabase/supabase-js, cors, dotenv, bcryptjs, jsonwebtoken (last two are for
the security member). Dev: nodemon. Ask before adding any other.

## Files (inside `server/`)
Yours to create and edit:
- `package.json`, `.env.example`, `.gitignore`
- `src/server.js` (start server)
- `src/app.js` (Express app, routes, error handler)
- `config/supabase.js` (Supabase client)
- `src/models/Complaint.js`
- `src/routes/complaints.js`
- `src/controllers/complaintController.js`
- `src/middleware/index.js`, `src/middleware/authStub.js`

Owned by the security member. NEVER create or edit:
- `src/models/User.js` (model name `User`)
- `src/routes/auth.js` (exports an Express router)
- `src/middleware/auth.js` (exports `requireAuth` and `requireRole(role)`)

Never touch anything outside `server/`, except ticking `TASKS.md` (and root `.gitignore`).

## Environment
`PORT` (default 5000), `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `JWT_SECRET`, `CLIENT_URL` (for CORS).
`SUPABASE_URL` must be the project base URL (`https://<project-ref>.supabase.co`, without `/rest/v1/`).
Never hard-code or commit secrets. `npm start` runs the server, `npm run dev` uses nodemon.

## Auth contract
- Frontend sends `Authorization: Bearer <token>`.
- `requireAuth` sets `req.user = { id, role }`. Role is `student` or `warden`.
- `requireRole('warden')` returns 403 for other roles.
- Until security's code is merged, `src/middleware/index.js` exports from `authStub.js`,
  which reads headers `x-user-id` / `x-user-role` (or fallback `x-dev-user-id` / `x-dev-role`).
  The stub must reject every request unless `NODE_ENV` is `development`.
- Routes import auth only from `src/middleware/index.js`.

## Data: `complaints` table (Supabase Postgres)
| Column | Rule |
| --- | --- |
| `id` | uuid primary key (Postgres, default `gen_random_uuid()`) |
| `title` | string, required |
| `description` | string, required, 5 to 500 characters |
| `category` | electrical, plumbing, cleaning, internet, other |
| `hostel_block` | string, required |
| `room_number` | string, required |
| `status` | open (default), in_progress, resolved |
| `student_id` | string, always taken from `req.user.id` |
| `warden_note` | optional string (default `''`) |
| `created_at`, `updated_at` | Postgres timestamps (`timestamptz`) |

## API contract (do not change names or shapes)
| Method and path | Who | Body / Query |
| --- | --- | --- |
| GET /api/health | anyone | none (verifies Supabase connection via `complaints` table) |
| POST /api/complaints | student | body: title, description, category, hostel_block, room_number |
| GET /api/complaints | student sees own, warden sees all | query (optional): status, category, hostel_block |
| GET /api/complaints/:id | owning student or warden | none |
| PATCH /api/complaints/:id | warden | body: status and/or warden_note |
| DELETE /api/complaints/:id | owning student (only while open) or warden | none |

`/api/auth/register` and `/api/auth/login` belong to the security member.

Success: `{ "success": true, "data": ... }`
Error: `{ "success": false, "message": "..." }`
Codes: 200, 201, 400 (bad input or bad id), 401, 403, 404, 500.
Allowed status changes: open to in_progress, in_progress to resolved. Anything else is 400.
The list is sorted newest first (`created_at` descending).

## How to work
- Do ONE task from `TASKS.md` per request, then stop.
- Run the task's check and show the real output. Never mark a task done without it.
- Then tick the box in `TASKS.md`, add one line under Notes, and commit.
- Never return stack traces to the client. Pick only allowed fields from `req.body`.
- No extra features, no refactoring of finished tasks.
