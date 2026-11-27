import { roundToThousand, type AddonData, type PackageData, type QuoteResult } from "./pricing";
import type { StepKey } from "./timeline";

export type PaymentTermKey =
  | "dp_50_50"
  | "dp_30_70"
  | "milestone_30_40_30"
  | "phased_3x"
  | "full_100"
  | "monthly";

export interface QuotationRecipientDraft {
  clientName: string;
  companyName: string;
  projectNote: string;
  paymentTerm: PaymentTermKey;
}

export interface PaymentTranche {
  label: string;
  percent: number;
  amount: number;
}

export interface RoadmapStepItem {
  index: number;
  stepKey: StepKey;
  label: string;
  days: number;
  startDay: number;
  endDay: number;
  addedDays: number;
  rushCutDays: number;
  bullets: string[];
}

export interface QuotationViewModel {
  locale: "id" | "en";
  referenceCode: string;
  issueDateText: string;
  expiryDateText: string;
  spineText: string;
  recipientTitle: string;
  recipientSubtitle: string;
  executiveSummary: string;
  lineItems: {
    title: string;
    subtitle: string;
    qtyLabel: string;
    unitPrice: number;
    lineTotal: number;
    isAccent?: boolean;
  }[];
  subtotal: number;
  rushFee: number;
  flexibleDiscount: number;
  total: number;
  deliveryDays: number;
  pace: QuoteResult["pace"];
  paymentTermLabel: string;
  tranches: PaymentTranche[];
  roadmapSteps: RoadmapStepItem[];
  deliverables: string[];
  quoteUrl: string | null;
}

export interface BuildQuotationViewModelInput {
  locale: "id" | "en";
  quoteCode: string | null;
  pkg: PackageData & {
    summary_id?: string;
    summary_en?: string;
    deliverables_id?: string[];
    deliverables_en?: string[];
  };
  addons: (AddonData & { description_id?: string; description_en?: string })[];
  quote: QuoteResult;
  recipient: QuotationRecipientDraft;
  issueDateIso?: string;
  expiryDateIso?: string;
  siteOrigin?: string;
}

function formatDateReadable(iso: string, locale: "id" | "en"): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function getPaymentTermLabel(term: PaymentTermKey, locale: "id" | "en"): string {
  const isId = locale === "id";
  const map: Record<PaymentTermKey, string> = {
    dp_50_50: isId ? "DP 50% · Pelunasan 50%" : "50% Deposit · 50% Handover",
    dp_30_70: isId ? "DP 30% · Pelunasan 70%" : "30% Deposit · 70% Handover",
    milestone_30_40_30: isId
      ? "Termin 30% Kickoff · 40% UAT · 30% Rilis"
      : "30% Kickoff · 40% UAT · 30% Launch",
    phased_3x: isId ? "3 Tahap Setara (34% / 33% / 33%)" : "3 Phased Tranches (34% / 33% / 33%)",
    full_100: isId ? "100% Di Awal (Slot Prioritas)" : "100% Upfront (Priority Slot)",
    monthly: isId ? "Tagihan Bulanan Tetap" : "Fixed Monthly Billing",
  };
  return map[term];
}

