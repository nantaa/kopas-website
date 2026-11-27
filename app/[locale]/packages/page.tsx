import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getCatalog } from "@/lib/catalog";
import PackageCard from "@/components/catalog/PackageCard";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "packages" });
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kodepagistudio.com";
  return {
    title: t("title"),
    alternates: {
      canonical: `${siteUrl}/${locale}/packages`,
      languages: { id: `${siteUrl}/id/packages`, en: `${siteUrl}/en/packages` },
    },
  };
}

export default async function PackagesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale = locale === "en" ? "en" : "id";
  const t = await getTranslations("packages");
  const catalog = await getCatalog();

  const sortedCategories = [...catalog.categories].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-12 md:px-6 space-y-12">
      <header className="space-y-2 max-w-[65ch]">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--color-ink)]">
          {t("title")}
        </h1>
        <p className="text-[var(--color-ink-muted)]">{t("subtitle")}</p>
      </header>

      {catalog.packages.length === 0 ? (
        <p className="rounded-[14px] border border-[var(--color-border)] p-6 text-sm text-[var(--color-ink-muted)]">
          {t("empty")}
        </p>
      ) : (
        <div className="space-y-12">
          {sortedCategories.map((cat) => {
            const catPackages = catalog.packages.filter((p) => p.category_slug === cat.slug);
            if (catPackages.length === 0) return null;
            return (
              <section key={cat.slug} className="space-y-5">
                <h2 className="font-display text-2xl font-bold text-[var(--color-ink)] border-b border-[var(--color-border)] pb-2">
                  {typedLocale === "id" ? cat.name_id : cat.name_en}
                </h2>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {catPackages.map((pkg) => (
                    <PackageCard
                      key={pkg.slug}
                      pkg={pkg}
                      locale={typedLocale}
                      perMonthLabel={t("perMonth")}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

