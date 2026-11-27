export type StepKey = "brief" | "design" | "build" | "review" | "launch" | "onboarding";
export type DeliveryPace = "standard" | "rush" | "flexible";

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
  rushCutDays: number;
  days: number;
}

export interface TimelineResult {
  steps: ComputedTimelineStep[];
  pace: DeliveryPace;
  standardDays: number;
  totalDays: number;
  rushSavedDays: number;
  flexibleDays: number;
  rushAvailable: boolean;
  rushApplied: boolean;
}

function getMinFloor(stepKey: StepKey, preRushDays: number): number {
  if (preRushDays <= 1) return 1;
  if (preRushDays === 2 && (stepKey === "design" || stepKey === "build" || stepKey === "review")) {
    return 1;
  }
  const ratio =
    stepKey === "brief" || stepKey === "launch" || stepKey === "onboarding" ? 0.65 : 0.55;
  return Math.max(1, Math.min(preRushDays, Math.ceil(preRushDays * ratio)));
}

function resolveRequestedPace(paceOrRush: DeliveryPace | boolean): DeliveryPace {
  if (typeof paceOrRush === "boolean") {
    return paceOrRush ? "rush" : "standard";
  }
  return paceOrRush;
}

function simulateRush(
  preRushSteps: { step_key: StepKey; days: number; sort_order: number }[],
  rushTarget: number
): { cuts: number[]; rushTotal: number } {
  const days = preRushSteps.map((s) => s.days);
  const floors = preRushSteps.map((s) => getMinFloor(s.step_key, s.days));
  const cuts = preRushSteps.map(() => 0);

  let currentTotal = days.reduce((sum, d) => sum + d, 0);
  let remaining = Math.max(0, currentTotal - rushTarget);

  while (remaining > 0) {
    let bestIdx = -1;
    let bestFraction = -1;

    for (let i = 0; i < days.length; i += 1) {
      const slack = days[i] - floors[i];
      if (slack <= 0) continue;
      const pre = preRushSteps[i].days;
      const fraction = slack / Math.max(1, pre);
      if (
        fraction > bestFraction + 1e-9 ||
        (Math.abs(fraction - bestFraction) <= 1e-9 &&
          bestIdx !== -1 &&
          days[i] > days[bestIdx])
      ) {
        bestFraction = fraction;
        bestIdx = i;
      }
    }

    if (bestIdx === -1) break;
    days[bestIdx] -= 1;
    cuts[bestIdx] += 1;
    currentTotal -= 1;
    remaining -= 1;
  }

  return { cuts, rushTotal: currentTotal };
}

export function buildTimeline(
  baseSteps: TimelineStepInput[],
  addons: AddonTimingInput[],
  paceOrRush: DeliveryPace | boolean,
  rushAllowed: boolean
): TimelineResult {
  const ordered = [...baseSteps].sort((a, b) => a.sort_order - b.sort_order);
  const requestedPace = resolveRequestedPace(paceOrRush);

  if (ordered.length === 0) {
    return {
      steps: [],
      pace: "standard",
      standardDays: 0,
      totalDays: 0,
      rushSavedDays: 0,
      flexibleDays: 0,
      rushAvailable: false,
      rushApplied: false,
    };
  }

  const working: ComputedTimelineStep[] = ordered.map((step) => ({
    ...step,
    baseDays: Math.max(1, step.days),
    addedDays: 0,
    rushCutDays: 0,
    days: Math.max(1, step.days),
  }));

  // Immutable longest step fallback resolved before mutating step days
  const longestBaseIdx = working.reduce(
    (bestIdx, curr, idx, arr) => (curr.baseDays > arr[bestIdx].baseDays ? idx : bestIdx),
    0
  );

  let buildAddonsCount = 0;

  for (const addon of addons) {
    if (addon.extra_days <= 0) continue;
    let targetIdx = working.findIndex((s) => s.step_key === addon.target_step_key);
    if (targetIdx === -1) {
      targetIdx = longestBaseIdx;
    }

    let delta = addon.extra_days;
    if (working[targetIdx].step_key === "build") {
      buildAddonsCount += 1;
      if (buildAddonsCount > 1) {
        delta = Math.max(1, Math.ceil(addon.extra_days * 0.8));
      }
    }

    working[targetIdx].addedDays += delta;
    working[targetIdx].days += delta;
  }

  const standardDays = working.reduce((sum, s) => sum + s.days, 0);
  const flexibleDays = Math.ceil(standardDays * 1.4);

  const floorTotal = working.reduce(
    (sum, s) => sum + getMinFloor(s.step_key, s.days),
    0
  );
  const rushGoal = Math.max(floorTotal, Math.ceil(standardDays * 0.7));
  const rushPreview = simulateRush(
    working.map((s) => ({ step_key: s.step_key, days: s.days, sort_order: s.sort_order })),
    rushGoal
  );

  const rushSavedDays = rushAllowed ? Math.max(0, standardDays - rushPreview.rushTotal) : 0;
  const rushAvailable = rushAllowed && rushSavedDays > 0;

  let activePace: DeliveryPace = "standard";
  if (requestedPace === "rush" && rushAvailable) {
    activePace = "rush";
    for (let i = 0; i < working.length; i += 1) {
      working[i].rushCutDays = rushPreview.cuts[i];
      working[i].days -= rushPreview.cuts[i];
    }
  } else if (requestedPace === "flexible" && rushAllowed) {
    activePace = "flexible";
    let extraToAdd = Math.max(0, flexibleDays - standardDays);
    const totalPre = working.reduce((sum, s) => sum + s.days, 0);
    // Distribute proportionally by step weight; give remainder to longest build/design steps
    const extraAllocated = working.map((s) =>
      Math.floor((extraToAdd * s.days) / Math.max(1, totalPre))
    );
    extraToAdd -= extraAllocated.reduce((a, b) => a + b, 0);
    const priorityOrder = [...working.keys()].sort(
      (a, b) => working[b].days - working[a].days || a - b
    );
    let p = 0;
    while (extraToAdd > 0 && priorityOrder.length > 0) {
      extraAllocated[priorityOrder[p % priorityOrder.length]] += 1;
      extraToAdd -= 1;
      p += 1;
    }
    for (let i = 0; i < working.length; i += 1) {
      working[i].days += extraAllocated[i];
    }
  }

  const totalDays = working.reduce((sum, s) => sum + s.days, 0);

  return {
    steps: working,
    pace: activePace,
    standardDays,
    totalDays,
    rushSavedDays,
    flexibleDays,
    rushAvailable,
    rushApplied: activePace === "rush",
  };
}
