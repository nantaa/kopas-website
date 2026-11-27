"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Mail, MessageCircle, ArrowUpRight } from "lucide-react";
import { useConsent } from "@/components/analytics/ConsentProvider";

interface SiteFooterProps {
  locale: "id" | "en";
  logotypeSrc?: string | null;
}

export default function SiteFooter({ locale, logotypeSrc = null }: SiteFooterProps) {
  const t = useTranslations();
  const { openSettings } = useConsent();

  return (
    <footer className="no-print bg-[var(--color-surface)]">
      {/* 3-segment Sunrise Horizon band instead of plain gray border-t */}
      <div
        data-testid="footer-horizon-band"
        aria-hidden="true"
        className="grid h-[3px] w-full grid-cols-[60fr_28fr_12fr]"
      >
        <span className="bg-[var(--color-ink)]" />
        <span className="bg-[var(--color-cta)]" />
        <span className="bg-[var(--color-terracotta)]" />
      </div>

      <div className="mx-auto grid max-w-[1120px] grid-cols-1 gap-8 px-4 py-10 text-sm md:grid-cols-[1.35fr_0.85fr_0.8fr] md:px-6">
        {/* Column 1: Brand identity */}
        <div className="space-y-3 max-w-[42ch]">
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
            <p className="font-display text-lg font-bold text-[var(--color-ink)]">{t("brand.name")}</p>
          )}
          <p className="text-[var(--color-ink-muted)] leading-relaxed">{t("brand.tagline")}</p>
          <p className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 py-1 text-xs font-semibold text-[var(--color-ink)]">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-cta)]" />
            <span>{t("footer.hoursNote")}</span>
          </p>
        </div>

        {/* Column 2: Studio links */}
        <nav aria-label={t("footer.studioTitle")} className="space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-ink-muted)]">
            {t("footer.studioTitle")}
          </p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-1">
            <li>
              <Link
                href={`/${locale}/packages`}
                className="inline-flex min-h-[36px] items-center font-medium text-[var(--color-blue-warm)] hover:underline"
              >
                {t("footer.packages")}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/finder`}
                className="inline-flex min-h-[36px] items-center font-medium text-[var(--color-blue-warm)] hover:underline"
              >
                {t("footer.finder")}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/quote`}
                className="inline-flex min-h-[36px] items-center font-medium text-[var(--color-blue-warm)] hover:underline"
              >
                {t("footer.quote")}
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/legal`}
                className="inline-flex min-h-[36px] items-center font-medium text-[var(--color-blue-warm)] hover:underline"
              >
                {t("footer.legal")}
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={openSettings}
                className="inline-flex min-h-[36px] items-center font-medium text-[var(--color-blue-warm)] hover:underline cursor-pointer"
              >
                {t("footer.privacy")}
              </button>
            </li>
          </ul>
        </nav>

        {/* Column 3: Direct Contact */}
        <nav aria-label={t("footer.contactTitle")} className="space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-ink-muted)]">
            {t("footer.contactTitle")}
          </p>
          <div className="flex flex-col items-start gap-2">
            <a
              href="https://wa.me/6287873745650"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] border border-[var(--color-ink)] bg-[var(--color-bg-warm)] px-3.5 py-1.5 text-xs font-bold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-cta)]"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("footer.whatsapp")}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <a
              href="mailto:rifai.aryo@gmail.com"
              className="inline-flex min-h-[36px] items-center gap-1.5 font-medium text-[var(--color-blue-warm)] hover:underline"
            >
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t("footer.email")}</span>
            </a>
            <a
              href="https://instagram.com/rfrynnt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1.5 font-medium text-[var(--color-blue-warm)] hover:underline"
            >
              <span>{t("footer.instagram")}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </nav>
      </div>
    </footer>
  );
}
