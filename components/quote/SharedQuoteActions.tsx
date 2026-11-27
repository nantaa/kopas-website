"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, FileText, MessageCircle } from "lucide-react";
import { buildQuote, formatIDR, type AddonData, type PackageData } from "@/lib/pricing";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getPaymentTermLabel, type PaymentTermKey } from "@/lib/quotation-document";
import type { DeliveryPace } from "@/lib/timeline";
import { useConsent } from "@/components/analytics/ConsentProvider";
import NegotiationPanel, { type NegotiationState } from "./NegotiationPanel";
import QuotationMakerModal from "./QuotationMakerModal";

interface SharedQuoteActionsProps {
  locale: "id" | "en";
  quoteCode: string;
  isExpired: boolean;
  rebuildQuery: string;
  pkg: PackageData & {
    summary_id?: string;
    summary_en?: string;
    deliverables_id?: string[];
    deliverables_en?: string[];
  };
  addons: (AddonData & { description_id?: string; description_en?: string })[];
  initialPace: DeliveryPace;
  initialPaymentTerms: PaymentTermKey;
  initialTargetBudget: number | null;
  initialTargetLaunchDate: string | null;
  initialTradeoffCodes: string[];
  initialNegotiationStatus: "none" | "requested" | "counter_sent" | "accepted" | "declined";
  agreedTotal: number | null;
  agreedDays: number | null;
  agreedPaymentTerms: PaymentTermKey | null;
  issueDateIso: string;
  expiryDateIso: string;
  whatsappNumber: string;
}

