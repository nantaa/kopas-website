# Deploying Kode Pagi Studio to Supabase Cloud & Vercel

This guide deploys **Kode Pagi Studio** (`kodepagistudio`) cleanly to **Supabase** (Postgres, Auth, Storage, `pg_cron`) and **Vercel** (Next.js App Router).

---

## 1. Prerequisites

- Git repository pushed to GitHub (`https://github.com/nantaa/kopas-website.git` or your mirror), where `kodepagistudio` is either the repository root or configured as the Vercel **Root Directory**.
- A **Supabase** project (Cloud) created in your nearest region (e.g. `ap-southeast-1` Singapore).
- A **Vercel** account linked to your GitHub provider.
- Local **Supabase CLI** (`npx --yes supabase` v3+) or access to Supabase **SQL Editor**.

---

## 2. Step 1 — Set Up Supabase Production Database

### 2.1 Apply Schema Migrations (4 Files in Order)

From `kodepagistudio/`:

```powershell
# Ensure UTF-8 encoding on Windows shells before running any CLI SQL command
[Console]::InputEncoding  = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)

# Log in and link to your cloud Supabase project
npx --yes supabase login
npx --yes supabase link --project-ref <YOUR_PROJECT_REF>

# Push all SQL migrations in timestamp order:
# 1. 202611270001_initial_schema.sql          (tables, RLS policies, RPCs, storage bucket)
# 2. 202611270002_apps_pricing.sql            (ERP, Productivity, SaaS packages + finder updates)
# 3. 202611280001_schedule_and_negotiation.sql (50d/35d/40d schedule calibration + negotiation columns)
# 4. 202611280002_fix_finder_encoding.sql     (pure-ASCII chr(8211) repair for finder en-dashes)
npx --yes supabase db push
```

> **Windows Encoding Warning:** Never pipe UTF-8 `.sql` files through PowerShell `Get-Content ... | psql` without forcing UTF-8 encoding, or en-dashes (`–`) in `finder_options` will corrupt to `Rp 2â€“5M`. Prefer `supabase db push`, `psql -f <file.sql>`, or pasting directly into Supabase Dashboard **SQL Editor**.

### 2.2 Load Catalog Seed & Verify Integrity

- In Supabase Dashboard **SQL Editor**, run the contents of `supabase/seed.sql` **only** if seeding a fresh/empty catalog (do not re-run over an already populated production catalog unless resetting packages).
- **DO NOT** run `supabase/seed_demo_staging.sql` in production (it inserts synthetic traffic events).
- Verify schedule sums and integrity by running `supabase/checks/integrity.sql` in SQL Editor — it **must return `0` rows**.

### 2.3 Enable `pg_cron` Retention Cleanup (Recommended)

In Supabase Dashboard → **Database → Extensions**, enable `pg_cron`. Then re-run lines 478–498 of `supabase/migrations/202611270001_initial_schema.sql` in SQL Editor so `events` (90 days), `rate_limits` (1 day), and `quotes` (180 days) prune automatically.

### 2.4 Lock Down Auth & Create Your Admin Account

1. Go to **Authentication → Sign In / Providers → Email**:
   - Keep **Email provider** **ON**.
   - Confirmations: **ON**.
2. Go to **Authentication → Sign In / Providers** global settings:
   - Turn **Allow new users to sign up** **OFF** (prevents unauthorized public signups).
3. Go to **Authentication → URL Configuration**:
   - **Site URL**: `https://<your-project>.vercel.app` (or your custom domain)
   - **Redirect URLs**: add `https://<your-project>.vercel.app/admin` and `https://<your-project>.vercel.app/admin/login` (plus any custom domain equivalents)
4. Create your admin user in **Authentication → Users → Add user → Create new user** (e.g. `rifai.aryo@gmail.com`, check **Auto Confirm User**).
5. Copy that user's **UUID** and grant admin access in SQL Editor:

```sql
insert into public.admin_profiles (user_id)
values ('<PASTE_USER_UUID_HERE>')
on conflict (user_id) do nothing;
```

### 2.5 Collect Your Production Keys

From **Project Settings → API**:
- **Project URL** (`https://<project-ref>.supabase.co`)
- **`anon` public key**
- **`service_role` secret key** (keep strictly server-side; never mark `NEXT_PUBLIC_`)

---

## 3. Step 2 — Deploy Next.js App to Vercel

`vercel.json` is preconfigured with `"framework": "nextjs"`, `"installCommand": "pnpm install"`, and `"buildCommand": "pnpm build"`. `.nvmrc` targets Node `22`.

### 3.1 Static Assets Included in Repository

