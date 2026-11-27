import { describe, it, expect } from "vitest";
import { generateQuoteCode, QUOTE_CODE_ALPHABET } from "@/lib/quote-code";
import { computeLeadScore } from "@/lib/lead-score";

describe("quote-code.ts & lead-score.ts", () => {
  it("generates 8-character codes from unambiguous alphabet", () => {
    const code = generateQuoteCode();
    expect(code).toHaveLength(8);
    for (const ch of code) {
      expect(QUOTE_CODE_ALPHABET.includes(ch)).toBe(true);
    }
    expect(/[01OIL]/).not.toBeNull();
    expect(QUOTE_CODE_ALPHABET).not.toMatch(/[01OIL]/);
  });

  it("computes rule-based lead score capped at 100 and drops session rules when null", () => {
    expect(
      computeLeadScore({
        total: 8000000,
        rush: true,
        addonsCount: 3,
        usedFinder: true,
        clickedWhatsApp: true,
        hasSession: true,
      })
    ).toBe(100);

    expect(
      computeLeadScore({
        total: 8000000,
        rush: true,
        addonsCount: 3,
        usedFinder: true,
        clickedWhatsApp: true,
        hasSession: false,
      })
    ).toBe(60);
  });
});

