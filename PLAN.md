# Kode Pagi Studio Mini Store — Implementation Plan

> Folder created at `D:\Document Backup\website-aryo\porto-sell\kodepagistudio\`
> Place logo files in `D:\Document Backup\website-aryo\porto-sell\kodepagistudio\public\brand\` (`logo.svg` or `logo.png`) when ready.

**Architecture & Brand Fit Score:** `9 / 10`  
The v3 specification (`kodestudio-ministore-plan (1).md`) supplies portable architecture, Postgres rate limiting, single-source-of-truth timeline/pricing logic, and privacy-first analytics. This plan aligns every detail to **Kode Pagi Studio** with `Space Grotesk` + `Plus Jakarta Sans` (zero `Inter`), your `60 / 30 / 10` palette with near-identical WCAG AA alternatives, and Docker Desktop installed on `D:\App\Docker`.

---

## 1. Local Environment & Docker (`D:\App`)

| Check | Status | Action |
|---|---|---|
| Target folder | Created | `D:\Document Backup\website-aryo\porto-sell\kodepagistudio\` + `public\brand\` ready |
| Disk space | `C: 11 GB`, `D: 52 GB` | Install binaries to `D:\App\Docker` and WSL2 images to `D:\App\DockerData` so `C:` does not fill up |
| Node.js & `pnpm` | `v24.11.1`, `pnpm` ready | Set `.nvmrc` to `22` (or `22`/`24` parity across hosts) |
| Supabase CLI & WSL2 | `supabase 3.4.0`, `WSL 2 Ubuntu` ready | Ready for `pnpm db:start` once Docker Desktop finishes UAC install & daemon boot |
| Sibling folder | `porto-sell\kodestudio\` | Separate Nuxt 3 + Three.js project (`tech_guide.md`); isolated and untouched |

**Docker Install Command (Administrator UAC required):**
```powershell
Start-Process -FilePath "D:\App\DockerDesktopInstaller.exe" -Verb RunAs -Wait -ArgumentList 'install --quiet --accept-license --installation-dir="D:\App\Docker" --wsl-default-data-root="D:\App\DockerData"'
```

---

## 2. Kode Pagi Studio Brand System (Overrides `.md` Section 19.5–19.6)

### Typography (Zero `Inter`)
- **Display Font (`--font-display`)**: `Space Grotesk` (`next/font/google`, weights `500`, `700`, `swap`, Latin subset) for hero headlines, section titles, package names, and `tabular-nums` prices.
- **UI & Body Font (`--font-sans`)**: `Plus Jakarta Sans` (`next/font/google`, weights `400`, `500`, `600`, `700`, `swap`, Latin subset) for copy, form controls, navigation, and long-form schedule/FAQ reading.

### Color Architecture (`60 / 30 / 10` + Near-Identical WCAG AA Twins)
All tokens live in `app/globals.css` with verified `>= 4.5:1` contrast (measured):

| Role (`60/30/10`) | Token | Hex | Contrast Verified / Usage |
|---|---|---|---|
| **60% Neutral Canvas** | `--color-bg` | `#FFFFFF` | Primary page canvas |
| **60% Neutral Canvas** | `--color-bg-warm` | `#FDE8D3` | Warm Cream hero backdrop, finder header, highlight cards |
| **60% Neutral Canvas** | `--color-surface` | `#FFF6EC` | Soft cream tint for resting cards & summary hover flashes |
| **30% Structural** | `--color-ink` | `#172536` | Deep Slate primary headings, copy, CTA labels (`15.51:1` White, `13.04:1` Cream) |
| **30% Structural** | `--color-border` | `#7F8287` | Spark Grey 1px structural borders & dividers (never body text: `3.24:1` Cream) |
| **30% Structural** | `--color-ink-muted` | `#575B61` | Near-identical darker Spark Grey for body metadata (`6.83:1` White, `5.74:1` Cream) |
| **10% Active Accent** | `--color-cta` | `#FD9653` | Sunrise Orange single filled primary CTA button with `#172536` ink (`7.14:1` AAA) |
| **10% Active Accent** | `--color-cta-hover` | `#FC853A` | Hover shift for primary CTA (`6.32:1` AAA with `#172536` ink) |
| **10% Active Accent** | `--color-blue` | `#3F78D4` | Morning Blue active ring, timeline bar fill, decorative indicator |
| **10% Active Accent** | `--color-blue-link` | `#346AC2` | Royal Morning Blue interactive links on White (`5.27:1` AA) |
| **10% Active Accent** | `--color-blue-warm` | `#2958A8` | Deep Morning Blue links on Warm Cream (`5.78:1` AA) |
| **10% Active Accent** | `--color-terracotta` | `#BD3E22` | Terracotta rush tags, urgent callouts, validation errors (`5.42:1` White, `4.56:1` Cream) |

