import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import enMessages from "@/messages/en.json";
import { FALLBACK_ADDONS, FALLBACK_FINDER_QUESTIONS, FALLBACK_PACKAGES } from "@/lib/fallback-catalog";
import QuoteBuilder from "@/components/quote/QuoteBuilder";
import FinderStepper from "@/components/finder/FinderStepper";
import ConsentBanner from "@/components/analytics/ConsentBanner";
import SiteFooter from "@/components/layout/SiteFooter";
import HeroScopeBlueprint from "@/components/hero/HeroScopeBlueprint";
import TimelineBar from "@/components/timeline/TimelineBar";
import QuotationDocument from "@/components/quote/QuotationDocument";
import PackageCard from "@/components/catalog/PackageCard";
import SectionTransition from "@/components/layout/SectionTransition";
import { BrandHorizonDivider } from "@/components/hero/BrandGeometry";
import { detectBrandLogoPaths } from "@/lib/brand-asset";
import { sanitizeCatalogText } from "@/lib/catalog";
import { buildQuotationViewModel } from "@/lib/quotation-document";
import { buildQuote } from "@/lib/pricing";
import { ConsentProvider } from "@/components/analytics/ConsentProvider";

vi.mock("next/navigation", () => ({
  usePathname: () => "/en/quote",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn() }),
}));

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <ConsentProvider>{ui}</ConsentProvider>
    </NextIntlClientProvider>
  );
}

