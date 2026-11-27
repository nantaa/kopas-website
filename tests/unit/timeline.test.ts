import { describe, it, expect } from "vitest";
import { buildTimeline, type TimelineStepInput, type AddonTimingInput } from "@/lib/timeline";

const LANDING_STEPS: TimelineStepInput[] = [
  { step_key: "brief", label_id: "Brief & materi", label_en: "Brief & content", days: 1, sort_order: 1 },
  { step_key: "design", label_id: "Desain tata letak", label_en: "Layout design", days: 1, sort_order: 2 },
  { step_key: "build", label_id: "Pengembangan", label_en: "Build", days: 2, sort_order: 3 },
  { step_key: "launch", label_id: "Peluncuran", label_en: "Launch", days: 1, sort_order: 4 },
];

const ERP_STEPS: TimelineStepInput[] = [
  { step_key: "brief", label_id: "Pemetaan proses", label_en: "Workflow modeling", days: 6, sort_order: 1 },
  { step_key: "design", label_id: "Arsitektur UI", label_en: "Role & UI design", days: 8, sort_order: 2 },
  { step_key: "build", label_id: "Pengembangan modul", label_en: "Core module build", days: 25, sort_order: 3 },
  { step_key: "review", label_id: "UAT & uji peran", label_en: "UAT & QA", days: 8, sort_order: 4 },
  { step_key: "launch", label_id: "Deploy & handover", label_en: "Deploy & handover", days: 3, sort_order: 5 },
];

describe("timeline.ts (proportional working-day engine)", () => {
  it("keeps base steps unchanged on standard pace without add-ons", () => {
    const res = buildTimeline(LANDING_STEPS, [], "standard", true);
    expect(res.totalDays).toBe(5);
    expect(res.steps.map((s) => s.days)).toEqual([1, 1, 2, 1]);
    expect(res.rushAvailable).toBe(true);
    expect(res.rushSavedDays).toBe(1);
    expect(res.flexibleDays).toBe(7);
  });

  it("applies 80% parallel overlap for 2nd+ add-ons targeting the same build step", () => {
    const addons: AddonTimingInput[] = [
      { slug: "sso-rbac", extra_days: 5, target_step_key: "build" },
      { slug: "api-integration", extra_days: 6, target_step_key: "build" },
    ];
    // First build add-on adds +5; second build add-on ceil(6 * 0.8) = +5 => +10 total on build (25 -> 35, total 60)
    const res = buildTimeline(ERP_STEPS, addons, "standard", true);
    const buildStep = res.steps.find((s) => s.step_key === "build");
    expect(buildStep?.addedDays).toBe(10);
    expect(buildStep?.days).toBe(35);
    expect(res.totalDays).toBe(60);
  });

  it("distributes rush cuts proportionally across steps without gutting build alone", () => {
    const res = buildTimeline(ERP_STEPS, [], "rush", true);
    // 50d standard * 0.7 = 35d -> proportional with 55% step floor prevents gutting only build
    expect(res.totalDays).toBeLessThan(50);
    expect(res.totalDays).toBeGreaterThanOrEqual(34);
    expect(res.rushSavedDays).toBe(res.standardDays - res.totalDays);

    const designStep = res.steps.find((s) => s.step_key === "design")!;
    const buildStep = res.steps.find((s) => s.step_key === "build")!;
    const reviewStep = res.steps.find((s) => s.step_key === "review")!;

    expect(designStep.rushCutDays).toBeGreaterThan(0);
    expect(reviewStep.rushCutDays).toBeGreaterThan(0);
    expect(buildStep.days).toBeGreaterThanOrEqual(Math.ceil(25 * 0.55));
  });

  it("extends steps to 140% working days cleanly on flexible pace", () => {
    const res = buildTimeline(ERP_STEPS, [], "flexible", true);
    expect(res.pace).toBe("flexible");
    expect(res.totalDays).toBe(70);
    expect(res.steps.reduce((acc, s) => acc + s.days, 0)).toBe(70);
  });

  it("picks fallback step deterministically based on initial baseDays order and keeps rushSavedDays exact", () => {
    const addons: AddonTimingInput[] = [
      { slug: "custom-a", extra_days: 2, target_step_key: "review" },
      { slug: "custom-b", extra_days: 2, target_step_key: "review" },
    ];
    const res = buildTimeline(LANDING_STEPS, addons, "rush", true);
    expect(res.rushSavedDays).toBe(res.standardDays - res.totalDays);
    expect(res.totalDays).toBe(res.steps.reduce((acc, s) => acc + s.days, 0));
  });

  it("never drops any step below 1 day and marks rush/flexible ignored when rushAllowed = false", () => {
    const tightSteps: TimelineStepInput[] = [
      { step_key: "onboarding", label_id: "Onboarding", label_en: "Onboarding", days: 1, sort_order: 1 },
    ];
    const res = buildTimeline(tightSteps, [], "rush", true);
    expect(res.totalDays).toBe(1);
    expect(res.rushSavedDays).toBe(0);
    expect(res.rushAvailable).toBe(false);

    const noRush = buildTimeline(LANDING_STEPS, [], "rush", false);
    expect(noRush.rushAvailable).toBe(false);
    expect(noRush.rushApplied).toBe(false);
    expect(noRush.totalDays).toBe(5);
  });
});
