import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const indexable = process.env.NEXT_PUBLIC_INDEXABLE !== "false";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kodepagistudio.com";

  if (!indexable) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api", "/id/q/", "/en/q/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}