Verify these committed assets are present before deploying:
- `public/fonts/` (`SpaceGrotesk-Bold.ttf`, `PlusJakartaSans-Regular.ttf`, `PlusJakartaSans-SemiBold.ttf`, `PlusJakartaSans-Bold.ttf`) — required for client-side A4 PDF quotation export via `pdf-lib`.
- `public/kode_pagi_studio_logomark.png`, `public/kode_pagi_studio_logotype.png`, `public/kode_pagi_studio_transparent.png`, plus compressed assets in `public/brand/` (`logomark-pdf.png`, `logo-transparent-sm.png`) and `public/og-default.png` / `public/apple-touch-icon.png`.
- `public/images/packages/*.webp` (9 package illustrations).

### 3.2 Create Vercel Project & Build Settings

1. In Vercel, click **Add New → Project** and import your Git repository.
2. Confirm **Build and Output Settings**:
   - **Framework Preset**: `Next.js`
   - **Root Directory**: leave `.` if `kodepagistudio` is the repo root (`nantaa/kopas-website`), or select `kodepagistudio` if deploying from a monorepo root.
   - **Install Command**: `pnpm install` (automatically read from `vercel.json`).
   - **Build Command**: `pnpm build` (automatically read from `vercel.json`).
   - **Output Directory**: default (`.next`).
   - **Node.js Version**: `22.x` (matched by `.nvmrc` in **Settings → Build and Deployment**).
   - **Serverless Function Region**: set to Singapore (`sin1`) under **Settings → Functions** so Vercel Functions sit close to Supabase `ap-southeast-1`.

### 3.3 Add Environment Variables in Vercel

Go to **Project Settings → Environment Variables** and add all 6 keys from `.env.example`:

| Key | Value | Environment Scope |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` | Production, Preview |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `<your-supabase-anon-key>` | Production, Preview |
| `NEXT_PUBLIC_SITE_URL` | `https://<your-project>.vercel.app` (no trailing slash) | Production (set preview URL or domain as needed) |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | `6287873745650` | Production, Preview |
| `NEXT_PUBLIC_INDEXABLE` | `true` for **Production**, `false` for **Preview** | Separate per scope to keep staging previews `noindex` |
| `SUPABASE_SERVICE_ROLE_KEY` | `<your-supabase-service-role-key>` (**Secret**) | Production, Preview — never prefix with `NEXT_PUBLIC_` |

> **Important CSP / Cache Note:** `next.config.ts` computes `Content-Security-Policy` (`connect-src`, `img-src`, `font-src 'self'`) and `images.remotePatterns` from `NEXT_PUBLIC_SUPABASE_URL` at build/server startup. Trigger **Redeploy** with **Use existing Build Cache** unchecked whenever `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SITE_URL` changes.

---

## 4. Step 3 — Post-Deploy Verification Checklist

After Vercel finishes deploying:

1. **Health & DB Connectivity:** Open `https://<your-domain>/api/health` → confirm HTTP `200` and `{"status":"ok"}`.
2. **Storefront, Brand Assets & Hero:**
   - Open `/id` and `/en` → verify header logomark, footer logotype, interactive `HeroScopeBlueprint` tabs/Rush toggle, package cards, and zero broken images or console errors.
   - Open `/robots.txt` and `/sitemap.xml` → verify URLs use your live `NEXT_PUBLIC_SITE_URL`.
3. **Finder Encoding Check:**
   - Open `/en/finder`, click through question 1, and verify budget options read `Rp 2–5M` and `Rp 5–15M` (no `â€“` mojibake).
4. **Quote Persistence, Schedule, PDF Export & Negotiation:**
   - Build a quote on `/en/quote`, toggle **See the schedule** (verify segmented ribbon + milestone rows), test **Download Quotation PDF** (verify 2-page A4 download renders fonts and logomark), and click **Send via WhatsApp**.
   - Open the shared quote URL (`/en/q/<CODE>`) → verify HTTP `200`, adjust payment terms/pace in Negotiation, and confirm `PATCH /api/quotes/<CODE>` persists cleanly.
5. **Admin Security & Counter-Offers:**
   - Visit `/admin` logged out → verify redirect to `/admin/login`.
   - Sign in with your Supabase admin email → verify your test quote and negotiation fields appear in `/admin/quotes`, test CSV export (`/api/admin/quotes-csv`), and remove synthetic test rows if desired.
   - Verify public signup fails (disabled in Supabase Auth).
6. **Custom Domain (Optional):** Attach your domain in Vercel **Settings → Domains**, wait for TLS provisioning, update `NEXT_PUBLIC_SITE_URL` in Vercel **Production** env vars, update **Site URL** / **Redirect URLs** in Supabase Auth, and redeploy.
