export type StepKey = "brief" | "design" | "build" | "review" | "launch" | "onboarding";

export interface TimelineStepInput {
  step_key: StepKey;
  label_id: string;
  label_en: string;
  days: number;
  sort_order: number;
}

export interface AddonTimingInput {
  slug: string;
  extra_days: number;
  target_step_key: StepKey | string;
}

export interface ComputedTimelineStep extends TimelineStepInput {
  baseDays: number;
  addedDays: number;
  days: number;
}

export interface TimelineResult {
  steps: ComputedTimelineStep[];
  standardDays: number;
  totalDays: number;
  rushSavedDays: number;
  rushAvailable: boolean;
  rushApplied: boolean;
}

export function buildTimeline(
  baseSteps: TimelineStepInput[],
  addons: AddonTimingInput[],
  rush: boolean,
  rushAllowed: boolean
): TimelineResult {
  const ordered = [...baseSteps].sort((a, b) => a.sort_order - b.sort_order);
  const working: ComputedTimelineStep[] = ordered.map((step) => ({
    ...step,
    baseDays: step.days,
    addedDays: 0,
    days: step.days,
  }));

  if (working.length === 0) {
    return {
      steps: [],
      standardDays: 0,
      totalDays: 0,
      rushSavedDays: 0,
      rushAvailable: false,
      rushApplied: false,
    };
  }

  for (const addon of addons) {
    if (addon.extra_days <= 0) continue;
    let target = working.find((s) => s.step_key === addon.target_step_key);
    if (!target) {
      // Fallback: pick the longest current step (first on tie)
      target = working.reduce((best, curr) => (curr.days > best.days ? curr : best), working[0]);
    }
    target.addedDays += addon.extra_days;
    target.days += addon.extra_days;
  }

  const standardDays = working.reduce((sum, s) => sum + s.days, 0);
  const targetMin = working.length;
  const rushTarget = Math.max(targetMin, Math.ceil(standardDays * 0.7));
  const rushSavedDays = rushAllowed ? Math.max(0, standardDays - rushTarget) : 0;
  const rushAvailable = rushAllowed && rushSavedDays > 0;
  const rushApplied = rush && rushAvailable;

  if (rushApplied) {
    let remaining = standardDays - rushTarget;
    while (remaining > 0) {
      // Always reduce the step with the most days; ties go to earliest sort_order
      let candidate: ComputedTimelineStep | null = null;
      for (const step of working) {
        if (step.days > 1 && (!candidate || step.days > candidate.days)) {
          candidate = step;
        }
      }
      if (!candidate) break;
      candidate.days -= 1;
      remaining -= 1;
    }
  }

  const totalDays = working.reduce((sum, s) => sum + s.days, 0);

  return {
    steps: working,
    standardDays,
    totalDays,
    rushSavedDays,
    rushAvailable,
    rushApplied,
  };
}

