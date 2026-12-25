# Deployment Guide (Backend)

Deploy the Express + Supabase backend from this directory.

## Service settings
- **Root directory:** `server`
- **Build command:** `npm install`
- **Start command:** `npm start`
- **Health check path:** `/api/health`
- **Node version:** `>=18` (configured in `package.json` `engines`)

## Required environment variables
Set these in your hosting dashboard (never commit real secrets or `.env`):

| Variable | Value / Notes |
| --- | --- |
| `PORT` | Optional (server binds to `process.env.PORT \|\| 5000`; most hosts inject this automatically) |
| `NODE_ENV` | Set to `production` (disables the development-only `authStub.js`) |
| `SUPABASE_URL` | Supabase project base URL (`https://<project-ref>.supabase.co`, **without** `/rest/v1/`) |
| `SUPABASE_SECRET_KEY` | Supabase server secret / `service_role` key |
| `JWT_SECRET` | Strong random secret used by the security member's auth module |
| `CLIENT_URL` | Deployed frontend origin for CORS (comma-separated if multiple) |

## Database prerequisites
- The `public.complaints` table must exist in Supabase Postgres.
- Ensure `service_role` has privileges on `public.complaints`:
  ```sql
  GRANT SELECT, INSERT, UPDATE, DELETE ON public.complaints TO service_role;
  GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;
  ```

## Pending before production launch
- **T6 (Security Merge)** is still pending: once the security member pushes `src/models/User.js`, `src/routes/auth.js`, and `src/middleware/auth.js`, replace `authStub.js` in `src/middleware/index.js` and mount `/api/auth` before deploying to production.
