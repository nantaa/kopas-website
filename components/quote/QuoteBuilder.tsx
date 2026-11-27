"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronDown, Copy, FileText, MessageCircle } from "lucide-react";
import { buildQuote, formatIDR } from "@/lib/pricing";
import { getPaymentTermLabel } from "@/lib/quotation-document";
import type { DeliveryPace } from "@/lib/timeline";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { FullAddonRecord, FullPackageRecord } from "@/lib/fallback-catalog";
import { useConsent } from "@/components/analytics/ConsentProvider";
import TimelineBar from "@/components/timeline/TimelineBar";
import NegotiationPanel, { type NegotiationState } from "./NegotiationPanel";
import QuotationMakerModal from "./QuotationMakerModal";

interface QuoteBuilderProps {
  locale: "id" | "en";
  packages: FullPackageRecord[];
  addons: FullAddonRecord[];
  initialPkgSlug?: string;
  initialAddonSlugs?: string[];
  initialRush?: boolean;
  whatsappNumber: string;
}

export default function QuoteBuilder({
  locale,
  packages,
  addons,
  initialPkgSlug,
  initialAddonSlugs = [],
  initialRush = false,
  whatsappNumber,
}: QuoteBuilderProps) {
  const t = useTranslations("quote");
  const isId = locale === "id";
  const { sessionId, track } = useConsent();

  const sortedPackages = useMemo(
    () => [...packages].sort((a, b) => a.sort_order - b.sort_order),
    [packages]
  );

  const initialPackage =
    sortedPackages.find((p) => p.slug === initialPkgSlug) ?? sortedPackages[0];

  const [selectedSlug, setSelectedSlug] = useState<string>(initialPackage?.slug ?? "");
  const [selectedAddonSlugs, setSelectedAddonSlugs] = useState<string[]>(() => {
    if (!initialPackage) return [];
    const allowed = new Set(initialPackage.allowedAddonSlugs);
    return initialAddonSlugs.filter((s) => allowed.has(s)).slice(0, 6);
  });
  const [pace, setPace] = useState<DeliveryPace>(() =>
    initialRush && initialPackage?.rush_allowed && !initialPackage?.is_monthly
      ? "rush"
      : "standard"
  );
  const [negotiation, setNegotiation] = useState<NegotiationState>(() => ({
    paymentTerms: initialPackage?.is_monthly ? "monthly" : "dp_50_50",
    targetBudget: null,
    targetLaunchDate: null,
    tradeoffCodes: [],
    clientOnlyNote: "",
  }));
  const [pdfOpen, setPdfOpen] = useState(false);
  const [savedCode, setSavedCode] = useState<string | null>(null);
  const [removedNotice, setRemovedNotice] = useState<string[]>([]);
  const [requestId, setRequestId] = useState<string>(() =>
    typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "0b8e7c0e-1d3a-4f67-9a54-3f1d2c7a9e10"
  );
  const [isBusy, setIsBusy] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [fallbackLink, setFallbackLink] = useState<string | null>(null);
  const [saveErrorToast, setSaveErrorToast] = useState(false);
  const [priceNotice, setPriceNotice] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const startedTrackedRef = useRef(false);

  const currentPkg =
    sortedPackages.find((p) => p.slug === selectedSlug) ?? sortedPackages[0];

  const allowedAddons = useMemo(() => {
    if (!currentPkg) return [];
    const allowed = new Set(currentPkg.allowedAddonSlugs);
    return addons.filter((a) => allowed.has(a.slug)).slice(0, 6);
  }, [currentPkg, addons]);

  const activeAddons = useMemo(
    () => allowedAddons.filter((a) => selectedAddonSlugs.includes(a.slug)),
    [allowedAddons, selectedAddonSlugs]
  );

  const quote = useMemo(() => {
    if (!currentPkg) return null;
    return buildQuote(currentPkg, activeAddons, pace);
  }, [currentPkg, activeAddons, pace]);

  // Sync URL with history.replaceState on every change
  useEffect(() => {
    if (typeof window === "undefined" || !currentPkg) return;
    const params = new URLSearchParams();
    params.set("pkg", currentPkg.slug);
    if (selectedAddonSlugs.length > 0) params.set("addons", selectedAddonSlugs.join(","));
    if (quote?.rushApplied) params.set("rush", "1");
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, "", nextUrl);
  }, [currentPkg, selectedAddonSlugs, quote?.rushApplied]);

  const quoteTotal = quote?.total ?? 0;
  const quoteDays = quote?.deliveryDays ?? 0;

  // Debounced polite live-region update (500ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      const daysLabel = isId
        ? `${quoteDays} hari kerja`
        : quoteDays === 1
          ? "1 working day"
          : `${quoteDays} working days`;
      setLiveAnnouncement(
        `${t("estimatedTotal")} ${formatIDR(quoteTotal)}, ${t("deliveryTime")} ${daysLabel}`
      );
    }, 500);
    return () => clearTimeout(timer);
  }, [quoteTotal, quoteDays, isId, t]);

  const markQuoteStarted = (slug: string) => {
    if (startedTrackedRef.current) return;
    startedTrackedRef.current = true;
    track({
      name: "quote_started",
      props: { slug },
      path: `/${locale}/quote`,
      locale,
    });
  };

  const regenerateRequestId = () => {
    setSavedCode(null);
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      setRequestId(crypto.randomUUID());
    }
  };

  const handleSelectPackage = (nextPkg: FullPackageRecord) => {
    markQuoteStarted(nextPkg.slug);
    const nextAllowed = new Set(nextPkg.allowedAddonSlugs);
    const kept: string[] = [];
    const droppedNames: string[] = [];

    for (const slug of selectedAddonSlugs) {
      if (nextAllowed.has(slug)) {
        kept.push(slug);
      } else {
        const found = addons.find((a) => a.slug === slug);
        if (found) droppedNames.push(isId ? found.name_id : found.name_en);
      }
    }

    setSelectedSlug(nextPkg.slug);
    setSelectedAddonSlugs(kept);
    setRemovedNotice(droppedNames);
    if (!nextPkg.rush_allowed || nextPkg.is_monthly) {
      setPace("standard");
    }
    setNegotiation((prev) => ({
      ...prev,
      paymentTerms: nextPkg.is_monthly ? "monthly" : prev.paymentTerms === "monthly" ? "dp_50_50" : prev.paymentTerms,
    }));
    regenerateRequestId();
  };

  const handleToggleAddon = (addonSlug: string) => {
    if (!currentPkg) return;
    markQuoteStarted(currentPkg.slug);
    const exists = selectedAddonSlugs.includes(addonSlug);
    const next = exists
      ? selectedAddonSlugs.filter((s) => s !== addonSlug)
      : [...selectedAddonSlugs, addonSlug].slice(0, 6);
    setSelectedAddonSlugs(next);
    setRemovedNotice([]);
    track({
      name: "addon_toggled",
      props: { slug: addonSlug, on: !exists },
      path: `/${locale}/quote`,
      locale,
    });
    regenerateRequestId();
  };

  const handlePaceChange = (nextPace: DeliveryPace) => {
    if (!currentPkg) return;
    markQuoteStarted(currentPkg.slug);
    setPace(nextPace);
    regenerateRequestId();
  };

  const hasNegotiationInput =
    Boolean(negotiation.targetBudget) ||
    Boolean(negotiation.targetLaunchDate) ||
    Boolean(negotiation.clientOnlyNote.trim()) ||
    pace === "flexible" ||
    (negotiation.paymentTerms !== "dp_50_50" && negotiation.paymentTerms !== "monthly");

  const saveQuote = async (): Promise<{
    code: string;
    total: number;
    deliveryDays: number;
  } | null> => {
    if (!currentPkg || !quote) return null;
    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageSlug: currentPkg.slug,
          addonSlugs: selectedAddonSlugs,
          rush: quote.rushApplied,
          pace: quote.pace,
          paymentTerms: negotiation.paymentTerms,
          targetBudget: negotiation.targetBudget,
          targetLaunchDate: negotiation.targetLaunchDate,
          tradeoffCodes: negotiation.tradeoffCodes,
          locale,
          requestId,
          sessionId,
          website: "",
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        code: string;
        total: number;
        deliveryDays: number;
      };
      setSavedCode(data.code);
      if (data.total !== quote.total) {
        setPriceNotice(true);
      }
      track({
        name: "quote_saved",
        props: {
          slug: currentPkg.slug,
          addons_count: selectedAddonSlugs.length,
          rush: quote.rushApplied,
          total: data.total,
        },
        path: `/${locale}/quote`,
        locale,
      });
      if (hasNegotiationInput) {
        track({
          name: "quote_negotiated",
          props: {
            slug: currentPkg.slug,
            payment_terms: negotiation.paymentTerms,
            has_target_budget: Boolean(negotiation.targetBudget),
          },
          path: `/${locale}/quote`,
          locale,
        });
      }
      return data;
    } catch {
      return null;
    }
  };

  const handleEnsureSavedCode = async (): Promise<string | null> => {
    if (savedCode) return savedCode;
    const saved = await saveQuote();
    return saved?.code ?? null;
  };

  const handleSendWhatsApp = async () => {
    if (!currentPkg || !quote || isBusy) return;
    setIsBusy(true);
    setSaveErrorToast(false);

    const saved = await saveQuote();
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const quoteUrl = saved ? `${origin}/${locale}/q/${saved.code}` : undefined;

    track(
      {
        name: "whatsapp_click",
        props: { source: hasNegotiationInput ? "quote_negotiate" : "quote" },
        path: `/${locale}/quote`,
        locale,
      },
      true
    );

    const url = buildWhatsAppUrl(whatsappNumber, {
      locale,
      packageName: isId ? currentPkg.name_id : currentPkg.name_en,
      addonNames: activeAddons.map((a) => (isId ? a.name_id : a.name_en)),
      rush: quote.rushApplied,
      pace: quote.pace,
      total: saved ? saved.total : quote.total,
      deliveryDays: saved ? saved.deliveryDays : quote.deliveryDays,
      quoteUrl,
      negotiation: hasNegotiationInput
        ? {
            targetBudget: negotiation.targetBudget,
            paymentTermsLabel: getPaymentTermLabel(negotiation.paymentTerms, locale),
            paceLabel:
              quote.pace === "flexible"
                ? isId
                  ? `Fleksibel (${quote.deliveryDays} hari kerja)`
                  : `Flexible (${quote.deliveryDays} working days)`
                : undefined,
            targetLaunchDate: negotiation.targetLaunchDate,
            appliedTradeoffs: negotiation.tradeoffCodes,
            note: negotiation.clientOnlyNote,
          }
        : undefined,
    });

    setIsBusy(false);
    window.location.assign(url);
  };

  const handleCopyLink = async () => {
    if (!currentPkg || !quote || isBusy) return;
    setIsBusy(true);
    setSaveErrorToast(false);
    setFallbackLink(null);

    const saved = await saveQuote();
    setIsBusy(false);

    if (!saved) {
      setSaveErrorToast(true);
      return;
    }

    const url = `${window.location.origin}/${locale}/q/${saved.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setFallbackLink(url);
    }
  };

  if (!currentPkg || !quote) {
    return (
      <div className="rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-sm text-[var(--color-ink-muted)]">
        No active packages available.
      </div>
    );
  }

  const daysText = (n: number) =>
    isId ? `${n} hari kerja` : n === 1 ? "1 working day" : `${n} working days`;
  const shortDaysText = (n: number) => (isId ? `${n} hk` : `${n} wd`);
  const rushComparison = buildQuote(currentPkg, activeAddons, true);
  const rushPriceDelta = rushComparison.total - quote.subtotal;
  const rushSpeedDelta = quote.standardDays - rushComparison.deliveryDays;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] pb-32 lg:pb-8">
      {/* Left column: 3 sequential blocks */}
      <div className="space-y-8 no-print">
        {/* 1. Package */}
        <fieldset className="space-y-3">
          <legend className="font-display text-lg font-bold text-[var(--color-ink)] mb-2">
            {t("stepPackage")}
          </legend>
          <div role="radiogroup" aria-label={t("stepPackage")} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {sortedPackages.map((pkg) => {
              const selected = pkg.slug === currentPkg.slug;
              const name = isId ? pkg.name_id : pkg.name_en;
              return (
                <label
                  key={pkg.slug}
                  className={`flex min-h-[68px] cursor-pointer items-start justify-between gap-3 rounded-[14px] border p-4 transition-colors ${
                    selected
                      ? "border-2 border-[var(--color-ink)] bg-[var(--color-bg-warm)]"
                      : "border-[var(--color-border-strong)] bg-[var(--color-bg)] hover:bg-[var(--color-surface)]"
                  }`}
                >
                  <span className="flex items-start gap-2.5">
                    <input
                      type="radio"
                      name="packageSlug"
                      value={pkg.slug}
                      checked={selected}
                      onChange={() => handleSelectPackage(pkg)}
                      className="mt-1 h-4 w-4 accent-[var(--color-ink)]"
                    />
                    <span>
                      <span className="block font-display font-bold text-[var(--color-ink)]">
                        {name}
                      </span>
                      <span className="block text-xs text-[var(--color-ink-muted)]">
                        {daysText(pkg.base_days)}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 font-display text-sm font-bold text-[var(--color-ink)] tabular-nums">
                    {formatIDR(pkg.base_price)}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* 2. Add-ons */}
        {allowedAddons.length > 0 && (
          <fieldset className="space-y-3">
            <legend className="font-display text-lg font-bold text-[var(--color-ink)] mb-2">
              {t("stepAddons")}
            </legend>
            <div className="space-y-2.5">
              {allowedAddons.map((addon) => {
                const checked = selectedAddonSlugs.includes(addon.slug);
                const addonName = isId ? addon.name_id : addon.name_en;
                const withoutThis = buildQuote(
                  currentPkg,
                  activeAddons.filter((a) => a.slug !== addon.slug),
                  false
                );
                const withThis = buildQuote(
                  currentPkg,
                  checked ? activeAddons : [...activeAddons, addon],
                  false
                );
                const deltaPrice = withThis.subtotal - withoutThis.subtotal;
                const deltaDays = withThis.deliveryDays - withoutThis.deliveryDays;
                const descId = `addon-desc-${addon.slug}`;

                return (
                  <label
                    key={addon.slug}
                    className={`flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-[12px] border p-4 transition-colors ${
                      checked
                        ? "border-2 border-[var(--color-ink)] bg-[var(--color-surface)]"
                        : "border-[var(--color-border-strong)] bg-[var(--color-bg)] hover:bg-[var(--color-surface)]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        aria-describedby={descId}
                        onChange={() => handleToggleAddon(addon.slug)}
                        className="h-5 w-5 accent-[var(--color-ink)]"
                      />
                      <span className="font-semibold text-[var(--color-ink)]">{addonName}</span>
                      {checked && (
                        <Check className="h-4 w-4 text-[var(--color-blue-link)]" aria-hidden="true" />
                      )}
                    </span>
                    <span
                      id={descId}
                      className="text-xs font-semibold text-[var(--color-ink-muted)] tabular-nums"
                    >
                      +{formatIDR(deltaPrice)} · +{daysText(deltaDays)}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {removedNotice.length > 0 && (
          <div role="status" className="space-y-1">
            {removedNotice.map((name) => (
              <p key={name} className="text-xs font-medium text-[var(--color-terracotta)]">
                {t("addonRemoved", { name })}
              </p>
            ))}
          </div>
        )}

        {/* 3. Delivery (hidden on monthly packages or when rush saves 0 days) */}
        {quote.rushAvailable && (
          <fieldset className="space-y-3">
            <legend className="font-display text-lg font-bold text-[var(--color-ink)] mb-2">
              {t("stepDelivery")}
            </legend>
            <div role="radiogroup" aria-label={t("stepDelivery")} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={`flex min-h-[56px] cursor-pointer items-center justify-between rounded-[12px] border p-4 ${
                  !quote.rushApplied
                    ? "border-2 border-[var(--color-ink)] bg-[var(--color-bg-warm)]"
                    : "border-[var(--color-border-strong)] bg-[var(--color-bg)]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="deliverySpeed"
                      checked={!quote.rushApplied}
                      onChange={() => handlePaceChange("standard")}
                      className="h-4 w-4 accent-[var(--color-ink)]"
                    />
                    <span className="font-semibold text-[var(--color-ink)]">{t("standard")}</span>
                  </span>
                  <span className="text-xs font-semibold text-[var(--color-ink-muted)] tabular-nums">
                    {daysText(quote.standardDays)}
                  </span>
                </label>

                <label
                  className={`flex min-h-[56px] cursor-pointer items-center justify-between rounded-[12px] border p-4 ${
                    quote.rushApplied
                      ? "border-2 border-[var(--color-ink)] bg-[var(--color-bg-warm)]"
                      : "border-[var(--color-border-strong)] bg-[var(--color-bg)]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="deliverySpeed"
                      checked={quote.rushApplied}
                      onChange={() => handlePaceChange("rush")}
                      className="h-4 w-4 accent-[var(--color-ink)]"
                    />
                    <span className="font-semibold text-[var(--color-ink)]">{t("rush")}</span>
                  </span>
                  <span className="text-xs font-semibold text-[var(--color-terracotta)] tabular-nums">
                    +{formatIDR(rushPriceDelta)} · {shortDaysText(rushSpeedDelta)}{" "}
                    {isId ? "lebih cepat" : "faster"}
                  </span>
              </label>
            </div>
          </fieldset>
        )}
      </div>

      {/* Right column: Desktop Sticky Summary Panel */}
      <aside className="hidden lg:block no-print">
        <div className="sticky top-24 rounded-[16px] border-2 border-[var(--color-ink)] bg-[var(--color-bg)] p-6 space-y-5">
          <h2 className="font-display text-xl font-bold text-[var(--color-ink)]">
            {t("summaryTitle")}
          </h2>

          <ul className="space-y-2 border-b border-[var(--color-border)] pb-4 text-sm">
            {quote.lineItems.map((item) => (
              <li key={item.slug} className="flex items-center justify-between gap-2">
                <span className="text-[var(--color-ink)]">
                  {isId ? item.label_id : item.label_en}
                </span>
                <span className="font-semibold text-[var(--color-ink)] tabular-nums">
                  {formatIDR(item.amount)}
                </span>
              </li>
            ))}
            {quote.rushApplied && (
              <li className="flex items-center justify-between gap-2 text-[var(--color-terracotta)] font-medium">
                <span>{t("rush")}</span>
                <span className="tabular-nums">+{formatIDR(quote.rushFee)}</span>
              </li>
            )}
            {quote.flexibleDiscount > 0 && (
              <li className="flex items-center justify-between gap-2 text-emerald-800 font-medium">
                <span>{isId ? "Jadwal fleksibel (-10%)" : "Flexible schedule (-10%)"}</span>
                <span className="tabular-nums">-{formatIDR(quote.flexibleDiscount)}</span>
              </li>
            )}
          </ul>

          <div key={`${quoteTotal}-${quoteDays}`} className="flash-change rounded-[8px] p-1 space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-[var(--color-ink-muted)]">
                {t("estimatedTotal")}
              </span>
              <span className="font-display text-3xl font-bold text-[var(--color-ink)] tabular-nums">
                {formatIDR(quote.total)}
              </span>
            </div>
            {currentPkg.is_monthly && (
              <p className="text-xs text-[var(--color-ink-muted)]">{t("monthlyLabel")}</p>
            )}
            <p className="text-sm font-semibold text-[var(--color-ink-muted)] tabular-nums">
              {t("deliveryTime")}: {daysText(quote.deliveryDays)}
            </p>
          </div>

          <details
            open={scheduleOpen}
            onToggle={(e) => setScheduleOpen((e.currentTarget as HTMLDetailsElement).open)}
            className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] p-3"
          >
            <summary className="cursor-pointer text-xs font-bold text-[var(--color-ink)]">
              {scheduleOpen ? t("hideSchedule") : t("seeSchedule")}
            </summary>
            <div className="mt-3">
              <TimelineBar steps={quote.steps} locale={locale} totalDays={quote.deliveryDays} compact />
            </div>
          </details>

          {priceNotice && (
            <p className="rounded-[8px] bg-[var(--color-bg-warm)] px-3 py-2 text-xs font-semibold text-[var(--color-ink)]">
              {t("priceUpdated")}
            </p>
          )}
          {saveErrorToast && (
            <p role="status" className="rounded-[8px] border border-[var(--color-terracotta)] px-3 py-2 text-xs font-semibold text-[var(--color-terracotta)]">
              {t("saveError")}
            </p>
          )}

          <NegotiationPanel
            locale={locale}
            isMonthly={currentPkg.is_monthly}
            rushAllowed={currentPkg.rush_allowed}
            pace={quote.pace}
            subtotal={quote.subtotal}
            total={quote.total}
            deliveryDays={quote.deliveryDays}
            flexibleDays={quote.flexibleDays}
            activeAddons={activeAddons}
            state={negotiation}
            onChange={(next) => {
              setNegotiation(next);
              regenerateRequestId();
            }}
            onSelectPace={handlePaceChange}
            onRemoveAddon={(slug) => handleToggleAddon(slug)}
            onOpenTrack={() =>
              track({
                name: "negotiation_opened",
                props: { slug: currentPkg.slug },
                path: `/${locale}/quote`,
                locale,
              })
            }
            onTradeoffTrack={(kind) =>
              track({
                name: "tradeoff_applied",
                props: { slug: currentPkg.slug, kind },
                path: `/${locale}/quote`,
                locale,
              })
            }
          />

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={isBusy}
              aria-busy={isBusy}
              onClick={handleSendWhatsApp}
              className="btn-primary w-full text-sm"
            >
              {isBusy ? (
                <>
                  <progress aria-label={t("openingWhatsApp")} className="loading-spinner" />
                  <span>{t("openingWhatsApp")}</span>
                </>
              ) : (
                <>
                  <MessageCircle className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>{hasNegotiationInput ? t("negotiateWhatsApp") : t("sendWhatsApp")}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setPdfOpen(true)}
              className="btn-secondary w-full text-sm"
            >
              <FileText className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("downloadPdf")}</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={handleCopyLink}
              className="btn-secondary w-full text-sm"
            >
              <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span role="status">{copiedLink ? t("linkCopied") : t("copyLink")}</span>
            </button>

            {fallbackLink && (
              <input
                type="text"
                readOnly
                value={fallbackLink}
                onFocus={(e) => e.currentTarget.select()}
                aria-label={t("copyLink")}
                className="w-full rounded-[8px] border border-[var(--color-border-strong)] px-3 py-2 text-xs"
              />
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Fixed Summary Bar */}
      <div
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t-2 border-[var(--color-ink)] bg-[var(--color-bg)] px-4 pt-3 shadow-[0_-4px_16px_rgba(23,37,54,0.12)] lg:hidden"
        style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
      >
        {mobileExpanded && (
          <div className="mb-3 space-y-2 border-b border-[var(--color-border)] pb-3 text-sm">
            {quote.lineItems.map((item) => (
              <div key={item.slug} className="flex justify-between gap-2">
                <span>{isId ? item.label_id : item.label_en}</span>
                <span className="font-semibold tabular-nums">{formatIDR(item.amount)}</span>
              </div>
            ))}
            {quote.rushApplied && (
              <div className="flex justify-between gap-2 text-[var(--color-terracotta)]">
                <span>{t("rush")}</span>
                <span className="tabular-nums">+{formatIDR(quote.rushFee)}</span>
              </div>
            )}
            <TimelineBar steps={quote.steps} locale={locale} totalDays={quote.deliveryDays} compact />
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            aria-expanded={mobileExpanded}
            onClick={() => setMobileExpanded((v) => !v)}
            className="flex min-h-[44px] items-center gap-2 text-left cursor-pointer"
          >
            <div>
              <p className="font-display text-lg font-bold text-[var(--color-ink)] tabular-nums">
                {formatIDR(quote.total)}
              </p>
              <p className="text-xs font-medium text-[var(--color-ink-muted)] tabular-nums">
                {daysText(quote.deliveryDays)}
              </p>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[var(--color-ink)] transition-transform ${
                mobileExpanded ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            disabled={isBusy}
            aria-busy={isBusy}
            onClick={handleSendWhatsApp}
            className="btn-primary text-sm shrink-0"
          >
            {isBusy ? t("openingWhatsApp") : t("sendWhatsApp")}
          </button>
        </div>
      </div>

      {/* Polite screen reader total announcer */}
      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>

      <QuotationMakerModal
        open={pdfOpen}
        onClose={() => setPdfOpen(false)}
        locale={locale}
        quoteCode={savedCode}
        onEnsureSavedCode={handleEnsureSavedCode}
        pkg={currentPkg}
        addons={activeAddons}
        quote={quote}
        initialPaymentTerm={negotiation.paymentTerms}
      />
    </div>
  );
}

