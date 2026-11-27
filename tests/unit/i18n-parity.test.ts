import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

function flattenKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return flattenKeys(v as Record<string, unknown>, next);
    }
    return [next];
  });
}

describe("i18n parity & Kode Pagi Studio copy checks", () => {
  it("ensures messages/id.json and messages/en.json have identical keys", () => {
    const idJson = JSON.parse(fs.readFileSync(path.resolve("messages/id.json"), "utf-8"));
    const enJson = JSON.parse(fs.readFileSync(path.resolve("messages/en.json"), "utf-8"));

    expect(flattenKeys(idJson).sort()).toEqual(flattenKeys(enJson).sort());
    expect(JSON.stringify(idJson)).toContain("Kode Pagi Studio");
    expect(JSON.stringify(enJson)).toContain("Kode Pagi Studio");
    expect(JSON.stringify(idJson)).not.toMatch(/Kodestudio|fiktif|toko demo|\[DEMO\]|hello@kodepagistudio|kodepagistudio\.example/i);
    expect(JSON.stringify(enJson)).not.toMatch(/Kodestudio|fictional|demo store|\[DEMO\]|hello@kodepagistudio|kodepagistudio\.example/i);
  });

  it("ensures seed.sql includes web + app/SaaS packages and logo asset exists", () => {
    const seed = fs.readFileSync(path.resolve("supabase/seed.sql"), "utf-8");
    expect(seed).toContain("'landing-page'");
    expect(seed).toContain("1500000, 5");
    expect(seed).toContain("'erp-system'");
    expect(seed).toContain("25000000, 50");
    expect(seed).toContain("'productivity-app'");
    expect(seed).toContain("18000000, 35");
    expect(seed).toContain("'saas-mvp'");
    expect(seed).toContain("22000000, 40");
    expect(fs.existsSync(path.resolve("public/brand/logo.svg"))).toBe(true);
  });
});

