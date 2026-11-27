"use client";

import { useTranslations } from "next-intl";

export default function LocaleError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("errors");

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-5">
      <h1 className="font-display text-2xl font-bold text-[var(--color-ink)]">{t("generic")}</h1>
      <button type="button" onClick={reset} className="btn-primary text-sm">
        {t("tryAgain")}
      </button>
    </div>
  );
}

