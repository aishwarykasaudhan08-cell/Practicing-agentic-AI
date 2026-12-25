# Dormdesk — Hostel Complaint Tracker

A full-stack hostel maintenance and complaint tracker with a **React + TypeScript + Vite + Tailwind CSS** frontend (`src/`) and an **Express + Supabase Postgres + JWT** backend (`server/`).

> **Note:** The active frontend is the root React app (`src/`). The legacy `frontend/` directory is kept for reference only and does not support JWT authentication (`POST /api/auth/login`).

## Quick start

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env   # fill in SUPABASE_URL, SUPABASE_SECRET_KEY, JWT_SECRET
npm install
npm start              # http://localhost:5000
```

See [server/DEPLOY.md](server/DEPLOY.md) for deployment settings and Postgres `service_role` grant requirements.

### 2. Frontend (root)
```bash
cp .env.example .env   # optional: set VITE_API_BASE_URL for production
npm install
npm run dev            # http://localhost:5173
```

You can also explore the UI without running a backend using **Student demo** or **Warden demo** on the sign-in screen.

## Authentication

- `POST /api/auth/register` — registers a new **student** account (passwords 8–72 bytes; any supplied `role` is ignored for security).
- `POST /api/auth/login` — returns `{ token, user }` (HS256 JWT, 1-day expiry).
- Protected endpoints require `Authorization: Bearer <token>`.

### Creating a warden account
Self-registration always assigns `role = 'student'`. To create or promote a warden, update the row directly in Supabase Postgres:

```sql
UPDATE public.users
SET role = 'warden'
WHERE email = 'warden@example.com';
```

## Complaint API endpoints

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Verifies Supabase connection via `complaints` table |
| `POST` | `/api/complaints` | Student | `title`, `description` (5–500 chars), `category`, `hostel_block`, `room_number` |
| `GET` | `/api/complaints` | Student / Warden | Optional `?status=&category=&hostel_block=`; newest first |
| `GET` | `/api/complaints/:id` | Owner / Warden | UUID validated |
| `PATCH` | `/api/complaints/:id` | Warden | `status` (`open → in_progress → resolved`) and/or `warden_note` |
| `DELETE` | `/api/complaints/:id` | Owner (while `open`) / Warden | Returns `{ id }` |

**Categories:** `electrical`, `plumbing`, `cleaning`, `internet`, `other`.  
**Hostel blocks:** supports `A`–`D`, MMMUT Bhawan names, or any custom block name.  
**Response shape:** `{ "success": true, "data": ... }` / `{ "success": false, "message": "..." }`.
