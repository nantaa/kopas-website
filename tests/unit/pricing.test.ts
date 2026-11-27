import { describe, it, expect } from "vitest";
import { buildQuote, formatIDR, type PackageData, type AddonData } from "@/lib/pricing";

const LANDING_PKG: PackageData = {
  id: "pkg-1",
  slug: "landing-page",
  name_id: "Landing Page",
  name_en: "Landing Page",
  base_price: 1500000,
  base_days: 5,
  is_monthly: false,
  rush_allowed: true,
  steps: [
    { step_key: "brief", label_id: "Brief", label_en: "Brief", days: 1, sort_order: 1 },
    { step_key: "design", label_id: "Desain", label_en: "Design", days: 1, sort_order: 2 },
    { step_key: "build", label_id: "Build", label_en: "Build", days: 2, sort_order: 3 },
    { step_key: "launch", label_id: "Launch", label_en: "Launch", days: 1, sort_order: 4 },
  ],
};

const COPY_ADDON: AddonData = {
  id: "add-1",
  slug: "copywriting",
  name_id: "Penulisan Naskah",
  name_en: "Copywriting",
  price: 500000,
  extra_days: 2,
  target_step_key: "design",
};

const SEO_ADDON: AddonData = {
  id: "add-2",
  slug: "seo-basic",
  name_id: "Pengaturan SEO Dasar",
  name_en: "Basic SEO Setup",
  price: 400000,
  extra_days: 1,
  target_step_key: "build",
};

describe("pricing.ts", () => {
  it("computes base package without add-ons", () => {
    const q = buildQuote(LANDING_PKG, [], false);
    expect(q.subtotal).toBe(1500000);
    expect(q.rushFee).toBe(0);
    expect(q.flexibleDiscount).toBe(0);
    expect(q.total).toBe(1500000);
    expect(q.deliveryDays).toBe(5);
  });

  it("calculates Landing + Copywriting + SEO correctly (Rp 2.400.000, 8 working days)", () => {
    const q = buildQuote(LANDING_PKG, [COPY_ADDON, SEO_ADDON], false);
    expect(q.subtotal).toBe(2400000);
    expect(q.total).toBe(2400000);
    expect(q.deliveryDays).toBe(8);
  });

  it("applies -10% discount (rounded to Rp 1,000) and +40% working days on flexible pace", () => {
    const q = buildQuote(LANDING_PKG, [COPY_ADDON], "flexible");
    expect(q.pace).toBe("flexible");
    expect(q.subtotal).toBe(2000000);
    expect(q.flexibleDiscount).toBe(200000);
    expect(q.total).toBe(1800000);
    expect(q.deliveryDays).toBe(10);
  });

  it("rounds rush fee (25%) to nearest thousand IDR", () => {
    const oddAddon: AddonData = {
      id: "add-x",
      slug: "misc",
      name_id: "Misc",
      name_en: "Misc",
      price: 1000,
      extra_days: 2,
      target_step_key: "build",
    };
    const q = buildQuote(LANDING_PKG, [oddAddon], true);
    expect(q.subtotal).toBe(1501000);
    expect(q.rushFee).toBe(375000);
    expect(q.total).toBe(1876000);
  });

  it("ignores rush and flexible pace on monthly packages", () => {
    const monthly: PackageData = {
      ...LANDING_PKG,
      slug: "maintenance",
      base_price: 500000,
      base_days: 3,
      is_monthly: true,
      rush_allowed: false,
      steps: [{ step_key: "onboarding", label_id: "Onboarding", label_en: "Onboarding", days: 3, sort_order: 1 }],
    };
    expect(buildQuote(monthly, [], true).total).toBe(500000);
    const flexMonthly = buildQuote(monthly, [], "flexible");
    expect(flexMonthly.pace).toBe("standard");
    expect(flexMonthly.flexibleDiscount).toBe(0);
    expect(flexMonthly.deliveryDays).toBe(3);
  });

  it("formats IDR cleanly with zero decimals", () => {
    expect(formatIDR(2400000).replace(/\s/g, " ")).toMatch(/Rp\s*2\.400\.000/);
  });
});
