# CoreSupport CRM — Go-Live Setup Guide

Follow these steps in order to connect the app to Supabase and launch for your team.

---

## Step 1: Create Supabase project (5 min)

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) and sign in
2. Click **New project**
3. Choose a name (e.g. `coresupport-crm`), set a database password, pick **US East** region
4. Wait for the project to finish provisioning

---

## Step 2: Run database migration (2 min)

1. In Supabase Dashboard → **SQL Editor** → **New query**
2. Open [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) from this project
3. Copy the entire file and paste into the SQL Editor
4. Click **Run**
5. You should see “Success. No rows returned”

---

## Step 3: Configure environment (2 min)

1. In Supabase Dashboard → **Project Settings** → **API**
2. Copy:
   - **Project URL**
   - **anon public** key
   - **service_role** key (keep this secret)

3. Edit `web/.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

4. Verify connection:

```bash
cd web
npm run setup:check
```

All checks should pass.

---

## Step 4: Create team accounts (3 min)

This creates all 12 team members from your spreadsheet Admin sheet with real emails:

```bash
npm run setup:team
```

Default password: `CoreSupport2026!`  
Override with: `DEFAULT_TEAM_PASSWORD=YourPassword npm run setup:team`

**Admins:** Gary Mankowitz, Paul Simon  
**Agents:** All others (Maureen Engle, Derek Perez, etc.)

Share each person their email + password. They should change password after first login (via Supabase Dashboard → Auth → Users if needed).

---

## Step 5: Import spreadsheet data (1 min)

```bash
npm run import:spreadsheet
```

Imports real deals, contacts, and tasks from `PEERCRM_ Master.xlsx` (skips EXAMPLE rows).

Or run both steps 4 + 5 together:

```bash
npm run setup:all
```

---

## Step 6: Run locally and test (2 min)

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

Test login with an admin account:
- Email: `cspeersolutions@gmail.com`
- Password: `CoreSupport2026!` (or your custom password)

Verify:
- [ ] Dashboard loads with pipeline stats
- [ ] Deals list and Kanban work
- [ ] Contacts, Tasks, Calendar, Leads pages load
- [ ] Admin panel visible for admin users
- [ ] Mobile: bottom nav appears on narrow screen

---

## Step 7: Deploy to Vercel (10 min)

### A. Push to GitHub

```bash
cd C:\Users\KS1Tuning\CoreCrm
git init
git add .
git commit -m "CoreSupport Peer Solutions CRM"
```

Create a repo on GitHub and push (or use GitHub Desktop).

### B. Deploy on Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repository
3. Set **Root Directory** to `web`
4. Add environment variables (same as `.env.local`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
5. Click **Deploy**

### C. Configure Supabase for production URL

In Supabase Dashboard → **Authentication** → **URL Configuration**:

- **Site URL:** `https://your-app.vercel.app`
- **Redirect URLs:** add `https://your-app.vercel.app/**`

---

## Step 8: Install as mobile app (PWA)

On each team member's phone:

1. Open the deployed URL in Safari (iOS) or Chrome (Android)
2. **iOS:** Share → Add to Home Screen
3. **Android:** Menu → Install app / Add to Home Screen

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `setup:check` fails on tables | Re-run migration SQL in Supabase |
| Login fails | Confirm user exists in Supabase Auth; check email/password |
| Maintenance mode blocks login | Sign in as admin, or disable in Admin panel / SQL: `UPDATE system_settings SET maintenance_mode = false` |
| Import finds no profiles | Run `npm run setup:team` first |
| Blank page after deploy | Check Vercel env vars; confirm Supabase URL in redirect settings |
| Onboarding emails "sent" but never arrive | Supabase's built-in email is rate-limited (~3-4/hr) and low-deliverability. Set `RESEND_API_KEY` + `RESEND_FROM_EMAIL` (verified domain at resend.com/domains) in Vercel env, or configure custom SMTP in Supabase → Authentication → SMTP. Until then, use the "Copy link" button on the success toast to share the onboarding link manually |

---

## Quick reference

| Command | Purpose |
|---------|---------|
| `npm run dev` | Local development |
| `npm run setup:check` | Verify Supabase connection |
| `npm run setup:team` | Create 12 team user accounts |
| `npm run import:spreadsheet` | Import Excel data |
| `npm run setup:all` | Team + import in one step |
| `npm run build` | Production build test |

---

## Support contacts (from spreadsheet)

| Name | Email | Role |
|------|-------|------|
| Gary Mankowitz | cspeersolutions@gmail.com | Admin |
| Paul Simon | pauljsimon29@gmail.com | Admin |
| Maureen Engle | maureenengle2000@gmail.com | Agent |
| Derek Perez | derekperez@live.com | Agent |
| John Ellis | jellisncins@gmail.com | Agent |
| *(+ 7 more agents)* | See Admin sheet | Agent |
