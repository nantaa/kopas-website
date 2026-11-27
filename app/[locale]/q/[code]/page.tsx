import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getCatalog } from "@/lib/catalog";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatIDR } from "@/lib/pricing";
import { quoteCodeSchema } from "@/lib/schemas";
import type { PaymentTermKey } from "@/lib/quotation-document";
import TimelineBar from "@/components/timeline/TimelineBar";
import SharedQuoteActions from "@/components/quote/SharedQuoteActions";
import type { ComputedTimelineStep, DeliveryPace } from "@/lib/timeline";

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
    summary_id?: string;
    summary_en?: string;
    deliverables_id?: string[];
    deliverables_en?: string[];
    base_price: number;
    is_monthly?: boolean;
  };
  addons_snapshot: {
    slug: string;
    name_id: string;
    name_en: string;
    description_id?: string;
    description_en?: string;
    price: number;
    extra_days?: number;
    target_step_key?: string;
  }[];
  timeline_snapshot: {
    step_key: ComputedTimelineStep["step_key"];
    label_id: string;
    label_en: string;
    baseDays?: number;
    days: number;
    addedDays: number;
    rushCutDays?: number;
  }[];
  rush: boolean;
  pace?: DeliveryPace;
  payment_terms?: PaymentTermKey;
  target_budget?: number | null;
  target_launch_date?: string | null;
  tradeoff_codes?: string[];
  negotiation_status?: "none" | "requested" | "counter_sent" | "accepted" | "declined";
  agreed_total?: number | null;
  agreed_days?: number | null;
  agreed_payment_terms?: PaymentTermKey | null;
  rush_fee: number;
  subtotal: number;
  total: number;
  delivery_days: number;
  created_at: string;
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

  const [{ quoteRow, isExpired }, catalog] = await Promise.all([
    fetchSharedQuote(code),
    getCatalog(),
  ]);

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

  const catalogPkg = catalog.packages.find((p) => p.slug === quoteRow.package_snapshot.slug);
  const formattedExpiry = new Intl.DateTimeFormat(isId ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(quoteRow.expires_at));

  const pkgName = isId ? quoteRow.package_snapshot.name_id : quoteRow.package_snapshot.name_en;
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
    baseDays:
      s.baseDays ?? Math.max(1, s.days - (s.addedDays || 0) + (s.rushCutDays || 0)),
    addedDays: s.addedDays || 0,
    rushCutDays: s.rushCutDays || 0,
    sort_order: idx + 1,
  }));

  const hydratedPkg = {
    id: quoteRow.package_snapshot.slug,
    slug: quoteRow.package_snapshot.slug,
    name_id: quoteRow.package_snapshot.name_id,
    name_en: quoteRow.package_snapshot.name_en,
    summary_id: quoteRow.package_snapshot.summary_id ?? catalogPkg?.summary_id ?? "",
    summary_en: quoteRow.package_snapshot.summary_en ?? catalogPkg?.summary_en ?? "",
    deliverables_id:
      quoteRow.package_snapshot.deliverables_id ?? catalogPkg?.deliverables_id ?? [],
    deliverables_en:
      quoteRow.package_snapshot.deliverables_en ?? catalogPkg?.deliverables_en ?? [],
    base_price: quoteRow.package_snapshot.base_price,
    base_days: steps.reduce((acc, s) => acc + s.baseDays, 0) || quoteRow.delivery_days,
    is_monthly: Boolean(quoteRow.package_snapshot.is_monthly ?? catalogPkg?.is_monthly),
    rush_allowed: !(quoteRow.package_snapshot.is_monthly ?? catalogPkg?.is_monthly),
    steps: steps.map((s) => ({
      step_key: s.step_key,
      label_id: s.label_id,
      label_en: s.label_en,
      days: s.baseDays,
      sort_order: s.sort_order,
    })),
  };

  const hydratedAddons = quoteRow.addons_snapshot.map((a) => {
    const catAddon = catalog.addons.find((ca) => ca.slug === a.slug);
    return {
      id: a.slug,
      slug: a.slug,
      name_id: a.name_id,
      name_en: a.name_en,
      description_id: a.description_id ?? catAddon?.description_id ?? "",
      description_en: a.description_en ?? catAddon?.description_en ?? "",
      price: a.price,
      extra_days: a.extra_days ?? catAddon?.extra_days ?? 0,
      target_step_key: a.target_step_key ?? catAddon?.target_step_key ?? "build",
    };
  });

  const daysLabel = isId
    ? `${quoteRow.delivery_days} hari kerja`
    : quoteRow.delivery_days === 1
      ? "1 working day"
      : `${quoteRow.delivery_days} working days`;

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
              {quoteRow.pace === "flexible" && quoteRow.subtotal > quoteRow.total && (
                <li className="flex justify-between gap-2 text-emerald-800 font-medium">
                  <span>{isId ? "Jadwal fleksibel (-10%)" : "Flexible schedule (-10%)"}</span>
                  <span className="tabular-nums">
                    -{formatIDR(quoteRow.subtotal - quoteRow.total)}
                  </span>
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
                <TimelineBar steps={steps} locale={typedLocale} totalDays={quoteRow.delivery_days} compact />
              </div>
            </details>

            <SharedQuoteActions
              locale={typedLocale}
              quoteCode={quoteRow.code}
              isExpired={isExpired}
              rebuildQuery={rebuildParams.toString()}
              pkg={hydratedPkg}
              addons={hydratedAddons}
              initialPace={quoteRow.pace ?? (quoteRow.rush ? "rush" : "standard")}
              initialPaymentTerms={
                quoteRow.payment_terms ?? (hydratedPkg.is_monthly ? "monthly" : "dp_50_50")
              }
              initialTargetBudget={quoteRow.target_budget ?? null}
              initialTargetLaunchDate={quoteRow.target_launch_date ?? null}
              initialTradeoffCodes={quoteRow.tradeoff_codes ?? []}
              initialNegotiationStatus={quoteRow.negotiation_status ?? "none"}
              agreedTotal={quoteRow.agreed_total ?? null}
              agreedDays={quoteRow.agreed_days ?? null}
              agreedPaymentTerms={quoteRow.agreed_payment_terms ?? null}
              issueDateIso={quoteRow.created_at}
              expiryDateIso={quoteRow.expires_at}
              whatsappNumber={process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "6287873745650"}
            />
          </>
        )}

        <p className="border-t border-[var(--color-border)] pt-4 text-xs text-[var(--color-ink-muted)]">
          {t("brand.tagline")}
        </p>
      </div>
    </div>
  );
}
