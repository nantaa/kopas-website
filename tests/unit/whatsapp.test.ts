import { describe, it, expect } from "vitest";
import { buildWhatsAppMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

describe("whatsapp.ts", () => {
  it("formats crisp English commercial inquiry under 1,500 chars with quote link and zero demo tags", () => {
    const msg = buildWhatsAppMessage({
      locale: "en",
      packageName: "Landing Page",
      addonNames: ["Basic SEO Setup", "Copywriting"],
      rush: false,
      total: 2400000,
      deliveryDays: 8,
      quoteUrl: "https://kodepagistudio.com/en/q/AB12CD34",
    });

    expect(msg.startsWith("Hello Kode Pagi Studio, I want to order:")).toBe(true);
    expect(msg).not.toMatch(/\[DEMO\]/i);
    expect(msg).toContain("Landing Page");
    expect(msg).toContain("Basic SEO Setup, Copywriting");
    expect(msg).toContain("8 days");
    expect(msg).toContain("https://kodepagistudio.com/en/q/AB12CD34");
    expect(msg.length).toBeLessThan(1500);
  });

  it("omits quote link when save fails, formats Indonesian copy, and falls back to studio WhatsApp number", () => {
    const url = buildWhatsAppUrl("", {
      locale: "id",
      packageName: "Landing Page",
      addonNames: [],
      rush: true,
      total: 1875000,
      deliveryDays: 4,
    });
    const decoded = decodeURIComponent(url.split("?text=")[1]);
    expect(url.startsWith("https://wa.me/6287873745650?text=")).toBe(true);
    expect(decoded.startsWith("Halo Kode Pagi Studio, saya ingin memesan:")).toBe(true);
    expect(decoded).not.toMatch(/\[DEMO\]/i);
    expect(decoded).not.toContain("Tautan penawaran");
  });
});

