import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowRight, ChevronDown } from "lucide-react";
import { getCatalog } from "@/lib/catalog";
import PackageCard from "@/components/catalog/PackageCard";
import HeroScopeBlueprint from "@/components/hero/HeroScopeBlueprint";
import { BrandHorizonDivider } from "@/components/hero/BrandGeometry";
import SectionTransition from "@/components/layout/SectionTransition";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isId = locale === "id";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kodepagistudio.com";

  return {
    title: isId
      ? "Kode Pagi Studio — Website, Brand, ERP & SaaS Harga Tetap"
      : "Kode Pagi Studio — Fixed-Price Websites, Brands & SaaS",
    alternates: {
      canonical: `${siteUrl}/${locale}`,
      languages: { id: `${siteUrl}/id`, en: `${siteUrl}/en` },
    },
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale = locale === "en" ? "en" : "id";
  const t = await getTranslations();
  const catalog = await getCatalog();
  const faqItems = t.raw("home.faq") as { q: string; a: string }[];

  return (
    <>
      {/* 1. Hero — Warm Cream 60% field + Live Scope Blueprint + Sunrise Orange CTA */}
      <section className="bg-[var(--color-bg-warm)]">
        <div className="mx-auto max-w-[1120px] px-4 py-10 sm:py-16 md:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.06fr_0.94fr] md:items-center">
            <div className="max-w-xl space-y-5">
              <h1 className="font-display text-[clamp(2.35rem,4.4vw,3.55rem)] font-bold leading-[1.03] text-[var(--color-ink)]">
                {t("hero.headline")}
              </h1>
              <p className="max-w-[52ch] text-base sm:text-lg text-[var(--color-ink)] leading-relaxed">
                {t("hero.subheadline")}
              </p>

              {/* Inline 3-Mark Studio Guarantee Strip */}
              <ul className="grid grid-cols-1 gap-2 pt-1 text-xs font-semibold text-[var(--color-ink)] sm:grid-cols-3">
                <li className="flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 64 64" fill="none" aria-hidden="true" className="shrink-0">
                    <path d="M12 12H48L12 48V12Z" fill="#172536" />
                    <path d="M52 16V52H16L52 16Z" fill="#BD3E22" />
                  </svg>
                  <span>{t("hero.guarantees.fixed")}</span>
                </li>
                <li className="flex items-center gap-2">
                  <svg width="20" height="16" viewBox="0 0 64 48" fill="none" aria-hidden="true" className="shrink-0">
                    <rect x="6" y="21" width="16" height="6" rx="2" fill="#FD9653" />
                    <circle cx="32" cy="24" r="5" fill="#172536" />
                    <rect x="42" y="21" width="16" height="6" rx="2" fill="#FD9653" />
                  </svg>
                  <span>{t("hero.guarantees.schedule")}</span>
                </li>
                <li className="flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 64 64" fill="none" aria-hidden="true" className="shrink-0">
                    <path d="M32 6C33.4 20.5 43.5 30.6 58 32C43.5 33.4 33.4 43.5 32 58C30.6 43.5 20.5 33.4 6 32C20.5 30.6 30.6 20.5 32 6Z" fill="#575B61" />
                  </svg>
                  <span>{t("hero.guarantees.rush")}</span>
                </li>
              </ul>

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <Link href={`/${typedLocale}/quote`} className="btn-primary text-sm">
                  {t("hero.primaryCta")}
                </Link>
                <Link
                  href={`/${typedLocale}/finder`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[var(--color-blue-warm)] hover:underline"
                >
                  <span>{t("hero.secondaryLink")}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <HeroScopeBlueprint locale={typedLocale} packages={catalog.packages} />
          </div>
        </div>
      </section>

      <SectionTransition variant="step-warm-to-paper" />

      {/* 2. Packages (9 fixed-price cards including App/SaaS tiers) */}
      <section className="mx-auto max-w-[1120px] px-4 py-12 sm:py-16 md:px-6 space-y-8">
        <div className="space-y-3 max-w-[65ch]">
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-blue-link)]">
              {t("home.packagesEyebrow")}
            </span>
            <span aria-hidden="true" className="grid h-[3px] w-14 grid-cols-[60fr_28fr_12fr] rounded-full overflow-hidden">
              <span className="bg-[var(--color-ink)]" />
              <span className="bg-[var(--color-cta)]" />
              <span className="bg-[var(--color-terracotta)]" />
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--color-ink)]">
            {t("home.packagesTitle")}
          </h2>
          <p className="text-[var(--color-ink-muted)]">{t("home.packagesSubtitle")}</p>
        </div>

        {catalog.packages.length === 0 ? (
          <p className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-sm text-[var(--color-ink-muted)]">
            {t("packages.empty")}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.packages.map((pkg, idx) => (
              <PackageCard
                key={pkg.slug}
                pkg={pkg}
                locale={typedLocale}
                perMonthLabel={t("packages.perMonth")}
                priorityImage={idx < 3}
                cardIndex={idx}
              />
            ))}
          </div>
        )}
      </section>

      <BrandHorizonDivider label={t("home.processEyebrow")} />

      <SectionTransition variant="step-paper-to-surface" />

      {/* 3. How It Works & What Happens After */}
      <section className="bg-[var(--color-surface)]">
        <div className="mx-auto max-w-[1120px] px-4 py-12 sm:py-16 md:px-6 grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-bold text-[var(--color-ink)]">
              {t("home.howTitle")}
            </h2>
            <ol className="space-y-4">
              {[1, 2, 3].map((step) => (
                <li key={step} className="flex items-start gap-3.5">
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--color-ink)] bg-[var(--color-bg-warm)] font-display text-sm font-bold text-[var(--color-ink)]">
                    {step}
                  </span>
                  <div className="space-y-0.5 max-w-[60ch]">
                    <p className="font-display font-bold text-[var(--color-ink)]">
                      {t(`home.step${step}Title`)}
                    </p>
                    <p className="text-sm text-[var(--color-ink-muted)]">
                      {t(`home.step${step}Body`)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-5">
            <h2 className="font-display text-2xl font-bold text-[var(--color-ink)]">
              {t("home.afterTitle")}
            </h2>
            <ol className="space-y-3 rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-6 text-sm text-[var(--color-ink)]">
              <li className="flex gap-3">
                <span className="font-display font-bold text-[var(--color-blue-link)]">01</span>
                <span>{t("home.after1")}</span>
              </li>
              <li className="flex gap-3">
                <span className="font-display font-bold text-[var(--color-blue-link)]">02</span>
                <span>{t("home.after2")}</span>
              </li>
              <li className="flex gap-3">
                <span className="font-display font-bold text-[var(--color-blue-link)]">03</span>
                <span>{t("home.after3")}</span>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <SectionTransition variant="step-surface-to-paper" />

      {/* 4. FAQ (6 questions collapsed via accessible <details>/<summary>, zero headings inside summary) */}
      <section className="mx-auto max-w-[1120px] px-4 py-12 sm:py-16 md:px-6 space-y-6">
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-blue-link)]">
              {t("home.faqEyebrow")}
            </span>
            <span aria-hidden="true" className="grid h-[3px] w-14 grid-cols-[60fr_28fr_12fr] rounded-full overflow-hidden">
              <span className="bg-[var(--color-ink)]" />
              <span className="bg-[var(--color-cta)]" />
              <span className="bg-[var(--color-terracotta)]" />
            </span>
          </div>
          <h2 id="faq-heading" className="font-display text-2xl font-bold text-[var(--color-ink)]">
            {t("home.faqTitle")}
          </h2>
        </div>

        <div className="kps-accordion divide-y divide-[var(--color-border)] rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-bg)]">
          {faqItems.slice(0, 6).map((item, idx) => (
            <details key={idx} className="group px-5 py-1">
              <summary className="font-display text-base font-bold text-[var(--color-ink)] py-3">
                <ChevronDown
                  className="acc-chevron h-4 w-4 text-[var(--color-blue-link)]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>{item.q}</span>
              </summary>
              <p className="pb-4 pl-6 max-w-[65ch] text-sm text-[var(--color-ink-muted)] leading-relaxed">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

