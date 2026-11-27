import type { Metadata } from "next";
import { Space_Grotesk, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kodepagistudio.com";
const indexable = process.env.NEXT_PUBLIC_INDEXABLE !== "false";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Kode Pagi Studio — Websites & Brand Packages",
    template: "%s · Kode Pagi Studio",
  },
  description: "Fixed-price web and brand packages with instant WhatsApp quote builder.",
  robots: indexable ? { index: true, follow: true } : { index: false, follow: false },
  icons: {
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    siteName: "Kode Pagi Studio",
    images: [{ url: "/og-default.png", width: 1200, height: 630, alt: "Kode Pagi Studio" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${spaceGrotesk.variable} ${plusJakarta.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen flex flex-col bg-[var(--color-bg)] text-[var(--color-ink)]">
        {children}
      </body>
    </html>
  );
}

