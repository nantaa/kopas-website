"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Check } from "lucide-react";
import { buildQuote, formatIDR } from "@/lib/pricing";
import type { FullPackageRecord } from "@/lib/fallback-catalog";

interface HeroScopeBlueprintProps {
  locale: "id" | "en";
  packages: FullPackageRecord[];
}

const FEATURED_SLUGS = [
  "erp-system",
  "productivity-app",
  "saas-mvp",
  "landing-page",
  "brand-kit",
] as const;

const PHASE_BAR_COLORS: Record<string, string> = {
  brief: "bg-[var(--color-ink)]",
  design: "bg-[var(--color-cta)]",
  build: "bg-[var(--color-blue-link)]",
  review: "bg-[var(--color-terracotta)]",
  launch: "bg-[var(--color-ink)]",
  onboarding: "bg-[var(--color-blue-link)]",
};

export default function HeroScopeBlueprint({ locale, packages }: HeroScopeBlueprintProps) {
  const t = useTranslations("hero.blueprint");
  const isId = locale === "id";

  const featuredPackages = FEATURED_SLUGS.map((slug) =>
    packages.find((p) => p.slug === slug)
  ).filter((p): p is FullPackageRecord => Boolean(p));

  const items = featuredPackages.length > 0 ? featuredPackages : packages.slice(0, 5);
  const [activeSlug, setActiveSlug] = useState<string>(items[0]?.slug ?? "erp-system");
  const [rush, setRush] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activePkg = items.find((p) => p.slug === activeSlug) ?? items[0];
  if (!activePkg) return null;

  const quote = buildQuote(activePkg, [], rush);
  const deliverables = (isId ? activePkg.deliverables_id : activePkg.deliverables_en).slice(0, 3);
  const rushHrefFlag = quote.rushApplied ? "1" : "0";

  const selectTabByIndex = (idx: number) => {
    const target = items[idx];
    if (!target) return;
    setActiveSlug(target.slug);
    const btn = tabRefs.current[idx];
    if (btn) {
      btn.focus();
      if (typeof btn.scrollIntoView === "function") {
        btn.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    }
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      selectTabByIndex((idx + 1) % items.length);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      selectTabByIndex((idx - 1 + items.length) % items.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectTabByIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectTabByIndex(items.length - 1);
    }
  };

  return (
    <div className="kps-blueprint-sheet rounded-[18px] border-2 border-[var(--color-ink)] bg-white p-4 sm:p-5 shadow-[4px_4px_0_#172536] space-y-4">
      {/* Header Crest + Interactive Rush Speed Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
        <div className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] border border-[var(--color-border)] bg-[#F5F6F7]"
          >
            <svg width="14" height="14" viewBox="0 0 64 64" fill="none">
              <path d="M12 12H48L12 48V12Z" fill="#172536" />
              <path d="M52 16V52H16L52 16Z" fill="#BD3E22" />
            </svg>
          </span>
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-ink)]">
            {t("eyebrow")}
          </span>
        </div>

        {quote.rushAvailable && (
          <button
            type="button"
            aria-pressed={quote.rushApplied}
            onClick={() => setRush((v) => !v)}
            className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-full border px-3 text-xs font-bold cursor-pointer transition-colors ${
              quote.rushApplied
                ? "border-[var(--color-ink)] bg-[var(--color-bg-warm)] text-[var(--color-ink)]"
                : "border-[var(--color-border-strong)] bg-white text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            }`}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
              className={`transition-transform duration-200 ${
                quote.rushApplied ? "rotate-[22deg] scale-110" : ""
              }`}
            >
              <path
                d="M32 6C33.4 20.5 43.5 30.6 58 32C43.5 33.4 33.4 43.5 32 58C30.6 43.5 20.5 33.4 6 32C20.5 30.6 30.6 20.5 32 6Z"
                fill={quote.rushApplied ? "#BD3E22" : "#7F8287"}
              />
            </svg>
            <span>{quote.rushApplied ? t("rushActive") : t("rushToggle")}</span>
          </button>
        )}
      </div>

      {/* Single-Row Roving Tablist */}
      <div
        role="tablist"
        aria-label={t("tablistLabel")}
        className="flex overflow-x-auto gap-1.5 border-b border-[var(--color-border)] pb-1"
      >
        {items.map((pkg, idx) => {
          const isSelected = pkg.slug === activePkg.slug;
          const label = t(`tabs.${pkg.slug}`);
          return (
            <button
              key={pkg.slug}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              id={`hero-tab-${pkg.slug}`}
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveSlug(pkg.slug)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className="kps-tab-btn relative flex-none whitespace-nowrap min-h-[40px] rounded-t-[8px] px-2.5 text-xs font-semibold text-[var(--color-ink)] cursor-pointer transition-colors hover:bg-[var(--color-surface)]"
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Live Tabpanel */}
      <div
        role="tabpanel"
        aria-labelledby={`hero-tab-${activePkg.slug}`}
        className="space-y-4"
      >
        {/* Price & Working Days */}
        <div
          key={`${activePkg.slug}-${quote.total}-${quote.deliveryDays}`}
          className="flash-change flex flex-wrap items-baseline justify-between gap-2 rounded-[8px] py-0.5"
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
              {t("fixedPriceLabel")}
            </p>
            <p className="font-display text-2xl sm:text-3xl font-bold text-[var(--color-ink)] tabular-nums">
              {formatIDR(quote.total)}
            </p>
          </div>

          <div className="text-right">
            <span className="inline-flex items-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-1 text-xs font-bold text-[var(--color-ink)] tabular-nums">
              {t("workingDays", { n: quote.deliveryDays })}
            </span>
          </div>
        </div>

        {/* Visual Phase Proportion Track + Accessible Legend */}
        <div className="space-y-2">
          <div
            aria-hidden="true"
            className="grid h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface)]"
            style={{
              gridTemplateColumns: quote.steps.map((s) => `${Math.max(1, s.days)}fr`).join(" "),
              gap: "2px",
            }}
          >
            {quote.steps.map((s) => (
              <span
                key={s.step_key}
                className={`${PHASE_BAR_COLORS[s.step_key] ?? "bg-[var(--color-ink)]"} rounded-full`}
              />
            ))}
          </div>

          <p className="text-[11px] font-medium text-[var(--color-ink-muted)] tabular-nums leading-relaxed">
            {quote.steps
              .map(
                (s) =>
                  `${isId ? s.label_id : s.label_en} ${t("dayShort", { n: s.days })}`
              )
              .join(" · ")}
          </p>
        </div>

        {/* Top 3 Concrete Deliverables (Locked Height) */}
        <ul className="space-y-1.5 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-ink)]">
          {deliverables.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-blue-link)]"
                strokeWidth={2.5}
                aria-hidden="true"
              />
              <span className="line-clamp-1">{item}</span>
            </li>
          ))}
        </ul>

        {/* 1-Click Conversion Footer */}
        <Link
          href={`/${locale}/quote?pkg=${activePkg.slug}&rush=${rushHrefFlag}`}
          className="btn-secondary w-full justify-between text-xs sm:text-sm"
        >
          <span>{t("cta")}</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

