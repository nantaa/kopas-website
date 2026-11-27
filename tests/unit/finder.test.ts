import { describe, it, expect } from "vitest";
import { recommendPackage, type FinderPackageCandidate, type FinderConstraint } from "@/lib/finder";

const CANDIDATES: FinderPackageCandidate[] = [
  { id: "1", slug: "landing-page", name_id: "Landing Page", name_en: "Landing Page", base_price: 1500000, base_days: 5 },
  { id: "2", slug: "company-profile", name_id: "Company Profile", name_en: "Company Profile", base_price: 4000000, base_days: 10 },
  { id: "3", slug: "online-store", name_id: "Online Store", name_en: "Online Store", base_price: 8000000, base_days: 18 },
  { id: "4", slug: "brand-kit", name_id: "Brand Kit", name_en: "Brand Kit", base_price: 2000000, base_days: 7 },
  { id: "5", slug: "maintenance", name_id: "Maintenance", name_en: "Maintenance", base_price: 500000, base_days: 3 },
  { id: "6", slug: "seo-starter", name_id: "SEO Starter", name_en: "SEO Starter", base_price: 1500000, base_days: 14 },
  { id: "7", slug: "erp-system", name_id: "Sistem ERP Kustom", name_en: "Custom ERP System", base_price: 25000000, base_days: 35 },
  { id: "8", slug: "productivity-app", name_id: "Aplikasi Produktivitas", name_en: "Productivity & Issue Tracker", base_price: 18000000, base_days: 28 },
  { id: "9", slug: "saas-mvp", name_id: "Platform SaaS Kustom", name_en: "Custom SaaS Platform", base_price: 22000000, base_days: 30 },
];

describe("finder.ts scoring rules", () => {
  it("recommends App & SaaS packages cleanly when enterprise goal weights match and budget is open", () => {
    const weights = { "8": 3, "9": 3, "7": 3 };
    const constraints: FinderConstraint = { budgetMax: null, daysMax: null };
    const result = recommendPackage(CANDIDATES, weights, constraints);
    expect(result.primary.slug).toBe("productivity-app");
    expect(result.alternative?.slug).toBe("saas-mvp");
    expect(result.needsCustomQuote).toBe(false);
  });
  it("recommends landing-page cleanly when online presence + under 2M + within 1 week", () => {
    const weights = { "1": 3, "2": 2 };
    const constraints: FinderConstraint = { budgetMax: 2000000, daysMax: 7 };
    const result = recommendPackage(CANDIDATES, weights, constraints);
    expect(result.primary.slug).toBe("landing-page");
    expect(result.needsCustomQuote).toBe(false);
  });

  it("penalizes budget (-3) and days (-2) and falls back to cheapest when all scores are negative", () => {
    const constraints: FinderConstraint = { budgetMax: 2000000, daysMax: 7 };
    // Force negative everywhere with tight limits and negative initial weights
    const negWeights = { "1": -1, "2": -2, "3": -2, "4": -2, "5": -1, "6": -2 };
    const result = recommendPackage(CANDIDATES, negWeights, constraints);
    expect(result.needsCustomQuote).toBe(true);
    expect(result.primary.slug).toBe("maintenance");
  });

  it("breaks score ties in favor of the cheaper package", () => {
    const weights = { "5": 2, "6": 2 };
    const constraints: FinderConstraint = { budgetMax: null, daysMax: null };
    const result = recommendPackage(CANDIDATES, weights, constraints);
    expect(result.primary.slug).toBe("maintenance");
    expect(result.alternative?.slug).toBe("seo-starter");
  });
});
