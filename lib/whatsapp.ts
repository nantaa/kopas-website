import { formatIDR } from "./pricing";

export interface WhatsAppMessageInput {
  locale: "id" | "en";
  packageName: string;
  addonNames: string[];
  rush: boolean;
  total: number;
  deliveryDays: number;
  quoteUrl?: string;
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

  const lines = isId
    ? [
      "Halo Kode Pagi Studio, saya ingin memesan:",
      `Paket: ${input.packageName}`,
      `Tambahan: ${addonsLine}`,
      `Kilat: ${input.rush ? "Ya" : "Tidak"}`,
      `Perkiraan total: ${formattedTotal}`,
      `Estimasi pengerjaan: ${input.deliveryDays} hari`,
    ]
    : [
      "Hello Kode Pagi Studio, I want to order:",
      `Package: ${input.packageName}`,
      `Add-ons: ${addonsLine}`,
      `Rush: ${input.rush ? "Yes" : "No"}`,
      `Estimated total: ${formattedTotal}`,
      `Estimated delivery: ${input.deliveryDays} days`,
    ];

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

