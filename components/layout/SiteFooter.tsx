"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useConsent } from "@/components/analytics/ConsentProvider";

interface SiteFooterProps {
  locale: "id" | "en";
  logotypeSrc?: string | null;
}

export default function SiteFooter({ locale, logotypeSrc = null }: SiteFooterProps) {
  const t = useTranslations();
  const { openSettings } = useConsent();

  return (
    <footer className="no-print border-t border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-4 px-4 py-8 text-sm md:flex-row md:items-center md:justify-between md:px-6">
        <div className="space-y-1.5">
          {logotypeSrc ? (
            <Image
              src={logotypeSrc}
              alt={t("brand.name")}
              width={160}
              height={45}
              loading="lazy"
              sizes="160px"
              className="h-9 w-auto object-contain"
            />
          ) : (
            <p className="font-display font-bold text-[var(--color-ink)]">{t("brand.name")}</p>
          )}
          <p className="text-[var(--color-ink-muted)]">{t("brand.tagline")}</p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            href={`/${locale}/packages`}
            className="min-h-[44px] inline-flex items-center font-medium text-[var(--color-blue-warm)] hover:underline"
          >
            {t("footer.packages")}
          </Link>
          <Link
            href={`/${locale}/legal`}
            className="min-h-[44px] inline-flex items-center font-medium text-[var(--color-blue-warm)] hover:underline"
          >
            {t("footer.legal")}
          </Link>
          <button
            type="button"
            onClick={openSettings}
            className="min-h-[44px] inline-flex items-center font-medium text-[var(--color-blue-warm)] hover:underline cursor-pointer"
          >
            {t("footer.privacy")}
          </button>
          <a
            href="mailto:rifai.aryo@gmail.com"
            className="min-h-[44px] inline-flex items-center font-medium text-[var(--color-blue-warm)] hover:underline"
          >
            {t("footer.email")}
          </a>
          <a
            href="https://instagram.com/rfrynnt"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center font-medium text-[var(--color-blue-warm)] hover:underline"
          >
            {t("footer.instagram")}
          </a>
          <a
            href="https://wa.me/6287873745650"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center font-medium text-[var(--color-blue-warm)] hover:underline"
          >
            {t("footer.whatsapp")}
          </a>
        </nav>
      </div>
    </footer>
  );
}

