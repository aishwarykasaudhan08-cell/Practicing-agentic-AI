# Dormdesk — Hostel Complaint Tracker (Frontend)

A clean, restrained, architectural frontend for the **Hostel Complaint Tracker**, built with **React**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **React Bits** (`@react-bits` shadcn registry), and **Recharts**.

## Installed React Bits Components

Configured via [`components.json`](components.json) (`@react-bits` registry):

- `src/components/BlurText.tsx` — subtle word focus reveal for page headers
- `src/components/FadeContent.tsx` — gentle fade/stagger transitions for sections
- `src/components/SpotlightCard.tsx` — quiet mouse-tracking border highlight on overview KPIs
- `src/components/CountUp.tsx` — smooth tabular numeric counters

## Backend API Integration

All 6 endpoints are wired in [`src/services/api.ts`](src/services/api.ts):

| Endpoint | Method | Role |
| --- | --- | --- |
| `/api/health` | `GET` | Health check (latency + status in **API & Auth** modal) |
| `/api/complaints` | `POST` | Student creates a complaint (`title`, `description`, `category`, `hostel_block`, `room_number`) |
| `/api/complaints` | `GET` | List complaints with `?status=&category=&hostel_block=` filters |
| `/api/complaints/:id` | `GET` | Fetch single complaint details |
| `/api/complaints/:id` | `PATCH` | Warden updates `status` (`open` \| `in_progress` \| `resolved`) & `warden_note` |
| `/api/complaints/:id` | `DELETE` | Owning student (while `open`) or Warden |

### Configuration

Copy `.env.example` to `.env` and set your backend URL once deployed:

```env
VITE_API_BASE_URL=http://localhost:5000
```

You can also switch `BASE_URL`, test `/api/health`, switch between **Dev headers** (`x-user-id`, `x-user-role`) and **Bearer JWT** (`Authorization: Bearer <token>` from `/api/auth/login`), or toggle offline demo fallback inside the in-app **API & Auth** dialog.

### API Contract Rules

- **Envelope**: Unwraps `{ "success": true, "data": ... }` and surfaces `{ "success": false, "message": "..." }`.
- **Categories**: Exact lowercase enum (`electrical`, `plumbing`, `cleaning`, `internet`, `other`).
- **Status transitions**: Strictly forward-only (`open` → `in_progress` → `resolved`); skipping or reversing is prevented in the UI.
- **Description length**: Enforced `5–500` characters (`minLength={5}`, `maxLength={500}`).

## Running Locally

```bash
npm install
npm run dev
```

On Windows PowerShell (if script execution is restricted), use `npm.cmd run dev`.
