# Production Hardening, Backup & Deployment Runbook

## 1. Pre-Deployment Checklist

1. **Provision Managed PostgreSQL** (e.g., Neon Postgres via Vercel Marketplace or managed PostgreSQL 16+) and set `DATABASE_URL` in production secrets.
2. **Generate Cryptographic Secrets:**
   ```bash
   openssl rand -base64 32   # -> SESSION_SECRET
   openssl rand -base64 32   # -> CSRF_SECRET
   ```
3. **Set Production Environment Variables:**
   - `NEXT_PUBLIC_APP_URL="https://brownsugarhotel.com"`
   - `NEXT_PUBLIC_SITE_NAME="Brown Sugar Hotel"`
   - `DATABASE_URL="postgresql://..."`
   - `SESSION_SECRET` (32+ chars, non-placeholder)
   - `CSRF_SECRET` (32+ chars, non-placeholder)
   - `ADMIN_BOOTSTRAP_EMAIL` & `ADMIN_BOOTSTRAP_PASSWORD` (16+ chars, only needed on initial boot)
4. **Replace Editorial Placeholders Before Public Launch:**
   - Add real property/room/food photography into `public/images/` and swap placeholder plates in `HeroPoster.tsx`, `RoomsSection.tsx`, and `GallerySection.tsx`.
   - Replace `[STREET ADDRESS PLACEHOLDER]`, `[+234 000 000 0000]`, `[reservations@brownsugarhotel.com]`, and the 4 `[PLACEHOLDER]` room tiers with final confirmed details.
   - If a commercial _Canela Deck_ web license is acquired, inject licensed `.woff2` files into `public/fonts/licensed/` during CI build (never commit unlicensed font binaries).

## 2. Database Backups & Restore Verification

- **Automated Daily Backup:** Schedule daily execution (cron / GitHub Actions / Vercel Schedules) of:
  ```bash
  npm run db:backup
  ```
  `scripts/db-backup.mjs` executes `pg_dump --format=custom --compress=9`, generates a `.sha256` integrity checksum sidecar, and prunes archives older than `BACKUP_RETENTION_DAYS` (default 30 days). Upload archives to encrypted off-site object storage (S3 / R2 / Private Blob).
- **Quarterly Restore Drill:**
  ```bash
  sha256sum -c brownsugar-<timestamp>.dump.sha256
  pg_restore --clean --if-exists --no-owner --dbname="$STAGING_DATABASE_URL" brownsugar-<timestamp>.dump
  ```

## 3. Monitoring & Real-Device Performance Gates

- **Uptime & DB Readiness Probe:** Poll `GET /api/health` every 60 seconds; alert on any non-200 status or latency > 1,500ms.
- **Core Web Vitals Telemetry:** `WebVitalsReporter` posts same-origin `LCP` and `CLS` metrics to `POST /api/vitals` (structured JSON logs, zero third-party CSP holes, zero PII).
- **Real-Device Verification (Mid-Range Android on 4G):**
  - Target: `LCP < 2.5s`, `CLS = 0`, `INP < 200ms`.
  - Confirm `Save-Data: on` and `prefers-reduced-motion: reduce` serve the static poster immediately with 0 bytes downloaded from the lazy 3D chunk.
  - Run `npm run check:budgets` in CI to enforce the hard JS and 3D asset caps.
