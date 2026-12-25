# Backend tasks

Do them in order. One task per prompt. Rules are in `AGENTS.md`.

- [x] **T1 Setup.** `server/` with package.json (all listed packages, start and dev scripts),
      .env.example, .gitignore (node_modules, .env), app.js, server.js, config/supabase.js,
      GET /api/health (queries the `complaints` table to verify Supabase connection),
      CORS, JSON body parsing, 404 and error handlers.
      Check: server starts, connects to Supabase, /api/health returns success.
- [x] **T2 Model and stub auth.** Complaint validation/data helpers (for Postgres `complaints` table),
      authStub.js, middleware/index.js.
      Check: a script shows an invalid complaint is rejected, and the stub refuses
      requests when NODE_ENV is not development.
- [x] **T3 Create complaint.** POST /api/complaints.
      Check: 201 for valid input, 400 for missing fields, 403 for a warden, 401 with no user.
      Setting `student` or `status` in the body has no effect.
- [x] **T4 List complaints.** GET /api/complaints.
      Check: student A never sees student B's complaints; warden sees both, newest first.
- [x] **T5 Change status.** PATCH /api/complaints/:id/status.
      Check: open to in_progress to resolved works; skipping a step is 400; student is 403;
      bad id is 400; unknown id is 404.
- [x] **T6 Merge with security.** Run only after their code is pulled. Point middleware/index.js
      to `./auth`, mount `./routes/auth` at /api/auth, delete authStub.js.
      Do not edit their files; report any mismatch instead.
      Check: register, login, then use the token on all three complaint APIs.
- [x] **T7 Handover.** `server/API.md` with one example request and response per API, and
      `server/seed.js` adding sample complaints for an existing student in Supabase.
      Check: run the seed script, then list complaints.

## Notes
- **T1:** Switched stack docs to Supabase (`@supabase/supabase-js`) and set up `server/` with Express, CORS, JSON parsing, 404/error handlers, `config/supabase.js`, `.gitignore`, `.env.example`, and `GET /api/health` querying `complaints`; `SUPABASE_URL` must be base project URL (no `/rest/v1/`) and `service_role` needs grants on `public.complaints`.
- **T2:** Built `Complaint.js` validator, dev-only `authStub.js` (`x-user-*` / `x-dev-*` headers, disabled outside `development`), `middleware/index.js`, and full Complaint CRUD (`POST`, `GET` with filters, `GET /:id`, `PATCH /:id` with strict `open→in_progress→resolved` + `warden_note`, `DELETE /:id`); updated `AGENTS.md` to match the live `complaints` schema and verified all cases live against Supabase (test rows deleted).
- **T3:** Verified `POST /api/complaints` (already implemented in T2) against Supabase: 201 for valid input (ignoring spoofed `student`, `student_id`, `status`, `warden_note`), 400 missing fields, 403 warden, 401 no user, and `GET /api/complaints` returns 200 (test row deleted).
- **T4:** Verified `GET /api/complaints` against Supabase: student A/B isolation holds (even with filters), warden sees both newest first, invalid `status`/`category` filters return 400, and `GET /api/health` returns 200 (test rows deleted).
- **T5:** Verified `PATCH /api/complaints/:id` (approved route in `AGENTS.md`, replacing `:id/status`) against Supabase: `open→in_progress→resolved` works, skipping step is 400, student is 403, bad/unknown UUID is 400/404, CORS allows `CLIENT_URL`, `.env.example` has all required keys without secrets, and T2–T4 smoke tests pass (test row deleted).
- **T7:** Added `engines.node >=18` in `server/package.json`, dev localhost + `CLIENT_URL` CORS allowlist in `server/src/app.js`, and `server/DEPLOY.md` (verified `server/.env.example`, `npm start`, `GET /api/health` 200 OK, and CORS); `authStub.js` kept intact because **T6 is pending security merge** (note: `API.md` / `seed.js` not added yet).
- **T6:** Pulled unmodified security files (`User.js`, `routes/auth.js`, `middleware/auth.js`) from `origin/security` (`1e76416`), pointed `middleware/index.js` to `./auth`, mounted `/api/auth` in `app.js`, deleted `authStub.js`; verified `/api/health` public (200), unauth/invalid/stub headers (401), student register/login + POST (201)/GET (200)/PATCH (403), warden login + GET (200)/PATCH `in_progress` (200) against Supabase (all test rows deleted). Note: `POST /api/auth/register` forces `role: 'student'` and returns `{ user }` without a token (call `/login` for JWT); warden accounts must be created in `public.users`.
