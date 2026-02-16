# OpsFlow MVP (Asana Replacement + Internal CRM)

Single-tenant MVP web app for Publishers, Ad Ops, and Sales with a notification-first workflow.

## Stack
- Next.js (App Router) + TypeScript
- Prisma + PostgreSQL
- NextAuth (credentials)
- TailwindCSS
- SSE for real-time in-app notifications
- SMTP (Nodemailer) for email notifications

## Implemented Modules
- Project management: projects, sections, tasks, comments, activity log
- Offers + KPI system: CPI/CPE support, margin calculations, threshold alerting
- CRM: leads Kanban/list view and lead-to-project conversion endpoint
- Notification system:
  - In-app notification center with unread count
  - Real-time updates over SSE (`/api/notifications/stream`)
  - Email notifications (immediate + digest mode)
  - Trigger coverage:
    - `@mentions` (task descriptions + comments)
    - task assignee/contributor adds
    - project owner visibility for task updates
    - task status/due-date updates
    - offer KPI margin threshold drops
    - offer status changes
  - Recipient dedupe + event dedupe (`notifications.dedupeKey` unique)

## Data Model
Prisma schema includes required tables:
- `users`
- `teams`
- `team_members`
- `projects`
- `project_owners`
- `project_members`
- `sections`
- `tasks`
- `task_assignees`
- `task_contributors`
- `comments`
- `offers`
- `offer_events`
- `offer_kpis`
- `leads`
- `notifications`
- `notification_preferences`
- `activity_log`

## Local Setup
1. Copy env file:
```bash
cp .env.example .env
```

2. Start Postgres + app (Docker):
```bash
docker compose up --build
```

3. Or run app locally:
```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

4. Login with seeded admin:
- Email: `admin@opsflow.local`
- Password: `Password123!`

## Seed Data
`prisma/seed.ts` creates:
- Teams: Publishers, Ad Ops, Sales
- Users for Admin/Manager/Member roles
- Sample advertiser project
- Sample tasks/comments with mentions
- Sample offer + KPI
- Sample leads
- Notification preferences

## KPI + Business Logic
- KPI calculations in `/app/lib/kpi.ts`:
  - CTR, CVR, Margin, Margin %, eCPI, eCPA, ARPU
- CPE event totals:
  - Sum of event-level revenue/payout and margin
- Thresholds from env:
  - `MARGIN_ALERT_THRESHOLD` default `20`
  - `MARGIN_TARGET_THRESHOLD` default `30`
- Offer margin below threshold triggers alerts to:
  - Offer owner
  - Project owners
  - Ad Ops members

## Notification Preferences
API: `/api/notification-preferences`
- `IMMEDIATE` (default): send email per event
- `DAILY_DIGEST`: digest email by configured UTC hour

Digest worker script:
```bash
npx ts-node scripts/send-digest.ts
```
Run via cron/scheduler hourly in production.

## CSV KPI Import
```bash
npx ts-node scripts/import-kpi-csv.ts ./kpis.csv
```
Expected headers:
- `offerId,date,clicks,installs,conversions,advertiserRevenue,publisherPayout`

## Tests
```bash
npm run test
```
Included:
- Margin/KPI calculations
- Notification recipient dedupe behavior

## Production Notes
- Build/start:
```bash
npm run build
npm run start
```
- Required infrastructure:
  - PostgreSQL
  - SMTP provider (or Resend-compatible SMTP)
  - Scheduler for `scripts/send-digest.ts`
- For horizontal scale real-time notifications, replace in-memory SSE pub/sub with Redis-backed pub/sub or managed realtime service.

## Implementation Order Mapping
1. Database schema: complete (`prisma/schema.prisma`)
2. Auth: complete (`NextAuth` credentials)
3. Projects + Tasks + Comments + Notifications: complete MVP APIs/UI
4. Offers + KPI engine: complete MVP
5. CRM: complete MVP
6. UI polish: clean minimal UI included
7. Tests: core KPI + dedupe tests included
