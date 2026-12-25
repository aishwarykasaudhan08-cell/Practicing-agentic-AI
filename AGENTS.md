# Backend rules: Hostel Complaint Tracker

Always follow these. The frontend, security and deployment members depend on them.

## Stack
Node.js, Express, MongoDB with Mongoose, CommonJS (`require`). No TypeScript.
Packages: express, mongoose, cors, dotenv, bcryptjs, jsonwebtoken (last two are for
the security member). Dev: nodemon. Ask before adding any other.

## Files (inside `server/`)
Yours to create and edit:
- `package.json`, `.env.example`, `.gitignore`
- `src/server.js` (connect to database, start server)
- `src/app.js` (Express app, routes, error handler)
- `src/config/db.js`
- `src/models/Complaint.js`
- `src/routes/complaints.js`
- `src/controllers/complaintController.js`
- `src/middleware/index.js`, `src/middleware/authStub.js`

Owned by the security member. NEVER create or edit:
- `src/models/User.js` (model name `User`)
- `src/routes/auth.js` (exports an Express router)
- `src/middleware/auth.js` (exports `requireAuth` and `requireRole(role)`)

Never touch anything outside `server/`, except ticking `TASKS.md`.

## Environment
`PORT` (default 5000), `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (for CORS).
Never hard-code or commit secrets. `npm start` runs the server, `npm run dev` uses nodemon.

## Auth contract
- Frontend sends `Authorization: Bearer <token>`.
- `requireAuth` sets `req.user = { id, role }`. Role is `student` or `warden`.
- `requireRole('warden')` returns 403 for other roles.
- Until security's code is merged, `src/middleware/index.js` exports from `authStub.js`,
  which reads headers `x-user-id` and `x-user-role`. The stub must reject every request
  unless `NODE_ENV` is `development`.
- Routes import auth only from `src/middleware/index.js`.

## Data: Complaint
| Field | Rule |
| --- | --- |
| student | ObjectId, ref `User`, always taken from `req.user.id` |
| category | electricity, water, cleaning, furniture, internet, other |
| description | string, required, 5 to 500 characters |
| hostel | string, required |
| room | string, required |
| status | open (default), in_progress, resolved |
| createdAt, updatedAt | Mongoose timestamps |

## API contract (do not change names or shapes)
| Method and path | Who | Body |
| --- | --- | --- |
| GET /api/health | anyone | none |
| POST /api/complaints | student | category, description, hostel, room |
| GET /api/complaints | student sees own, warden sees all | none |
| PATCH /api/complaints/:id/status | warden | status |

`/api/auth/register` and `/api/auth/login` belong to the security member.

Success: `{ "success": true, "data": ... }`
Error: `{ "success": false, "message": "..." }`
Codes: 200, 201, 400 (bad input or bad id), 401, 403, 404, 500.
Allowed status changes: open to in_progress, in_progress to resolved. Anything else is 400.
The list is sorted newest first.

## How to work
- Do ONE task from `TASKS.md` per request, then stop.
- Run the task's check and show the real output. Never mark a task done without it.
- Then tick the box in `TASKS.md`, add one line under Notes, and commit.
- Never return stack traces to the client. Pick only allowed fields from `req.body`.
- No extra features, no refactoring of finished tasks.
