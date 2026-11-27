import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal" });
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kodepagistudio.com";
  return {
    title: t("title"),
    alternates: {
      canonical: `${siteUrl}/${locale}/legal`,
      languages: { id: `${siteUrl}/id/legal`, en: `${siteUrl}/en/legal` },
    },
  };
}

export default async function LegalPage() {
  const t = await getTranslations("legal");

  return (
    <article className="mx-auto max-w-2xl px-4 py-12 md:px-6 space-y-8">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--color-ink)]">
        {t("title")}
      </h1>

      <section className="space-y-2 rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-bg-warm)] p-6">
        <h2 className="font-display text-xl font-bold text-[var(--color-ink)]">
          {t("scopeSectionTitle")}
        </h2>
        <p className="text-sm text-[var(--color-ink)] leading-relaxed">{t("scopeSectionBody")}</p>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[var(--color-ink)]">
          {t("privacySectionTitle")}
        </h2>
        <ul className="space-y-3 text-sm text-[var(--color-ink-muted)] leading-relaxed">
          <li>{t("stored")}</li>
          <li>{t("notStored")}</li>
          <li>{t("why")}</li>
          <li>{t("withdraw")}</li>
          <li>{t("quotesNote")}</li>
        </ul>
      </section>
    </article>
  );
}

