# CoreSupport Peer Solutions CRM

Professional, mobile-friendly web CRM built from the PEERCRM spreadsheet data model.

## Stack

- **Next.js 16** (App Router) + TypeScript
- **Tailwind CSS** + shadcn/ui
- **Supabase** (PostgreSQL, Auth, RLS)
- **PWA** — installable on iOS/Android/desktop

## Features

- Dashboard with pipeline metrics
- Deals (list + Kanban pipeline)
- Contacts directory with tap-to-call/email on mobile
- Team tasks (Team To-Do)
- Calendar with month/week/day views
- Leads inbox with convert-to-deal
- Admin panel (team, maintenance mode, export)
- Role-based access (admin vs agent)
- Spreadsheet import script

## Setup

**Full go-live guide:** see [`SETUP.md`](SETUP.md) for step-by-step Supabase + Vercel instructions.

Quick start:

1. Create a project at [supabase.com](https://supabase.com)
2. Run the SQL in [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) in the SQL Editor
3. Copy your project URL and anon key

### 2. Environment

```bash
cd web
cp .env.example .env.local
```

Set:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Install & run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 4. Create first admin

In Supabase Dashboard → Authentication → Users, create a user. Then in SQL Editor:

```sql
UPDATE profiles
SET role = 'admin', licensed = true, status = 'active'
WHERE email = 'your@email.com';
```

### 5. Import spreadsheet data (optional)

```bash
npm run import:spreadsheet
```

Imports real rows from `../PEERCRM_ Master.xlsx` (skips EXAMPLE rows).

## Deploy (Vercel + Supabase)

1. Push `web/` to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Set root directory to `web`
4. Add environment variables from `.env.local`
5. Deploy

Supabase handles database hosting; Vercel hosts the app with HTTPS and auto-deploys.

## Mobile / PWA

- Open the app in Safari (iOS) or Chrome (Android)
- Use **Add to Home Screen** / **Install app**
- Bottom navigation on mobile; sidebar on desktop

## Project structure

```
web/
├── src/app/(auth)/login/     # Login
├── src/app/(dashboard)/      # CRM modules
├── src/components/           # UI + domain components
├── src/lib/actions/          # Server actions
├── src/lib/supabase/         # Supabase clients
├── supabase/migrations/      # Database schema + RLS
├── scripts/import-spreadsheet.mjs
└── public/manifest.json      # PWA manifest
```

## Reference

Original requirements: [`../PEERCRM_ Master.xlsx`](../PEERCRM_%20Master.xlsx)

Data model mapping: [`docs/data-model.md`](docs/data-model.md)
