"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Menu } from "lucide-react";
import BrandLogo from "./BrandLogo";
import LanguageToggle from "./LanguageToggle";

interface SiteHeaderProps {
  locale: "id" | "en";
  logoSrc: string | null;
}

export default function SiteHeader({ locale, logoSrc }: SiteHeaderProps) {
  const t = useTranslations();
  const pathname = usePathname() || `/${locale}`;

  const packagesHref = `/${locale}/packages`;
  const finderHref = `/${locale}/finder`;
  const quoteHref = `/${locale}/quote`;

  const isPackagesActive = pathname.startsWith(packagesHref);
  const isFinderActive = pathname.startsWith(finderHref);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-bg)]/95 backdrop-blur-sm">
      <a
        href="#main-content"
        className="visually-hidden focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[8px] focus:bg-[var(--color-ink)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t("brand.skipToContent")}
      </a>

      <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
        <Link href={`/${locale}`} className="shrink-0 rounded-[8px] py-1">
          <BrandLogo logoSrc={logoSrc} brandName={t("brand.name")} />
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-1.5 sm:gap-4">
          <div className="hidden items-center gap-5 md:flex">
            <Link
              href={packagesHref}
              aria-current={isPackagesActive ? "page" : undefined}
              className={`min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold transition-colors ${
                isPackagesActive
                  ? "text-[var(--color-ink)] underline decoration-2 decoration-[var(--color-blue)] underline-offset-8"
                  : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              }`}
            >
              {isPackagesActive && (
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-blue)]" />
              )}
              <span>{t("nav.packages")}</span>
            </Link>

            <Link
              href={finderHref}
              aria-current={isFinderActive ? "page" : undefined}
              className={`min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold transition-colors ${
                isFinderActive
                  ? "text-[var(--color-ink)] underline decoration-2 decoration-[var(--color-blue)] underline-offset-8"
                  : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              }`}
            >
              {isFinderActive && (
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-blue)]" />
              )}
              <span>{t("nav.finder")}</span>
            </Link>
          </div>

          <Link
            href={quoteHref}
            className="btn-primary text-xs sm:text-sm px-2.5 sm:px-3.5 py-2 whitespace-nowrap"
          >
            {t("nav.quote")}
          </Link>

          <Suspense fallback={null}>
            <LanguageToggle locale={locale} />
          </Suspense>

          <div className="md:hidden relative">
            <button
              type="button"
              popoverTarget="mobile-nav-menu"
              popoverTargetAction="toggle"
              aria-controls="mobile-nav-menu"
              aria-label={t("nav.menu")}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-ink)] cursor-pointer"
            >
              <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </button>

            <ul
              id="mobile-nav-menu"
              popover="auto"
              className="m-0 w-56 rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-2 shadow-lg fixed top-16 right-4 z-50"
            >
              <li>
                <Link
                  href={packagesHref}
                  aria-current={isPackagesActive ? "page" : undefined}
                  className="flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-semibold text-[var(--color-ink)] hover:bg-[var(--color-surface)]"
                >
                  {t("nav.packages")}
                </Link>
              </li>
              <li>
                <Link
                  href={finderHref}
                  aria-current={isFinderActive ? "page" : undefined}
                  className="flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-semibold text-[var(--color-ink)] hover:bg-[var(--color-surface)]"
                >
                  {t("nav.finder")}
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      </div>
    </header>
  );
}

