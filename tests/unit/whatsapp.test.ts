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
    expect(msg).toContain("8 working days");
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

  it("appends structured negotiation terms and client-only note cleanly under 1,500 chars", () => {
    const msg = buildWhatsAppMessage({
      locale: "id",
      packageName: "Sistem ERP Kustom",
      addonNames: ["SSO & Kontrol Akses Role"],
      rush: false,
      total: 27500000,
      deliveryDays: 55,
      quoteUrl: "https://kodepagistudio.com/id/q/NEGO2026",
      negotiation: {
        targetBudget: 23000000,
        paymentTermsLabel: "DP 30% / Pelunasan 70%",
        paceLabel: "Fleksibel (+40% hari kerja, -10%)",
        targetLaunchDate: "2027-02-15",
        appliedTradeoffs: ["Termin 30/70", "Jadwal fleksibel"],
        note: "Butuh modul gudang terlebih dahulu di bulan pertama.",
      },
    });

    expect(msg).toContain("23.000.000");
    expect(msg).toContain("DP 30% / Pelunasan 70%");
    expect(msg).toContain("2027-02-15");
    expect(msg).toContain("Butuh modul gudang terlebih dahulu di bulan pertama.");
    expect(msg.length).toBeLessThan(1500);
  });
});

