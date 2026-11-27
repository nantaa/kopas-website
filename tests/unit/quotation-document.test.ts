import { describe, it, expect } from "vitest";
import { FALLBACK_PACKAGES } from "@/lib/fallback-catalog";
import { buildQuote } from "@/lib/pricing";
import { buildQuotationViewModel } from "@/lib/quotation-document";

describe("quotation-document.ts (2-page ViewModel)", () => {
  const erp = FALLBACK_PACKAGES.find((p) => p.slug === "erp-system")!;

  it("computes cumulative day ranges across all roadmap steps matching total delivery days", () => {
    const quote = buildQuote(erp, [], "standard");
    const vm = buildQuotationViewModel({
      locale: "id",
      quoteCode: "TRI112601",
      pkg: erp,
      addons: [],
      quote,
      recipient: {
        clientName: "Rizky Pratama",
        companyName: "PT Tridhata Agro Inovasi",
        projectNote: "Modul gudang, PO, dan persetujuan.",
        paymentTerm: "dp_30_70",
      },
      issueDateIso: "2026-11-27T00:00:00.000Z",
      expiryDateIso: "2026-12-27T00:00:00.000Z",
    });

    expect(vm.referenceCode).toBe("TRI112601");
    expect(vm.spineText).toContain("TRI112601");
    expect(vm.roadmapSteps).toHaveLength(5);
    expect(vm.roadmapSteps[0].startDay).toBe(1);
    expect(vm.roadmapSteps[vm.roadmapSteps.length - 1].endDay).toBe(quote.deliveryDays);
    expect(vm.tranches).toHaveLength(2);
    expect(vm.tranches[0].percent).toBe(30);
    expect(vm.tranches[1].percent).toBe(70);
    expect(vm.tranches.reduce((s, t) => s + t.amount, 0)).toBe(quote.total);
  });

  it("keeps phased_3x tranche sum strictly equal to total without 1-rupiah drift", () => {
    const quote = buildQuote(erp, [], "flexible");
    const vm = buildQuotationViewModel({
      locale: "en",
      quoteCode: null,
      pkg: erp,
      addons: [],
      quote,
      recipient: {
        clientName: "",
        companyName: "",
        projectNote: "",
        paymentTerm: "phased_3x",
      },
    });

    expect(vm.tranches).toHaveLength(3);
    expect(vm.tranches.reduce((s, t) => s + t.amount, 0)).toBe(quote.total);
    expect(vm.recipientTitle).toContain("Client");
  });
});

