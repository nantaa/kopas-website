"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useConsent } from "@/components/analytics/ConsentProvider";

export default function LanguageToggle({ locale }: { locale: "id" | "en" }) {
  const pathname = usePathname() || `/${locale}`;
  const searchParams = useSearchParams();
  const t = useTranslations("nav");
  const { track } = useConsent();

  const otherLocale = locale === "id" ? "en" : "id";
  const stripped = pathname.replace(/^\/(id|en)(?=\/|$)/, "") || "";
  const queryString = searchParams.toString();
  const targetHref = `/${otherLocale}${stripped}${queryString ? `?${queryString}` : ""}`;

  const handleClick = () => {
    track({
      name: "language_changed",
      props: { to: otherLocale },
      path: pathname.slice(0, 200),
      locale: otherLocale,
    });
  };

  return (
    <Link
      href={targetHref}
      hrefLang={otherLocale}
      onClick={handleClick}
      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-2 text-xs font-bold tracking-wide text-[var(--color-ink)] hover:bg-[var(--color-surface)]"
    >
      <span aria-hidden="true">
        <span
          className={
            locale === "id"
              ? "underline decoration-2 underline-offset-4"
              : "text-[var(--color-ink-muted)]"
          }
        >
          ID
        </span>
        <span className="mx-1 text-[var(--color-ink-muted)]">|</span>
        <span
          className={
            locale === "en"
              ? "underline decoration-2 underline-offset-4"
              : "text-[var(--color-ink-muted)]"
          }
        >
          EN
        </span>
      </span>
      <span className="visually-hidden">{t("languageLabel")}</span>
    </Link>
  );
}
