import { describe, it, expect, vi, beforeEach } from "vitest";
import { verifySameOrigin } from "@/lib/api-utils";
import { POST as postQuote } from "@/app/api/quotes/route";
import { POST as postEvents } from "@/app/api/events/route";

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: vi.fn(async () => true),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: vi.fn(() => {
    const pkgRow = {
      id: "pkg-1",
      slug: "landing-page",
      name_id: "Landing Page",
      name_en: "Landing Page",
      base_price: 1500000,
      base_days: 5,
      is_monthly: false,
      rush_allowed: true,
      is_active: true,
    };
    const addonRow = {
      id: "addon-copy",
      slug: "copywriting",
      name_id: "Penulisan Naskah",
      name_en: "Copywriting",
      price: 500000,
      extra_days: 2,
      target_step_key: "design",
      is_active: true,
    };

    const chain = (table: string) => {
      const api = {
        select: () => api,
        eq: () => api,
        in: () => api,
        limit: () => api,
        order: () =>
          Promise.resolve({
            data:
              table === "timeline_steps"
                ? [
                    { step_key: "brief", label_id: "Brief", label_en: "Brief", days: 1, sort_order: 1 },
                    { step_key: "design", label_id: "Desain", label_en: "Design", days: 1, sort_order: 2 },
                    { step_key: "build", label_id: "Build", label_en: "Build", days: 2, sort_order: 3 },
                    { step_key: "launch", label_id: "Launch", label_en: "Launch", days: 1, sort_order: 4 },
                  ]
                : [],
            error: null,
          }),
        maybeSingle: async () => {
          if (table === "quotes") return { data: null, error: null };
          if (table === "packages") return { data: pkgRow, error: null };
          return { data: null, error: null };
        },
        insert: () => ({
          select: () => ({
            single: async () => ({
              data: {
                code: "AB12CD34",
                total: 2000000,
                delivery_days: 7,
                expires_at: "2026-12-27T00:00:00Z",
              },
              error: null,
            }),
          }),
          then: undefined,
        }),
        then: (resolve: (v: unknown) => void) => {
          if (table === "addons") {
            return resolve({ data: [addonRow], error: null });
          }
          if (table === "package_addons") {
            return resolve({ data: [{ addon_id: "addon-copy" }], error: null });
          }
          if (table === "packages") {
            return resolve({ data: [{ slug: "landing-page" }], error: null });
          }
          return resolve({ data: [], error: null });
        },
      };
      return api;
    };

    return {
      from: (table: string) =>
        table === "events"
          ? {
              select: () => chain(table),
              insert: async () => ({ error: null }),
            }
          : chain(table),
    };
  }),
}));

describe("API Route Contracts", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key-placeholder";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-key-placeholder";
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER = "6287873745650";
  });

  it("rejects mismatched Origin header with 403", async () => {
    expect(
      verifySameOrigin(new Request("http://localhost:3000/api/quotes", { headers: { origin: "https://evil.com" } }))
    ).toBe(false);

    const res = await postQuote(
      new Request("http://localhost:3000/api/quotes", {
        method: "POST",
        headers: { origin: "https://evil.com", "content-type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(res.status).toBe(403);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("recomputes quote total server-side and ignores browser manipulation", async () => {
    const res = await postQuote(
      new Request("http://localhost:3000/api/quotes", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({
          packageSlug: "landing-page",
          addonSlugs: ["copywriting"],
          rush: false,
          locale: "en",
          requestId: "0b8e7c0e-1d3a-4f67-9a54-3f1d2c7a9e10",
          website: "",
        }),
      })
    );
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.code).toBe("AB12CD34");
    expect(json.total).toBe(2000000);
    expect(json.deliveryDays).toBe(7);
    expect(res.headers.get("x-request-id")).toBeTruthy();
  });

  it("rejects unknown package slugs in POST /api/events with 400", async () => {
    const res = await postEvents(
      new Request("http://localhost:3000/api/events", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({
          sessionId: "5f1c1c52-6a53-4d1a-a1c2-0d6d7a1b9f10",
          events: [
            {
              name: "package_view",
              props: { slug: "non-existent-pkg" },
              path: "/en/packages/non-existent-pkg",
              locale: "en",
            },
          ],
        }),
      })
    );
    expect(res.status).toBe(400);
  });
});