function buildTranches(
  total: number,
  term: PaymentTermKey,
  locale: "id" | "en"
): PaymentTranche[] {
  const isId = locale === "id";
  const specs: Record<PaymentTermKey, { label: string; pct: number }[]> = {
    dp_50_50: [
      { label: isId ? "Uang muka sebelum brief dimulai" : "Deposit before brief kickoff", pct: 50 },
      { label: isId ? "Pelunasan saat serah terima penuh" : "Balance before full handover", pct: 50 },
    ],
    dp_30_70: [
      { label: isId ? "Uang muka (DP 30%) sebelum pengerjaan" : "Initial deposit (30%) before kickoff", pct: 30 },
      { label: isId ? "Pelunasan (70%) sebelum akses penuh" : "Final balance (70%) before handover", pct: 70 },
    ],
    milestone_30_40_30: [
      { label: isId ? "Tahap 1 — Kickoff & arsitektur" : "Stage 1 — Kickoff & design", pct: 30 },
      { label: isId ? "Tahap 2 — Demo UAT staging" : "Stage 2 — Staging UAT demo", pct: 40 },
      { label: isId ? "Tahap 3 — Go-live & akses penuh" : "Stage 3 — Production go-live", pct: 30 },
    ],
    phased_3x: [
      { label: isId ? "Termin 1 — Brief & fondasi" : "Tranche 1 — Brief & foundation", pct: 34 },
      { label: isId ? "Termin 2 — Modul inti" : "Tranche 2 — Core engineering", pct: 33 },
      { label: isId ? "Termin 3 — QA & rilis produksi" : "Tranche 3 — QA & launch", pct: 33 },
    ],
    full_100: [
      { label: isId ? "Pembayaran penuh di awal" : "Single upfront payment", pct: 100 },
    ],
    monthly: [
      { label: isId ? "Tagihan periode bulan berjalan" : "Monthly recurring cycle", pct: 100 },
    ],
  };

  const parts = specs[term];
  const result: PaymentTranche[] = [];
  let assigned = 0;

  for (let i = 0; i < parts.length; i += 1) {
    const isLast = i === parts.length - 1;
    const amount = isLast ? Math.max(0, total - assigned) : roundToThousand((total * parts[i].pct) / 100);
    assigned += amount;
    result.push({
      label: parts[i].label,
      percent: parts[i].pct,
      amount,
    });
  }

  return result;
}

const STEP_ACTIVITY_MAP: Record<StepKey, { id: string; en: string }> = {
  brief: {
    id: "Pemetaan alur kerja, struktur data, dan penyelarasan kebutuhan tim.",
    en: "Workflow alignment, data structure planning, and requirement sign-off.",
  },
  design: {
    id: "Penyusunan antarmuka, alur layar, dan validasi pengalaman pengguna.",
    en: "UI layouts, component flows, and visual hierarchy validation.",
  },
  build: {
    id: "Pengembangan fitur inti, integrasi database, serta kontrol akses peran.",
    en: "Core feature implementation, database wiring, and access rules.",
  },
  review: {
    id: "Uji coba bersama tim di server staging serta perbaikan sebelum rilis.",
    en: "Team testing in staging environment and pre-launch refinements.",
  },
  launch: {
    id: "Konfigurasi produksi, peluncuran resmi, dan serah terima panduan.",
    en: "Production deployment, handover documentation, and go-live support.",
  },
  onboarding: {
    id: "Penyiapan pemantauan sistem, jadwal cadangan rutin, dan verifikasi akses.",
    en: "Monitoring setup, automated backup scheduling, and access checks.",
  },
};

