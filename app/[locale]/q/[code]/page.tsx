import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatIDR } from "@/lib/pricing";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { quoteCodeSchema } from "@/lib/schemas";
import TimelineBar from "@/components/timeline/TimelineBar";
import type { ComputedTimelineStep } from "@/lib/timeline";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

interface SharedQuoteRow {
  code: string;
  package_snapshot: {
    slug: string;
    name_id: string;
    name_en: string;
    base_price: number;
  };
  addons_snapshot: {
    slug: string;
    name_id: string;
    name_en: string;
    price: number;
  }[];
  timeline_snapshot: {
    step_key: ComputedTimelineStep["step_key"];
    label_id: string;
    label_en: string;
    days: number;
    addedDays: number;
  }[];
  rush: boolean;
  rush_fee: number;
  total: number;
  delivery_days: number;
  expires_at: string;
}

async function fetchSharedQuote(code: string): Promise<{
  quoteRow: SharedQuoteRow | null;
  isExpired: boolean;
}> {
  try {
    const admin = createAdminSupabaseClient();
    const { data } = await admin.from("quotes").select("*").eq("code", code).maybeSingle();
    if (!data) return { quoteRow: null, isExpired: false };
    const row = data as SharedQuoteRow;
    const isExpired = new Date(row.expires_at).getTime() < Date.now();
    return { quoteRow: row, isExpired };
  } catch {
    return { quoteRow: null, isExpired: false };
  }
}

export default async function SharedQuotePage({
  params,
}: {
  params: Promise<{ locale: string; code: string }>;
}) {
  const { locale, code } = await params;
  const typedLocale = locale === "en" ? "en" : "id";
  const isId = typedLocale === "id";
  const t = await getTranslations();

  if (!quoteCodeSchema.safeParse(code).success) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 space-y-4 text-center">
        <h1 className="font-display text-2xl font-bold text-[var(--color-ink)]">
          {t("shared.notFound")}
        </h1>
        <Link href={`/${typedLocale}/quote`} className="btn-primary text-sm">
          {t("shared.buildNew")}
        </Link>
      </div>
    );
  }

  const { quoteRow, isExpired } = await fetchSharedQuote(code);

  if (!quoteRow) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 space-y-4 text-center">
        <h1 className="font-display text-2xl font-bold text-[var(--color-ink)]">
          {t("shared.notFound")}
        </h1>
        <Link href={`/${typedLocale}/quote`} className="btn-primary text-sm">
          {t("shared.buildNew")}
        </Link>
      </div>
    );
  }
  const formattedExpiry = new Intl.DateTimeFormat(isId ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(quoteRow.expires_at));

  const pkgName = isId ? quoteRow.package_snapshot.name_id : quoteRow.package_snapshot.name_en;
  const addonNames = quoteRow.addons_snapshot.map((a) => (isId ? a.name_id : a.name_en));
  const rebuildParams = new URLSearchParams({ pkg: quoteRow.package_snapshot.slug });
  if (quoteRow.addons_snapshot.length > 0) {
    rebuildParams.set("addons", quoteRow.addons_snapshot.map((a) => a.slug).join(","));
  }
  if (quoteRow.rush) rebuildParams.set("rush", "1");

  const steps: ComputedTimelineStep[] = (quoteRow.timeline_snapshot || []).map((s, idx) => ({
    step_key: s.step_key,
    label_id: s.label_id,
    label_en: s.label_en,
    days: s.days,
    baseDays: Math.max(1, s.days - (s.addedDays || 0)),
    addedDays: s.addedDays || 0,
    sort_order: idx + 1,
  }));

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kodepagistudio.com";
  const waHref = buildWhatsAppUrl(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "6287873745650", {
    locale: typedLocale,
    packageName: pkgName,
    addonNames,
    rush: quoteRow.rush,
    total: quoteRow.total,
    deliveryDays: quoteRow.delivery_days,
    quoteUrl: `${siteUrl}/${typedLocale}/q/${quoteRow.code}`,
  });

  const daysLabel = isId
    ? `${quoteRow.delivery_days} hari`
    : quoteRow.delivery_days === 1
      ? "1 day"
      : `${quoteRow.delivery_days} days`;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-6 space-y-6">
      <div className="rounded-[16px] border-2 border-[var(--color-ink)] bg-[var(--color-bg)] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border)] pb-4">
          <h1 className="font-display text-2xl font-bold text-[var(--color-ink)]">
            {t("shared.quoteLabel", { code: quoteRow.code })}
          </h1>
          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
            {t("shared.validUntil", { date: formattedExpiry })}
          </p>
        </div>

        {isExpired ? (
          <div className="space-y-4 rounded-[12px] border border-[var(--color-terracotta)] bg-[var(--color-bg-warm)] p-4">
            <p className="text-sm font-semibold text-[var(--color-terracotta)]">
              {t("shared.expiredNotice")}
            </p>
            <Link
              href={`/${typedLocale}/quote?${rebuildParams.toString()}`}
              className="btn-primary text-sm"
            >
              {t("shared.rebuildButton")}
            </Link>
          </div>
        ) : (
          <>
            <ul className="space-y-2 text-sm">
              <li className="flex justify-between gap-2">
                <span className="font-semibold text-[var(--color-ink)]">{pkgName}</span>
                <span className="font-semibold tabular-nums">
                  {formatIDR(quoteRow.package_snapshot.base_price)}
                </span>
              </li>
              {quoteRow.addons_snapshot.map((addon) => (
                <li key={addon.slug} className="flex justify-between gap-2">
                  <span>{isId ? addon.name_id : addon.name_en}</span>
                  <span className="tabular-nums">{formatIDR(addon.price)}</span>
                </li>
              ))}
              {quoteRow.rush && (
                <li className="flex justify-between gap-2 text-[var(--color-terracotta)] font-medium">
                  <span>{t("quote.rush")}</span>
                  <span className="tabular-nums">+{formatIDR(quoteRow.rush_fee)}</span>
                </li>
              )}
            </ul>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-1">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-[var(--color-ink-muted)]">
                  {t("quote.estimatedTotal")}
                </span>
                <span className="font-display text-3xl font-bold text-[var(--color-ink)] tabular-nums">
                  {formatIDR(quoteRow.total)}
                </span>
              </div>
              <p className="text-sm font-semibold text-[var(--color-ink-muted)] tabular-nums">
                {t("quote.deliveryTime")}: {daysLabel}
              </p>
            </div>

            <details className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
              <summary className="cursor-pointer text-xs font-bold text-[var(--color-ink)]">
                {t("quote.seeSchedule")}
              </summary>
              <div className="mt-3">
                <TimelineBar steps={steps} locale={typedLocale} totalDays={quoteRow.delivery_days} />
              </div>
            </details>

            <div className="flex flex-wrap items-center gap-4 pt-2 no-print">
              <a href={waHref} className="btn-primary text-sm">
                {t("quote.sendWhatsApp")}
              </a>
              <Link
                href={`/${typedLocale}/quote`}
                className="min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--color-blue-link)] hover:underline"
              >
                {t("shared.buildNew")}
              </Link>
            </div>
          </>
        )}

        <p className="border-t border-[var(--color-border)] pt-4 text-xs text-[var(--color-ink-muted)]">
          {t("brand.tagline")}
        </p>
      </div>
    </div>
  );
}

