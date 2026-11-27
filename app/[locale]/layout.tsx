import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { detectBrandLogoPath } from "@/lib/brand-asset";
import { ConsentProvider } from "@/components/analytics/ConsentProvider";
import ConsentBanner from "@/components/analytics/ConsentBanner";
import Tracker from "@/components/analytics/Tracker";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as "id" | "en")) {
    notFound();
  }

  const typedLocale = locale as "id" | "en";
  setRequestLocale(typedLocale);
  const messages = await getMessages();
  const logoSrc = detectBrandLogoPath();

  return (
    <NextIntlClientProvider locale={typedLocale} messages={messages}>
      <ConsentProvider>
        <div lang={typedLocale} className="flex min-h-screen flex-col">
          <SiteHeader locale={typedLocale} logoSrc={logoSrc} />
          <Tracker locale={typedLocale} />
          <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <SiteFooter locale={typedLocale} />
          <ConsentBanner />
        </div>
      </ConsentProvider>
    </NextIntlClientProvider>
  );
}

