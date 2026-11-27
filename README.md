# Kode Pagi Studio — Service Packages & Storefront

Fixed-price Indonesian & English (`id` / `en`) storefront for websites, brand kits, ERP systems, team productivity trackers, and custom SaaS platforms. Includes an interactive quote builder, WhatsApp checkout, 3-question package finder, CSS-grid project timeline, and privacy-first funnel analytics.

## Brand Assets & Logo

Logo files live in `public/brand/logo.svg` (`BrandLogo` detects custom `.svg`/`.png`/`.webp` automatically).

## Tech Stack

- **Framework:** Next.js 16 App Router + TypeScript
- **Styling:** Tailwind CSS v4 + `Space Grotesk` & `Plus Jakarta Sans` (`60 / 30 / 10` palette)
- **i18n:** `next-intl` (`/id` default, `/en` toggle keeping route + query params)
- **Backend:** Supabase (Postgres, Auth, Storage, `pg_cron`) + Zod validation
- **Tests:** Vitest + Testing Library + Playwright + `@axe-core/playwright`

## Local Setup

1. Install Node `22+`, `pnpm`, Docker Desktop, and the Supabase CLI.
2. Run `pnpm install`.
3. Copy `.env.example` to `.env.local` and paste Supabase keys after `pnpm db:start`.
4. Run `pnpm db:reset` to apply migrations and `supabase/seed.sql`.
5. Run `pnpm dev`.

## Verification Commands

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm build`
- `pnpm test:e2e`

