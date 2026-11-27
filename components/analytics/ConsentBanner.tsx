"use client";

import { useTranslations } from "next-intl";
import { useConsent } from "./ConsentProvider";

export default function ConsentBanner() {
  const t = useTranslations("consent");
  const { bannerOpen, accept, decline } = useConsent();

  if (!bannerOpen) return null;

  return (
    <aside
      aria-label={t("settings")}
      style={{ position: "fixed", zIndex: 999 }}
      className="no-print fixed bottom-4 left-4 right-4 z-[999] mx-auto max-w-2xl rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-4 shadow-lg sm:flex sm:items-center sm:justify-between sm:gap-4"
    >
      <p className="text-sm text-[var(--color-ink)] mb-3 sm:mb-0">{t("text")}</p>
      <div className="flex items-center gap-2.5 shrink-0">
        <button type="button" onClick={decline} className="btn-secondary text-sm px-4 py-2">
          {t("decline")}
        </button>
        <button type="button" onClick={accept} className="btn-secondary text-sm px-4 py-2">
          {t("accept")}
        </button>
      </div>
    </aside>
  );
}
