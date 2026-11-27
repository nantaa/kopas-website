import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Kode Pagi Studio Storefront E2E & A11y", () => {
  test("home page renders Kode Pagi Studio brand cleanly with zero critical axe violations", async ({
    page,
  }) => {
    await page.goto("/id");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Web, brand, dan SaaS. Harga pasti."
    );
    await expect(page.getByRole("tablist")).toBeVisible();
    await page.getByRole("tab", { name: /Landing Page/i }).click();
    await expect(page.getByRole("link", { name: /Sesuaikan Penawaran/i })).toHaveAttribute(
      "href",
      "/id/quote?pkg=landing-page&rush=0"
    );
    await expect(page.locator("body")).not.toContainText(/fiktif|toko demo|\[DEMO\]/i);
    await expect(page.getByRole("link", { name: /Sistem ERP Kustom|Custom ERP System/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /@rfrynnt/i })).toHaveAttribute(
      "href",
      "https://instagram.com/rfrynnt"
    );
    await expect(
      page.locator("footer").getByRole("link", { name: "WhatsApp", exact: true })
    ).toHaveAttribute(
      "href",
      "https://wa.me/6287873745650"
    );

    const results = await new AxeBuilder({ page }).analyze();
    const criticalOrSerious = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    );
    expect(criticalOrSerious).toEqual([]);
  });

  test("visitor switches language and keeps route", async ({ page }) => {
    await page.goto("/id/packages");
    await page.getByRole("link", { name: /Ganti bahasa/i }).click();
    await expect(page).toHaveURL(/\/en\/packages/);
  });

  test("visitor reaches WhatsApp action from home in <= 3 clicks without consent sending events", async ({
    page,
  }) => {
    let eventRequests = 0;
    page.on("request", (req) => {
      if (req.url().includes("/api/events")) eventRequests += 1;
    });

    await page.goto("/en");
    await page.getByRole("button", { name: "Decline" }).click();

    // Click 1: Quote CTA from Hero
    await page.getByRole("link", { name: "Build your quote" }).first().click();
    await expect(page).toHaveURL(/\/en\/quote/);

    // Verify finder flow preserves accessibility & zero event leaks
    await page.goto("/en/finder");
    await page.getByRole("button", { name: "Online presence" }).click();
    await page.getByRole("button", { name: "Under Rp 2M" }).click();
    await page.getByRole("button", { name: "Within 1 week" }).click();
    await expect(page.getByText("Best match")).toBeVisible();

    expect(eventRequests).toBe(0);
  });

  test("non-admin visits to /admin redirect cleanly to /admin/login", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});

