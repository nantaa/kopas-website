import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function LocaleNotFound() {
  const t = await getTranslations("errors");

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-5">
      <h1 className="font-display text-3xl font-bold text-[var(--color-ink)]">{t("notFound")}</h1>
      <Link href="/" className="btn-primary text-sm">
        {t("backHome")}
      </Link>
    </div>
  );
}