export default function SharedQuoteActions({
  locale,
  quoteCode,
  isExpired,
  rebuildQuery,
  pkg,
  addons,
  initialPace,
  initialPaymentTerms,
  initialTargetBudget,
  initialTargetLaunchDate,
  initialTradeoffCodes,
  initialNegotiationStatus,
  agreedTotal,
  agreedDays,
  agreedPaymentTerms,
  issueDateIso,
  expiryDateIso,
  whatsappNumber,
}: SharedQuoteActionsProps) {
  const isId = locale === "id";
  const { track } = useConsent();

  const [pace, setPace] = useState<DeliveryPace>(initialPace);
  const [negStatus, setNegStatus] = useState(initialNegotiationStatus);
  const [negState, setNegState] = useState<NegotiationState>({
    paymentTerms: agreedPaymentTerms ?? initialPaymentTerms,
    targetBudget: initialTargetBudget,
    targetLaunchDate: initialTargetLaunchDate,
    tradeoffCodes: initialTradeoffCodes,
    clientOnlyNote: "",
  });
  const [pdfOpen, setPdfOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const computedQuote = buildQuote(pkg, addons, pace);
  const displayTotal =
    negStatus === "accepted" && agreedTotal !== null ? agreedTotal : computedQuote.total;
  const displayDays =
    negStatus === "accepted" && agreedDays !== null ? agreedDays : computedQuote.deliveryDays;

  const effectiveQuote =
    displayTotal === computedQuote.total && displayDays === computedQuote.deliveryDays
      ? computedQuote
      : { ...computedQuote, total: displayTotal, deliveryDays: displayDays };

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://kodepagistudio.com";
  const quoteUrl = `${origin}/${locale}/q/${quoteCode}`;

  const handleSubmitNegotiation = async () => {
    if (busy || isExpired) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/quotes/${quoteCode}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "propose",
          pace,
          paymentTerms: negState.paymentTerms,
          targetBudget: negState.targetBudget,
          targetLaunchDate: negState.targetLaunchDate,
          tradeoffCodes: negState.tradeoffCodes,
        }),
      });
      if (res.ok) {
        setNegStatus("requested");
        setStatusMessage(
          isId
            ? "Usulan penyesuaian tersimpan di penawaran ini."
            : "Negotiation proposal saved to this quote."
        );
        track(
          {
            name: "quote_negotiated",
            props: {
              slug: pkg.slug,
              payment_terms: negState.paymentTerms,
              has_target_budget: Boolean(negState.targetBudget),
            },
            path: `/${locale}/q/${quoteCode}`,
            locale,
          },
          true
        );
      } else {
        setStatusMessage(
          isId ? "Gagal memperbarui penawaran." : "Could not update negotiation terms."
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptCounter = async () => {
    if (busy || agreedTotal === null) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/quotes/${quoteCode}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept_counter" }),
      });
      if (res.ok) {
        setNegStatus("accepted");
        setStatusMessage(
          isId
            ? "Kesepakatan diterima. Lanjutkan konfirmasi di WhatsApp."
            : "Counter-offer accepted. Confirm kickoff on WhatsApp."
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const hasNegotiationInput =
    Boolean(negState.targetBudget) ||
    Boolean(negState.targetLaunchDate) ||
    Boolean(negState.clientOnlyNote.trim()) ||
    pace === "flexible" ||
    (negState.paymentTerms !== "dp_50_50" && negState.paymentTerms !== "monthly");

  const waHref = buildWhatsAppUrl(whatsappNumber, {
    locale,
    packageName: isId ? pkg.name_id : pkg.name_en,
    addonNames: addons.map((a) => (isId ? a.name_id : a.name_en)),
    rush: pace === "rush",
    pace,
    total: displayTotal,
    deliveryDays: displayDays,
    quoteUrl,
    negotiation: hasNegotiationInput
      ? {
          targetBudget: negState.targetBudget,
          paymentTermsLabel: getPaymentTermLabel(negState.paymentTerms, locale),
          paceLabel:
            pace === "flexible"
              ? isId
                ? `Fleksibel (${displayDays} hari kerja)`
                : `Flexible (${displayDays} working days)`
              : undefined,
          targetLaunchDate: negState.targetLaunchDate,
          appliedTradeoffs: negState.tradeoffCodes,
          note: negState.clientOnlyNote,
        }
      : undefined,
  });

  if (isExpired) {
    return (
      <div className="space-y-4">
        <Link href={`/${locale}/quote?${rebuildQuery}`} className="btn-primary text-sm">
          {isId ? "Buat ulang dengan harga terbaru" : "Rebuild with current prices"}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 no-print">
      {negStatus === "counter_sent" && agreedTotal !== null && (
        <div className="rounded-[12px] border-2 border-[var(--color-blue-link)] bg-[var(--color-surface)] p-4 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-blue-link)]">
            {isId ? "Balasan Penawaran Studio Siap" : "Studio Counter-Offer Ready"}
          </p>
          <p className="font-display text-xl font-bold text-[var(--color-ink)] tabular-nums">
            {formatIDR(agreedTotal)} · {agreedDays ?? displayDays}{" "}
            {isId ? "hari kerja" : "working days"}
          </p>
          {agreedPaymentTerms && (
            <p className="text-xs text-[var(--color-ink-muted)]">
              {getPaymentTermLabel(agreedPaymentTerms, locale)}
            </p>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={handleAcceptCounter}
            className="btn-primary text-xs mt-1"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>{isId ? "Setujui Penawaran Ini" : "Accept Counter-Offer"}</span>
          </button>
        </div>
      )}

      {negStatus === "accepted" && (
        <p className="rounded-[10px] border border-[var(--color-success)] bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
          {isId
            ? "Penyesuaian telah disepakati bersama."
            : "Terms have been mutually agreed."}
        </p>
      )}

      <NegotiationPanel
        locale={locale}
        isMonthly={pkg.is_monthly}
        rushAllowed={pkg.rush_allowed}
        pace={pace}
        subtotal={computedQuote.subtotal}
        total={displayTotal}
        deliveryDays={displayDays}
        flexibleDays={computedQuote.flexibleDays}
        state={negState}
        onChange={setNegState}
        onSelectPace={(next) => setPace(next)}
      />

      {hasNegotiationInput && (
        <button
          type="button"
          disabled={busy}
          onClick={handleSubmitNegotiation}
          className="btn-secondary w-full text-xs"
        >
          {busy
            ? isId
              ? "Menyimpan penyesuaian…"
              : "Saving proposal…"
            : isId
              ? "Simpan Usulan Negosiasi ke Tautan Ini"
              : "Save Negotiation Proposal to Link"}
        </button>
      )}

      {statusMessage && (
        <p role="status" className="text-xs font-semibold text-[var(--color-blue-link)]">
          {statusMessage}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <a
          href={waHref}
          onClick={() =>
            track(
              {
                name: "whatsapp_click",
                props: { source: hasNegotiationInput ? "shared_quote_negotiate" : "shared_quote" },
                path: `/${locale}/q/${quoteCode}`,
                locale,
              },
              true
            )
          }
          className="btn-primary text-sm"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>
            {hasNegotiationInput
              ? isId
                ? "Negosiasi lewat WhatsApp"
                : "Negotiate via WhatsApp"
              : isId
                ? "Kirim lewat WhatsApp"
                : "Send via WhatsApp"}
          </span>
        </a>

        <button
          type="button"
          onClick={() => setPdfOpen(true)}
          className="btn-secondary text-sm"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>{isId ? "Unduh Quotation PDF" : "Download Quotation PDF"}</span>
        </button>

        <Link
          href={`/${locale}/quote`}
          className="min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--color-blue-link)] hover:underline"
        >
          {isId ? "Buat penawaran baru" : "Build a new quote"}
        </Link>
      </div>

      <QuotationMakerModal
        open={pdfOpen}
        onClose={() => setPdfOpen(false)}
        locale={locale}
        quoteCode={quoteCode}
        pkg={pkg}
        addons={addons}
        quote={effectiveQuote}
        initialPaymentTerm={negState.paymentTerms}
        issueDateIso={issueDateIso}
        expiryDateIso={expiryDateIso}
      />
    </div>
  );
}

