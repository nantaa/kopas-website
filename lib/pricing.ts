import {
  buildTimeline,
  type ComputedTimelineStep,
  type DeliveryPace,
  type StepKey,
  type TimelineStepInput,
} from "./timeline";

export interface PackageData {
  id: string;
  slug: string;
  name_id: string;
  name_en: string;
  base_price: number;
  base_days: number;
  is_monthly: boolean;
  rush_allowed: boolean;
  steps: TimelineStepInput[];
}

export interface AddonData {
  id: string;
  slug: string;
  name_id: string;
  name_en: string;
  price: number;
  extra_days: number;
  target_step_key: StepKey | string;
}

export interface QuoteLineItem {
  slug: string;
  label_id: string;
  label_en: string;
  amount: number;
}

export interface QuoteResult {
  lineItems: QuoteLineItem[];
  pace: DeliveryPace;
  subtotal: number;
  rushFee: number;
  flexibleDiscount: number;
  total: number;
  deliveryDays: number;
  standardDays: number;
  flexibleDays: number;
  rushSavedDays: number;
  rushAvailable: boolean;
  rushApplied: boolean;
  steps: ComputedTimelineStep[];
}

export function roundToThousand(amount: number): number {
  return Math.round(amount / 1000) * 1000;
}

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function buildQuote(
  pkg: PackageData,
  addons: AddonData[],
  paceOrRush: DeliveryPace | boolean
): QuoteResult {
  const effectiveRushAllowed = pkg.rush_allowed && !pkg.is_monthly;
  const timeline = buildTimeline(pkg.steps, addons, paceOrRush, effectiveRushAllowed);

  const lineItems: QuoteLineItem[] = [
    {
      slug: pkg.slug,
      label_id: pkg.name_id,
      label_en: pkg.name_en,
      amount: pkg.base_price,
    },
    ...addons.map((a) => ({
      slug: a.slug,
      label_id: a.name_id,
      label_en: a.name_en,
      amount: a.price,
    })),
  ];

  const addonsTotal = addons.reduce((sum, a) => sum + a.price, 0);
  const subtotal = pkg.base_price + addonsTotal;
  const rushFee = timeline.pace === "rush" ? roundToThousand(subtotal * 0.25) : 0;
  const flexibleDiscount = timeline.pace === "flexible" ? roundToThousand(subtotal * 0.1) : 0;
  const total = Math.max(0, subtotal + rushFee - flexibleDiscount);

  return {
    lineItems,
    pace: timeline.pace,
    subtotal,
    rushFee,
    flexibleDiscount,
    total,
    deliveryDays: timeline.totalDays,
    standardDays: timeline.standardDays,
    flexibleDays: timeline.flexibleDays,
    rushSavedDays: timeline.rushSavedDays,
    rushAvailable: timeline.rushAvailable,
    rushApplied: timeline.rushApplied,
    steps: timeline.steps,
  };
}
