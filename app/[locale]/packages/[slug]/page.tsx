import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Check } from "lucide-react";
import { getCatalog } from "@/lib/catalog";
import { formatIDR } from "@/lib/pricing";
import { buildTimeline } from "@/lib/timeline";
import TimelineBar from "@/components/timeline/TimelineBar";
import { BrandHorizonDivider } from "@/components/hero/BrandGeometry";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const catalog = await getCatalog();
  const pkg = catalog.packages.find((p) => p.slug === slug);
  if (!pkg) return {};

  const isId = locale === "id";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kodepagistudio.com";
  return {
    title: isId ? pkg.name_id : pkg.name_en,
    description: isId ? pkg.summary_id : pkg.summary_en,
    alternates: {
      canonical: `${siteUrl}/${locale}/packages/${pkg.slug}`,
      languages: {
        id: `${siteUrl}/id/packages/${pkg.slug}`,
        en: `${siteUrl}/en/packages/${pkg.slug}`,
      },
    },
  };
}

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const typedLocale = locale === "en" ? "en" : "id";
  const isId = typedLocale === "id";
  const t = await getTranslations("packages");
  const catalog = await getCatalog();

  const pkg = catalog.packages.find((p) => p.slug === slug);
  if (!pkg) notFound();

  const name = isId ? pkg.name_id : pkg.name_en;
  const summary = isId ? pkg.summary_id : pkg.summary_en;
  const deliverables = isId ? pkg.deliverables_id : pkg.deliverables_en;
  const alt = isId ? pkg.image_alt_id : pkg.image_alt_en;
  const timeline = buildTimeline(pkg.steps, [], false, pkg.rush_allowed && !pkg.is_monthly);
  const daysText = isId ? `${pkg.base_days} hari` : pkg.base_days === 1 ? "1 day" : `${pkg.base_days} days`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description: summary,
    provider: { "@type": "Organization", name: "Kode Pagi Studio" },
    offers: {
      "@type": "Offer",
      price: pkg.base_price,
      priceCurrency: "IDR",
    },
  };

  return (
    <article className="mx-auto max-w-[1120px] px-4 py-10 pb-28 md:px-6 md:pb-12 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.25fr)_360px]">
        {/* Mobile order 1, Desktop left */}
        <div className="space-y-8">
          <div className="overflow-hidden rounded-[16px] border border-[var(--color-border-strong)] bg-[var(--color-bg-warm)]">
            <Image
              src={pkg.image_path}
              alt={alt}
              width={1200}
              height={900}
              priority
              sizes="(max-width: 1024px) 100vw, 680px"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          {/* Mobile quick header visible below image */}
          <div className="space-y-3 lg:hidden">
            <h1 className="font-display text-3xl font-bold text-[var(--color-ink)]">{name}</h1>
            <p className="font-display text-2xl font-bold text-[var(--color-ink)] tabular-nums">
              {formatIDR(pkg.base_price)}
              {pkg.is_monthly && (
                <span className="ml-1 font-sans text-xs font-medium text-[var(--color-ink-muted)]">
                  /{t("perMonth")}
                </span>
              )}
            </p>
            <p className="text-sm font-semibold text-[var(--color-ink-muted)] tabular-nums">
              {daysText}
            </p>
            <p className="text-[var(--color-ink-muted)]">{summary}</p>
          </div>

          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[var(--color-ink)]">
              {t("deliverables")}
            </h2>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {deliverables.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 text-sm font-medium text-[var(--color-ink)]"
                >
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-blue-link)]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <BrandHorizonDivider />

          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[var(--color-ink)]">
              {t("schedule", { n: timeline.totalDays })}
            </h2>
            <TimelineBar steps={timeline.steps} locale={typedLocale} totalDays={timeline.totalDays} />
          </section>
        </div>

        {/* Desktop summary card */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-5 rounded-[16px] border-2 border-[var(--color-ink)] bg-[var(--color-bg-warm)] p-6">
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold text-[var(--color-ink)]">{name}</h1>
              <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">{summary}</p>
            </div>

            <div className="rounded-[12px] border border-[var(--color-border-strong)] bg-white p-4 space-y-1">
              <p className="font-display text-3xl font-bold text-[var(--color-ink)] tabular-nums">
                {formatIDR(pkg.base_price)}
              </p>
              {pkg.is_monthly && (
                <p className="text-xs font-medium text-[var(--color-ink-muted)]">{t("perMonth")}</p>
              )}
              <p className="text-sm font-semibold text-[var(--color-ink-muted)] tabular-nums">
                {daysText}
              </p>
            </div>

            <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
              {pkg.rush_allowed && !pkg.is_monthly ? t("rushTag") : t("standardOnly")}
            </p>

            <Link
              href={`/${typedLocale}/quote?pkg=${pkg.slug}`}
              className="btn-primary w-full text-sm"
            >
              {t("buildQuote")}
            </Link>
          </div>
        </aside>
      </div>

      {/* Mobile sticky action bar */}
      <div
        className="no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t-2 border-[var(--color-ink)] bg-[var(--color-bg)] px-4 pt-3 lg:hidden"
        style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
      >
        <div>
          <p className="font-display text-lg font-bold text-[var(--color-ink)] tabular-nums">
            {formatIDR(pkg.base_price)}
          </p>
          <p className="text-xs font-medium text-[var(--color-ink-muted)] tabular-nums">
            {daysText}
          </p>
        </div>
        <Link href={`/${typedLocale}/quote?pkg=${pkg.slug}`} className="btn-primary text-sm">
          {t("buildQuote")}
        </Link>
      </div>
    </article>
  );
}

