import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import enMessages from "@/messages/en.json";
import { FALLBACK_ADDONS, FALLBACK_FINDER_QUESTIONS, FALLBACK_PACKAGES } from "@/lib/fallback-catalog";
import QuoteBuilder from "@/components/quote/QuoteBuilder";
import FinderStepper from "@/components/finder/FinderStepper";
import ConsentBanner from "@/components/analytics/ConsentBanner";
import SiteFooter from "@/components/layout/SiteFooter";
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

  it("renders studio contact links and ensures all 9 fallback packages match step day totals", () => {
    expect(FALLBACK_PACKAGES).toHaveLength(9);
    for (const pkg of FALLBACK_PACKAGES) {
      const stepSum = pkg.steps.reduce((acc, s) => acc + s.days, 0);
      expect(stepSum).toBe(pkg.base_days);
    }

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
});

