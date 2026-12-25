# Backend tasks

Do them in order. One task per prompt. Rules are in `AGENTS.md`.

- [ ] **T1 Setup.** `server/` with package.json (all listed packages, start and dev scripts),
      .env.example, .gitignore (node_modules, .env), app.js, server.js, config/db.js,
      GET /api/health, CORS, JSON body parsing, 404 and error handlers.
      Check: server starts, connects to MongoDB, /api/health returns success.
- [ ] **T2 Model and stub auth.** Complaint model, authStub.js, middleware/index.js.
      Check: a script shows an invalid complaint is rejected, and the stub refuses
      requests when NODE_ENV is not development.
- [ ] **T3 Create complaint.** POST /api/complaints.
      Check: 201 for valid input, 400 for missing fields, 403 for a warden, 401 with no user.
      Setting `student` or `status` in the body has no effect.
- [ ] **T4 List complaints.** GET /api/complaints.
      Check: student A never sees student B's complaints; warden sees both, newest first.
- [ ] **T5 Change status.** PATCH /api/complaints/:id/status.
      Check: open to in_progress to resolved works; skipping a step is 400; student is 403;
      bad id is 400; unknown id is 404.
- [ ] **T6 Merge with security.** Run only after their code is pulled. Point middleware/index.js
      to `./auth`, mount `./routes/auth` at /api/auth, delete authStub.js.
      Do not edit their files; report any mismatch instead.
      Check: register, login, then use the token on all three complaint APIs.
- [ ] **T7 Handover.** `server/API.md` with one example request and response per API, and
      `server/seed.js` adding sample complaints for an existing student.
      Check: run the seed script, then list complaints.

## Notes
(One line per finished task: what was done, anything the team must know.)