---

## 3. Target Folder Architecture (`porto-sell/kodepagistudio/`)

- **Brand Keys**: Brand name **`Kode Pagi Studio`**, storage keys `kps_consent` / `kps_session`, `[DEMO]` WhatsApp prefix, and footer demo notice (`Toko demo. Layanan dan harga fiktif.` / `Demo store. Fictional services and prices.`).
- **Logo Integration (`public/brand/`)**: `BrandLogo` component renders `/brand/logo.svg` (or `.png` once dropped into `porto-sell/kodepagistudio/public/brand/`) alongside a crisp `Space Grotesk` wordmark fallback before any logo file exists.
- **Routes**: `/[locale]` (`id` default, `en`), `/packages`, `/packages/[slug]`, `/quote` (`<= 3` clicks Home → WhatsApp), `/finder`, `/q/[code]` (`noindex`, 30-day expiry), `/legal`, `/admin/*` (`proxy.ts` + server `is_admin()`).
- **APIs & DB**: `POST /api/quotes` (server recompute, `requestId` idempotency, Postgres rate limit), `POST /api/events` (post-consent batched telemetry), `GET /api/health` (`select 1`), 12 Supabase Postgres tables with full RLS + `pg_cron` retention cleanup.

---

## 4. TDD Build Order (7 Core Phases + 1 Stretch Phase)

1. **Phase 1 — Foundation & DB**: Next.js 16 + TypeScript + Tailwind v4 + shadcn/ui + `next-intl` + Zod env + Supabase migrations/RLS/RPCS + `seed.sql` + `GET /api/health` + Vitest/Playwright harness.
2. **Phase 2 — Brand System & Catalog**: `Space Grotesk` + `Plus Jakarta Sans` + 60/30/10 CSS tokens + `BrandLogo`, Header/Footer/ConsentBanner, Home (`<= 8` word headline, `1` primary CTA per screen), Packages, Package Detail, Legal, Error/404, `id`/`en` JSON key parity test.
3. **Phase 3 — Pure Logic, Timeline & Quote Builder**: Strict TDD tests first for `timeline.ts`, `pricing.ts`, `whatsapp.ts`, `quote-code.ts`, `schemas.ts`; `POST /api/quotes`; URL-synced `QuoteBuilder`, sticky `MobileSummaryBar`, same-tab WhatsApp launch with text-only fallback, `/q/[code]`.
4. **Phase 4 — Package Finder**: TDD suite for `finder.ts` (`budget_max` -3, `days_max` -2, negative-score fallback) + `FinderStepper` auto-advance & focus handoff.
5. **Phase 5 — Privacy Tracking**: GPC-aware `ConsentBanner`, `Tracker` batching, `POST /api/events`, consent withdrawal.
6. **Phase 6 — Admin & Funnel Analytics**: Auth + `proxy.ts` + `is_admin()`, side-by-side `id`/`en` Package/Step/Add-on CRUD (`sum(steps) == base_days`), Quote status/note server action, 6 UTC+7 Recharts dashboard panels + accessible summary tables, staging demo seed.
7. **Phase 7 — E2E, Accessibility & Dual Host**: Playwright flows (`<= 3` clicks Home → WhatsApp, `360px` layout, double-submit dedup), `axe-core` WCAG AA check, RLS security tests, `vercel.json` + `netlify.toml` (`SECRETS_SCAN_OMIT_KEYS` + secondary `noindex`).
8. **Phase 8 — Stretch**: Shared quote print stylesheet, comparison table, dark mode, rule-based lead score, CSV export, login Turnstile CAPTCHA.
