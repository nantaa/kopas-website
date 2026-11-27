import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (process.env.NEXT_PUBLIC_INDEXABLE === "false") {
    return [];
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kodepagistudio.com";
  const catalog = await getCatalog();
  const locales = ["id", "en"] as const;
  const staticPaths = ["", "/packages", "/quote", "/finder", "/legal"];

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    for (const p of staticPaths) {
      entries.push({
        url: `${siteUrl}/${locale}${p}`,
        alternates: {
          languages: {
            id: `${siteUrl}/id${p}`,
            en: `${siteUrl}/en${p}`,
          },
        },
      });
    }

    for (const pkg of catalog.packages) {
      entries.push({
        url: `${siteUrl}/${locale}/packages/${pkg.slug}`,
        alternates: {
          languages: {
            id: `${siteUrl}/id/packages/${pkg.slug}`,
            en: `${siteUrl}/en/packages/${pkg.slug}`,
          },
        },
      });
    }
  }

  return entries;
}

