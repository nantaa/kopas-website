import { describe, it, expect } from "vitest";
import { buildTimeline, type TimelineStepInput, type AddonTimingInput } from "@/lib/timeline";

const LANDING_STEPS: TimelineStepInput[] = [
  { step_key: "brief", label_id: "Brief & materi", label_en: "Brief & content", days: 1, sort_order: 1 },
  { step_key: "design", label_id: "Desain tata letak", label_en: "Layout design", days: 1, sort_order: 2 },
  { step_key: "build", label_id: "Pengembangan", label_en: "Build", days: 2, sort_order: 3 },
  { step_key: "launch", label_id: "Peluncuran", label_en: "Launch", days: 1, sort_order: 4 },
];

describe("timeline.ts (single source of truth)", () => {
  it("keeps base steps unchanged when no add-ons or rush", () => {
    const res = buildTimeline(LANDING_STEPS, [], false, true);
    expect(res.totalDays).toBe(5);
    expect(res.steps.map((s) => s.days)).toEqual([1, 1, 2, 1]);
    expect(res.rushAvailable).toBe(true);
    expect(res.rushSavedDays).toBe(1);
  });

  it("adds Copywriting (+2 design) and SEO (+1 build) to exact target steps (8 days total)", () => {
    const addons: AddonTimingInput[] = [
      { slug: "copywriting", extra_days: 2, target_step_key: "design" },
      { slug: "seo-basic", extra_days: 1, target_step_key: "build" },
    ];
    const res = buildTimeline(LANDING_STEPS, addons, false, true);
    expect(res.totalDays).toBe(8);
    expect(res.steps.find((s) => s.step_key === "design")?.days).toBe(3);
    expect(res.steps.find((s) => s.step_key === "design")?.addedDays).toBe(2);
    expect(res.steps.find((s) => s.step_key === "build")?.days).toBe(3);
  });

  it("reduces Landing Page + Copywriting (7 days) to 5 days in rush by cutting largest step first and breaking ties by order", () => {
    const addons: AddonTimingInput[] = [
      { slug: "copywriting", extra_days: 2, target_step_key: "design" },
    ];
    const res = buildTimeline(LANDING_STEPS, addons, true, true);
    expect(res.totalDays).toBe(5);
    expect(res.steps.map((s) => s.days)).toEqual([1, 1, 2, 1]);
  });

  it("falls back to longest step when addon target_step_key does not exist in package", () => {
    const addons: AddonTimingInput[] = [
      { slug: "custom", extra_days: 2, target_step_key: "review" },
    ];
    const res = buildTimeline(LANDING_STEPS, addons, false, true);
    expect(res.steps.find((s) => s.step_key === "build")?.days).toBe(4);
    expect(res.totalDays).toBe(7);
  });

  it("never drops any step below 1 day and marks rush unavailable when it saves 0 days", () => {
    const tightSteps: TimelineStepInput[] = [
      { step_key: "onboarding", label_id: "Onboarding", label_en: "Onboarding", days: 1, sort_order: 1 },
    ];
    const res = buildTimeline(tightSteps, [], true, true);
    expect(res.totalDays).toBe(1);
    expect(res.rushSavedDays).toBe(0);
    expect(res.rushAvailable).toBe(false);
  });

  it("disables rush when package sets rushAllowed = false", () => {
    const res = buildTimeline(LANDING_STEPS, [], true, false);
    expect(res.rushAvailable).toBe(false);
    expect(res.totalDays).toBe(5);
  });
});

