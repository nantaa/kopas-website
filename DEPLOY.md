# Deploying Kode Pagi Studio to Supabase Cloud & Netlify

This guide deploys **Kode Pagi Studio** (`kodepagistudio`) cleanly to **Supabase** (Postgres, Auth, Storage, `pg_cron`) and **Netlify** (Next.js App Router).

---

## 1. Prerequisites

- Git repository pushed to GitHub / GitLab / Bitbucket (`kodepagistudio` as root or base directory).
- A **Supabase** project (Cloud) created in your nearest region (e.g. `ap-southeast-1` Singapore).
- A **Netlify** account linked to your Git provider.
- Local **Supabase CLI** (`npx --yes supabase` v3+) or access to Supabase SQL Editor.

---

## 2. Step 1 — Set Up Supabase Production Database

### 2.1 Apply Schema & Catalog Seed

From `kodepagistudio/`:

```powershell
# Log in and link to your cloud Supabase project
npx --yes supabase login
npx --yes supabase link --project-ref <YOUR_PROJECT_REF>

# Push all SQL migrations (schema, RLS policies, RPCs, storage bucket)
npx --yes supabase db push
```

Next, load **only** the production catalog seed `supabase/seed.sql` via Supabase Dashboard **SQL Editor** (or `psql`):
- Run the full contents of `supabase/seed.sql`.
- **DO NOT** run `supabase/seed_demo_staging.sql` in production (it inserts synthetic traffic events).
- Verify integrity by running `supabase/checks/integrity.sql` — it **must return `0` rows**.

### 2.2 Enable `pg_cron` Retention Cleanup (Optional Recommended)

In Supabase Dashboard → **Database → Extensions**, enable `pg_cron`. Then re-run lines 478–498 of `supabase/migrations/202611270001_initial_schema.sql` in SQL Editor so `events` (90 days), `rate_limits` (1 day), and `quotes` (180 days) prune automatically.

### 2.3 Lock Down Auth & Create Your Admin Account

1. Go to **Authentication → Sign In / Providers → Email**:
   - Keep **Email provider** **ON**.
   - Confirmations: **ON**.
2. Go to **Authentication → Sign In / Providers** global settings:
   - Turn **Allow new users to sign up** **OFF** (prevents unauthorized public signups).
3. Go to **Authentication → URL Configuration**:
   - **Site URL**: `https://<your-domain-or-site>.netlify.app`
   - **Redirect URLs**: add `https://<your-domain-or-site>.netlify.app/admin` and `https://<your-domain-or-site>.netlify.app/admin/login`
4. Create your admin user in **Authentication → Users → Add user → Create new user** (e.g. `rifai.aryo@gmail.com`, check **Auto Confirm User**).
5. Copy that user's **UUID** and grant admin access in SQL Editor:

```sql
insert into public.admin_profiles (user_id)
values ('<PASTE_USER_UUID_HERE>')
on conflict (user_id) do nothing;
```

### 2.4 Collect Your Production Keys

From **Project Settings → API**:
- **Project URL** (`https://<project-ref>.supabase.co`)
- **`anon` public key**
- **`service_role` secret key** (keep strictly server-side; never mark `NEXT_PUBLIC_`)

---

## 3. Step 2 — Deploy Next.js App to Netlify

`netlify.toml` is already configured with Node `22`, `pnpm build`, and `SECRETS_SCAN_OMIT_KEYS` for public `NEXT_PUBLIC_*` variables.

### 3.1 Create Netlify Site & Build Settings

1. In Netlify, choose **Add new site → Import an existing project**.
2. Set:
   - **Base directory**: `kodepagistudio` (if deploying from a monorepo root; leave blank if `kodepagistudio` is repo root).
   - **Build command**: `pnpm build` (read automatically from `netlify.toml`).
   - **Publish directory**: leave default for Netlify Next.js runtime (`.next`).
   - **Package manager / Node**: Node `22` (`.nvmrc` & `netlify.toml` enforce `22`).

### 3.2 Add Environment Variables in Netlify

Go to **Site configuration → Environment variables** and add all 6 keys from `.env.example` (scope: **Builds** and **Functions**):

| Key | Value | Scope Note |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` | Public (used by browser + CSP header in `next.config.ts`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `<your-supabase-anon-key>` | Public |
| `NEXT_PUBLIC_SITE_URL` | `https://<your-domain-or-site>.netlify.app` | No trailing slash; drives canonical URLs, `robots.txt`, `sitemap.xml`, and API `Origin` check |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | `6287873745650` | Digits only (`wa.me/<digits>`) |
| `NEXT_PUBLIC_INDEXABLE` | `true` | Use `false` on preview/staging branches to output `Disallow: /` |
| `SUPABASE_SERVICE_ROLE_KEY` | `<your-supabase-service-role-key>` | **Secret** — never prefix with `NEXT_PUBLIC_` |

> **Important CSP / Image Note:** `next.config.ts` computes `Content-Security-Policy` (`connect-src`, `img-src`) and `images.remotePatterns` from `NEXT_PUBLIC_SUPABASE_URL` at build/server startup. Always trigger **Clear cache and deploy site** if you change `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SITE_URL`.

---

## 4. Step 3 — Post-Deploy Verification Checklist

After Netlify finishes deploying:

1. **Health endpoint:** Open `https://<your-domain>/api/health` → confirm HTTP `200` and `{"status":"ok"}`.
2. **Storefront & SEO:**
   - Open `/id` and `/en` → verify logo, fonts, package cards, and images load with zero console errors.
   - Open `/robots.txt` and `/sitemap.xml` → verify URLs use your live `NEXT_PUBLIC_SITE_URL` (never `.example`).
3. **Quote Persistence & WhatsApp:**
   - Build a quote on `/id/quote`, click **Send via WhatsApp**, copy the share link (`/id/q/<CODE>`), and confirm `/id/q/<CODE>` loads with HTTP `200`.
4. **Admin Security & Access:**
   - Visit `/admin` logged out → verify redirect to `/admin/login`.
   - Sign in with your Supabase admin email → verify your test quote appears in `/admin/quotes`, then change status / delete test row if desired.
   - Verify public signup fails (disabled in Supabase Auth).
5. **Custom Domain (Optional):** Attach your domain in Netlify **Domain management**, enable HTTPS, update `NEXT_PUBLIC_SITE_URL` in Netlify, update **Site URL** / **Redirect URLs** in Supabase Auth, and redeploy.

