import { formatIDR } from "./pricing";
import type { DeliveryPace } from "./timeline";

export interface WhatsAppNegotiationInput {
  targetBudget?: number | null;
  paymentTermsLabel?: string;
  paceLabel?: string;
  targetLaunchDate?: string | null;
  appliedTradeoffs?: string[];
  note?: string;
}

export interface WhatsAppMessageInput {
  locale: "id" | "en";
  packageName: string;
  addonNames: string[];
  rush: boolean;
  pace?: DeliveryPace;
  total: number;
  deliveryDays: number;
  quoteUrl?: string;
  negotiation?: WhatsAppNegotiationInput;
}

export function buildWhatsAppMessage(input: WhatsAppMessageInput): string {
  const formattedTotal = formatIDR(input.total).replace(/\u00a0/g, " ");
  const isId = input.locale === "id";
  const addonsLine =
    input.addonNames.length > 0
      ? input.addonNames.join(", ")
      : isId
        ? "Tidak ada"
        : "None";

  const activePace: DeliveryPace = input.pace ?? (input.rush ? "rush" : "standard");
  const paceLine =
    activePace === "rush"
      ? isId
        ? "Kilat"
        : "Rush"
      : activePace === "flexible"
        ? isId
          ? "Fleksibel (-10%)"
          : "Flexible (-10%)"
        : isId
          ? "Standar"
          : "Standard";

  const lines = isId
    ? [
        "Halo Kode Pagi Studio, saya ingin memesan:",
        `Paket: ${input.packageName}`,
        `Tambahan: ${addonsLine}`,
        `Kecepatan: ${paceLine}`,
        `Perkiraan total: ${formattedTotal}`,
        `Estimasi pengerjaan: ${input.deliveryDays} hari kerja`,
      ]
    : [
        "Hello Kode Pagi Studio, I want to order:",
        `Package: ${input.packageName}`,
        `Add-ons: ${addonsLine}`,
        `Pace: ${paceLine}`,
        `Estimated total: ${formattedTotal}`,
        `Estimated delivery: ${input.deliveryDays} working days`,
      ];

  if (input.negotiation) {
    const neg = input.negotiation;
    const negLines: string[] = [];
    if (neg.targetBudget && neg.targetBudget > 0) {
      const targetFmt = formatIDR(neg.targetBudget).replace(/\u00a0/g, " ");
      negLines.push(isId ? `Target anggaran: ${targetFmt}` : `Target budget: ${targetFmt}`);
    }
    if (neg.paymentTermsLabel) {
      negLines.push(
        isId ? `Termin diusulkan: ${neg.paymentTermsLabel}` : `Proposed terms: ${neg.paymentTermsLabel}`
      );
    }
    if (neg.paceLabel) {
      negLines.push(isId ? `Opsi jadwal: ${neg.paceLabel}` : `Schedule option: ${neg.paceLabel}`);
    }
    if (neg.targetLaunchDate) {
      negLines.push(
        isId ? `Target rilis: ${neg.targetLaunchDate}` : `Target launch: ${neg.targetLaunchDate}`
      );
    }
    if (neg.appliedTradeoffs && neg.appliedTradeoffs.length > 0) {
      negLines.push(
        isId
          ? `Penyesuaian: ${neg.appliedTradeoffs.join(", ")}`
          : `Adjustments: ${neg.appliedTradeoffs.join(", ")}`
      );
    }
    if (neg.note && neg.note.trim()) {
      negLines.push(
        isId ? `Catatan: ${neg.note.trim()}` : `Note: ${neg.note.trim()}`
      );
    }

    if (negLines.length > 0) {
      lines.push("", isId ? "--- Penyesuaian / Negosiasi ---" : "--- Negotiation Request ---");
      lines.push(...negLines);
    }
  }

  if (input.quoteUrl) {
    lines.push(
      isId ? `Tautan penawaran: ${input.quoteUrl}` : `Quote link: ${input.quoteUrl}`
    );
  }

  const full = lines.join("\n");
  return full.length > 1490 ? `${full.slice(0, 1487)}...` : full;
}

export function buildWhatsAppUrl(phoneDigits: string, input: WhatsAppMessageInput): string {
  const sanitizedPhone = phoneDigits.replace(/\D/g, "") || "6287873745650";
  const message = buildWhatsAppMessage(input);
  return `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(message)}`;
}
