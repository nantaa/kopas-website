import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getCatalog } from "@/lib/catalog";
import QuoteBuilder from "@/components/quote/QuoteBuilder";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "quote" });
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kodepagistudio.com";
  return {
    title: t("title"),
    alternates: {
      canonical: `${siteUrl}/${locale}/quote`,
      languages: { id: `${siteUrl}/id/quote`, en: `${siteUrl}/en/quote` },
    },
  };
}

export default async function QuotePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ pkg?: string; addons?: string; rush?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const typedLocale = locale === "en" ? "en" : "id";
  const t = await getTranslations("quote");
  const catalog = await getCatalog();

  const initialAddonSlugs = sp.addons
    ? sp.addons
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10 md:px-6 space-y-8">
      <header className="space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--color-ink)]">
          {t("title")}
        </h1>
      </header>

      <QuoteBuilder
        locale={typedLocale}
        packages={catalog.packages}
        addons={catalog.addons}
        initialPkgSlug={sp.pkg}
        initialAddonSlugs={initialAddonSlugs}
        initialRush={sp.rush === "1" || sp.rush === "true"}
        whatsappNumber={process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "6287873745650"}
      />
    </div>
  );
}

