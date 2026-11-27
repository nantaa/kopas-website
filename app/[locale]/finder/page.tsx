import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getCatalog } from "@/lib/catalog";
import FinderStepper from "@/components/finder/FinderStepper";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "finder" });
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kodepagistudio.com";
  return {
    title: t("title"),
    alternates: {
      canonical: `${siteUrl}/${locale}/finder`,
      languages: { id: `${siteUrl}/id/finder`, en: `${siteUrl}/en/finder` },
    },
  };
}

export default async function FinderPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale = locale === "en" ? "en" : "id";
  const t = await getTranslations("finder");
  const catalog = await getCatalog();

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-6 space-y-6">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--color-ink)]">
        {t("title")}
      </h1>
      <FinderStepper
        locale={typedLocale}
        questions={catalog.finderQuestions}
        packages={catalog.packages}
      />
    </div>
  );
}