export function buildQuotationViewModel(
  input: BuildQuotationViewModelInput
): QuotationViewModel {
  const { locale, quoteCode, pkg, addons, quote, recipient } = input;
  const isId = locale === "id";
  const effectiveTerm: PaymentTermKey = pkg.is_monthly ? "monthly" : recipient.paymentTerm;

  const issueIso = input.issueDateIso || new Date().toISOString();
  const expiryIso =
    input.expiryDateIso || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  const referenceCode = quoteCode || "DRAFT";
  const issueDateText = formatDateReadable(issueIso, locale);
  const expiryDateText = formatDateReadable(expiryIso, locale);

  const clientName = recipient.clientName.trim();
  const companyName = recipient.companyName.trim();
  const recipientTitle = companyName
    ? companyName
    : clientName || (isId ? "Klien / Perusahaan" : "Client / Company");
  const recipientSubtitle =
    companyName && clientName ? (isId ? `u.p. ${clientName}` : `Attn: ${clientName}`) : "";

  const pkgName = isId ? pkg.name_id : pkg.name_en;
  const pkgSummary = isId ? pkg.summary_id || pkg.name_id : pkg.summary_en || pkg.name_en;
  const trimmedNote = recipient.projectNote.trim();
  const executiveSummary = trimmedNote ? `${pkgSummary} ${trimmedNote}` : pkgSummary;

  const lineItems: QuotationViewModel["lineItems"] = [
    {
      title: `#01 ${pkgName}`,
      subtitle: pkgSummary,
      qtyLabel: pkg.is_monthly ? (isId ? "1 bln" : "1 mo") : "1",
      unitPrice: pkg.base_price,
      lineTotal: pkg.base_price,
    },
    ...addons.map((addon, idx) => ({
      title: `#0${idx + 2} ${isId ? addon.name_id : addon.name_en}`,
      subtitle: isId
        ? addon.description_id || addon.name_id
        : addon.description_en || addon.name_en,
      qtyLabel: "1",
      unitPrice: addon.price,
      lineTotal: addon.price,
    })),
  ];

  if (quote.rushFee > 0) {
    lineItems.push({
      title: isId ? "Layanan Kilat (+25%)" : "Rush Acceleration (+25%)",
      subtitle: isId
        ? `Percepatan jadwal ${quote.rushSavedDays} hari kerja`
        : `Timeline compressed by ${quote.rushSavedDays} working days`,
      qtyLabel: "1",
      unitPrice: quote.rushFee,
      lineTotal: quote.rushFee,
      isAccent: true,
    });
  }

  if (quote.flexibleDiscount > 0) {
    lineItems.push({
      title: isId ? "Penyesuaian Jadwal Fleksibel (-10%)" : "Flexible Pace Adjustment (-10%)",
      subtitle: isId
        ? `Jadwal longgar menjadi ${quote.deliveryDays} hari kerja`
        : `Extended off-peak schedule (${quote.deliveryDays} working days)`,
      qtyLabel: "1",
      unitPrice: -quote.flexibleDiscount,
      lineTotal: -quote.flexibleDiscount,
      isAccent: true,
    });
  }

  const deliverables = (isId ? pkg.deliverables_id : pkg.deliverables_en) || [];
  let dayCursor = 1;

  const roadmapSteps: RoadmapStepItem[] = quote.steps.map((step, idx) => {
    const startDay = dayCursor;
    const endDay = dayCursor + step.days - 1;
    dayCursor = endDay + 1;

    const matchingAddons = addons
      .filter((a) => a.target_step_key === step.step_key)
      .map((a) => `${isId ? a.name_id : a.name_en} (+${a.extra_days} ${isId ? "hk" : "wd"})`);

    const stepDeliverables: string[] = [];
    if (step.step_key === "build" && deliverables.length > 0) {
      stepDeliverables.push(...deliverables.slice(0, 2));
    } else if (step.step_key === "launch" && deliverables.length > 2) {
      stepDeliverables.push(...deliverables.slice(2));
    } else if (step.step_key === "onboarding" && deliverables.length > 0) {
      stepDeliverables.push(...deliverables);
    }

    return {
      index: idx + 1,
      stepKey: step.step_key,
      label: isId ? step.label_id : step.label_en,
      days: step.days,
      startDay,
      endDay,
      addedDays: step.addedDays,
      rushCutDays: step.rushCutDays,
      bullets: [
        isId ? STEP_ACTIVITY_MAP[step.step_key].id : STEP_ACTIVITY_MAP[step.step_key].en,
        ...stepDeliverables,
        ...matchingAddons,
      ],
    };
  });

  const siteOrigin = input.siteOrigin || "https://kodepagistudio.com";
  const quoteUrl = quoteCode ? `${siteOrigin}/${locale}/q/${quoteCode}` : null;

  return {
    locale,
    referenceCode,
    issueDateText,
    expiryDateText,
    spineText: `KPS // QUOTATION · #${referenceCode} · ${issueDateText.toUpperCase()}`,
    recipientTitle,
    recipientSubtitle,
    executiveSummary,
    lineItems,
    subtotal: quote.subtotal,
    rushFee: quote.rushFee,
    flexibleDiscount: quote.flexibleDiscount,
    total: quote.total,
    deliveryDays: quote.deliveryDays,
    pace: quote.pace,
    paymentTermLabel: getPaymentTermLabel(effectiveTerm, locale),
    tranches: buildTranches(quote.total, effectiveTerm, locale),
    roadmapSteps,
    deliverables,
    quoteUrl,
  };
}