describe("QuoteBuilder & FinderStepper UI Components", () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("updates quote total dynamically, hides rush for monthly packages, and drops incompatible add-ons with notice", () => {
    renderWithIntl(
      <QuoteBuilder
        locale="en"
        packages={FALLBACK_PACKAGES}
        addons={FALLBACK_ADDONS}
        initialPkgSlug="landing-page"
        whatsappNumber="6287873745650"
      />
    );

    // Toggle Copywriting add-on (+Rp 500.000, +2 days -> Rp 2.000.000 total)
    const copyCheckbox = screen.getByRole("checkbox", { name: /Copywriting/i });
    fireEvent.click(copyCheckbox);
    expect(screen.getAllByText(/2\.000\.000/).length).toBeGreaterThan(0);

    // Switch to monthly Maintenance package -> hides Rush control & notifies incompatible Copywriting drop
    const maintRadio = screen.getByRole("radio", { name: /Website Maintenance/i });
    fireEvent.click(maintRadio);
    expect(screen.queryByRole("radiogroup", { name: /Delivery/i })).not.toBeInTheDocument();
    expect(screen.getByText(/Removed: Copywriting/i)).toBeInTheDocument();
  });

  it("auto-advances through 3 Finder questions, keeps Back answers, and links result to /en/quote?pkg=...", () => {
    renderWithIntl(
      <FinderStepper
        locale="en"
        questions={FALLBACK_FINDER_QUESTIONS}
        packages={FALLBACK_PACKAGES}
      />
    );

    expect(screen.getByText("Question 1 of 3")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Online presence" }));

    expect(screen.getByText("Question 2 of 3")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Question 1 of 3")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Online presence" }));
    fireEvent.click(screen.getByRole("button", { name: "Under Rp 2M" }));
    fireEvent.click(screen.getByRole("button", { name: "Within 1 week" }));

    expect(screen.getByText("Best match")).toBeInTheDocument();
    const ctaLink = screen.getByRole("link", { name: "Start a quote with this package" });
    expect(ctaLink).toHaveAttribute("href", "/en/quote?pkg=landing-page");
  });

  it("renders equal-weight consent buttons and clears banner when declined", () => {
    renderWithIntl(<ConsentBanner />);
    const accept = screen.getByRole("button", { name: "Accept" });
    const decline = screen.getByRole("button", { name: "Decline" });
    expect(accept).toBeInTheDocument();
    expect(decline).toBeInTheDocument();
    fireEvent.click(decline);
    expect(screen.queryByRole("button", { name: "Decline" })).not.toBeInTheDocument();
  });

  it("renders studio contact links and ensures all 9 fallback packages match voted working-day totals", () => {
    expect(FALLBACK_PACKAGES).toHaveLength(9);
    const expectedDays: Record<string, number> = {
      "landing-page": 5,
      "maintenance": 3,
      "brand-kit": 10,
      "seo-starter": 10,
      "company-profile": 12,
      "online-store": 20,
      "productivity-app": 35,
      "saas-mvp": 40,
      "erp-system": 50,
    };

    for (const pkg of FALLBACK_PACKAGES) {
      expect(pkg.base_days).toBe(expectedDays[pkg.slug]);
      const stepSum = pkg.steps.reduce((acc, s) => acc + s.days, 0);
      expect(stepSum).toBe(pkg.base_days);
    }

    const seo = FALLBACK_PACKAGES.find((p) => p.slug === "seo-starter");
    expect(seo?.allowedAddonSlugs).not.toContain("copywriting");
    expect(seo?.allowedAddonSlugs).not.toContain("extra-page");

    renderWithIntl(<SiteFooter locale="en" />);
    expect(screen.getByRole("link", { name: /Email/i })).toHaveAttribute(
      "href",
      "mailto:rifai.aryo@gmail.com"
    );
    expect(screen.getByRole("link", { name: /rfrynnt/i })).toHaveAttribute(
      "href",
      "https://instagram.com/rfrynnt"
    );
    expect(screen.getByRole("link", { name: /WhatsApp/i })).toHaveAttribute(
      "href",
      "https://wa.me/6287873745650"
    );
  });

  it("TimelineBar renders proportional segmented ribbon, decoupled milestone ledger with day ranges, and cross-highlights", () => {
    const erp = FALLBACK_PACKAGES.find((p) => p.slug === "erp-system")!;
    const steps = erp.steps.map((s) => ({ ...s, addedDays: 0, baseDays: s.days, rushCutDays: 0 }));
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <TimelineBar steps={steps} locale="en" totalDays={erp.base_days} compact />
      </NextIntlClientProvider>
    );
    const ribbon = screen.getByTestId("timeline-ribbon");
    expect(ribbon).toBeInTheDocument();
    const list = screen.getByRole("list");
    expect(list).toBeInTheDocument();
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(steps.length);
    expect(screen.getByText(/25 working days/i)).toBeInTheDocument();
    expect(screen.getByText(/D1–D6/i)).toBeInTheDocument();

    // Hovering first row highlights matching segment
    fireEvent.mouseEnter(items[0]);
    const segments = ribbon.querySelectorAll("[data-step]");
    expect(segments[0]).toHaveAttribute("data-active", "true");
    expect(segments[1]).toHaveAttribute("data-dimmed", "true");
  });

  it("QuoteBuilder left column and aside carry no-print class", () => {
    const { container } = renderWithIntl(
      <QuoteBuilder
        locale="en"
        packages={FALLBACK_PACKAGES}
        addons={FALLBACK_ADDONS}
        initialPkgSlug="erp-system"
        whatsappNumber="6287873745650"
      />
    );
    // Left column: first div inside the outer grid
    const outerGrid = container.querySelector(".grid");
    const leftCol = outerGrid?.querySelector(":scope > div");
    expect(leftCol?.classList.contains("no-print")).toBe(true);
    // Right aside
    const aside = container.querySelector("aside");
    expect(aside?.classList.contains("no-print")).toBe(true);
  });

  it("switches HeroScopeBlueprint package tabs, toggles Rush math, and updates quote link cleanly", () => {
    renderWithIntl(<HeroScopeBlueprint locale="en" packages={FALLBACK_PACKAGES} />);

    const tablist = screen.getByRole("tablist");
    expect(tablist).toBeInTheDocument();

    const erpTab = screen.getByRole("tab", { name: /Custom ERP/i });
    expect(erpTab).toHaveAttribute("aria-selected", "true");
    const panel = within(screen.getByRole("tabpanel"));
    expect(panel.getByText(/25\.000\.000/)).toBeInTheDocument();
    expect(panel.getByText(/50 working days/)).toBeInTheDocument();

    const landingTab = screen.getByRole("tab", { name: /Landing Page/i });
    fireEvent.click(landingTab);
    expect(landingTab).toHaveAttribute("aria-selected", "true");
    expect(panel.getByText(/1\.500\.000/)).toBeInTheDocument();
    expect(panel.getByText(/5 working days/)).toBeInTheDocument();

    const rushBtn = screen.getByRole("button", { name: /Rush/i });
    fireEvent.click(rushBtn);
    expect(rushBtn).toHaveAttribute("aria-pressed", "true");
    expect(panel.getByText(/4 working days/)).toBeInTheDocument();

    const cta = panel.getByRole("link", { name: /Customize this Quote/i });
    expect(cta).toHaveAttribute("href", "/en/quote?pkg=landing-page&rush=1");
  });

  it("detectBrandLogoPaths returns all logo variants including compressed logomarkPdf", () => {
    const paths = detectBrandLogoPaths();
    expect(paths.logomark).toBe("/kode_pagi_studio_logomark.png");
    expect(paths.logotype).toBe("/kode_pagi_studio_logotype.png");
    expect(paths.transparent).toBe("/kode_pagi_studio_transparent.png");
    expect(paths.logomarkPdf).toBe("/brand/logomark-pdf.png");
  });

  it("SiteFooter renders lazy-loaded logotype image when logotypeSrc is provided", () => {
    renderWithIntl(
      <SiteFooter locale="en" logotypeSrc="/kode_pagi_studio_logotype.png" />
    );
    const img = screen.getByRole("img", { name: /Kode Pagi Studio/i });
    expect(img).toHaveAttribute("loading", "lazy");
  });

  it("QuotationDocument renders compressed studio logomark image with lazy loading", () => {
    const erp = FALLBACK_PACKAGES.find((p) => p.slug === "erp-system")!;
    const quote = buildQuote(erp, [], "standard");
    const vm = buildQuotationViewModel({
      locale: "en",
      quoteCode: "TEST1234",
      pkg: erp,
      addons: [],
      quote,
      recipient: {
        clientName: "Acme Corp",
        companyName: "",
        projectNote: "",
        paymentTerm: "dp_50_50",
      },
    });
    render(<QuotationDocument vm={vm} />);
    const logos = screen.getAllByAltText("Kode Pagi Studio");
    expect(logos.length).toBeGreaterThan(0);
    expect(logos[0]).toHaveAttribute("src", "/brand/logomark-pdf.png");
    expect(logos[0]).toHaveAttribute("loading", "lazy");
  });

  it("sanitizeCatalogText repairs mojibake en-dashes and preserves clean UTF-8", () => {
    expect(sanitizeCatalogText("Rp 2â€“5M")).toBe("Rp 2–5M");
    expect(sanitizeCatalogText("Rp 5 â€“ 15 jt")).toBe("Rp 5 – 15 jt");
    expect(sanitizeCatalogText("Normal text — stays clean")).toBe("Normal text — stays clean");
  });

  it("PackageCard renders corner pace badge, two deliverable preview chips, and inset pricing tray", () => {
    const seo = FALLBACK_PACKAGES.find((p) => p.slug === "seo-starter")!;
    renderWithIntl(<PackageCard pkg={seo} locale="en" perMonthLabel="per month" />);
    expect(screen.getByTestId("package-card-tray")).toBeInTheDocument();
    expect(screen.getByText(/Rush option/i)).toBeInTheDocument();
    expect(screen.getByText(seo.deliverables_en[0])).toBeInTheDocument();
    expect(screen.getByText(seo.deliverables_en[1])).toBeInTheDocument();
  });

  it("SiteFooter organizes Studio and Contact navigation groups with Sunrise Horizon accent bar", () => {
    renderWithIntl(
      <SiteFooter locale="en" logotypeSrc="/kode_pagi_studio_logotype.png" />
    );
    expect(screen.getByTestId("footer-horizon-band")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: /Studio/i })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: /Contact/i })).toBeInTheDocument();
  });

  it("SectionTransition and BrandHorizonDivider render non-line architectural transitions", () => {
    render(
      <>
        <SectionTransition variant="step-warm-to-paper" />
        <BrandHorizonDivider label="01 · PROCESS" />
      </>
    );
    expect(screen.getByTestId("section-transition-step-warm-to-paper")).toBeInTheDocument();
    expect(screen.getByTestId("brand-horizon-crest")).toBeInTheDocument();
  });
});

