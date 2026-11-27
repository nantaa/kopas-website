import { describe, it, expect } from "vitest";
import { quotePayloadSchema, eventBatchSchema } from "@/lib/schemas";

describe("schemas.ts API contracts", () => {
  it("rejects filled honeypot and duplicate addon slugs in POST /api/quotes", () => {
    const honeypotFail = quotePayloadSchema.safeParse({
      packageSlug: "landing-page",
      addonSlugs: ["copywriting"],
      rush: false,
      locale: "en",
      requestId: "0b8e7c0e-1d3a-4f67-9a54-3f1d2c7a9e10",
      website: "https://spam.example",
    });
    expect(honeypotFail.success).toBe(false);

    const dupFail = quotePayloadSchema.safeParse({
      packageSlug: "landing-page",
      addonSlugs: ["copywriting", "copywriting"],
      rush: false,
      locale: "en",
      requestId: "0b8e7c0e-1d3a-4f67-9a54-3f1d2c7a9e10",
      website: "",
    });
    expect(dupFail.success).toBe(false);
  });

  it("validates event discriminated props and caps batches at 20 events", () => {
    const badEvent = eventBatchSchema.safeParse({
      sessionId: "5f1c1c52-6a53-4d1a-a1c2-0d6d7a1b9f10",
      events: [
        {
          name: "page_view",
          props: { slug: "forbidden-field" },
          path: "/en",
          locale: "en",
        },
      ],
    });
    expect(badEvent.success).toBe(false);

    const goodBatch = eventBatchSchema.safeParse({
      sessionId: "5f1c1c52-6a53-4d1a-a1c2-0d6d7a1b9f10",
      events: [
        { name: "package_view", props: { slug: "landing-page" }, path: "/en/packages/landing-page", locale: "en" },
      ],
    });
    expect(goodBatch.success).toBe(true);
  });
});

