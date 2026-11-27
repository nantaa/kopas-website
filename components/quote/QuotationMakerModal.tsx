"use client";

import { useState } from "react";
import { Download, Printer, RotateCcw, X } from "lucide-react";
import {
  buildQuotationViewModel,
  type PaymentTermKey,
  type QuotationRecipientDraft,
} from "@/lib/quotation-document";
import type { AddonData, PackageData, QuoteResult } from "@/lib/pricing";
import QuotationDocument from "./QuotationDocument";

interface QuotationMakerModalProps {
  open: boolean;
  onClose: () => void;
  locale: "id" | "en";
  quoteCode: string | null;
  onEnsureSavedCode?: () => Promise<string | null>;
  pkg: PackageData & {
    summary_id?: string;
    summary_en?: string;
    deliverables_id?: string[];
    deliverables_en?: string[];
  };
  addons: (AddonData & { description_id?: string; description_en?: string })[];
  quote: QuoteResult;
  initialPaymentTerm?: PaymentTermKey;
  issueDateIso?: string;
  expiryDateIso?: string;
}

const DRAFT_STORAGE_KEY = "kps_quote_recipient_draft";

function loadInitialDraft(defaultTerm: PaymentTermKey): QuotationRecipientDraft {
  if (typeof window !== "undefined") {
    try {
      const saved = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<QuotationRecipientDraft>;
        return {
          clientName: typeof parsed.clientName === "string" ? parsed.clientName : "",
          companyName: typeof parsed.companyName === "string" ? parsed.companyName : "",
          projectNote: typeof parsed.projectNote === "string" ? parsed.projectNote : "",
          paymentTerm: defaultTerm,
        };
      }
    } catch {
      // Ignore storage read errors
    }
  }
  return {
    clientName: "",
    companyName: "",
    projectNote: "",
    paymentTerm: defaultTerm,
  };
}

export default function QuotationMakerModal({
  open,
  onClose,
  locale,
  quoteCode,
  onEnsureSavedCode,
  pkg,
  addons,
  quote,
  initialPaymentTerm = "dp_50_50",
  issueDateIso,
  expiryDateIso,
}: QuotationMakerModalProps) {
  const isId = locale === "id";
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const defaultTerm = pkg.is_monthly ? "monthly" : initialPaymentTerm;
  const [draft, setDraft] = useState<QuotationRecipientDraft>(() =>
    loadInitialDraft(defaultTerm)
  );
  const [customTerm, setCustomTerm] = useState<PaymentTermKey | null>(null);

  const resolvedCode = quoteCode ?? generatedCode;
  const effectiveTerm: PaymentTermKey = pkg.is_monthly
    ? "monthly"
    : customTerm ?? initialPaymentTerm;
  const effectiveDraft: QuotationRecipientDraft = { ...draft, paymentTerm: effectiveTerm };

  const updateDraft = (patch: Partial<QuotationRecipientDraft>) => {
    if (patch.paymentTerm) setCustomTerm(patch.paymentTerm);
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      try {
        sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const clearDraft = () => {
    setCustomTerm(null);
    const empty: QuotationRecipientDraft = {
      clientName: "",
      companyName: "",
      projectNote: "",
      paymentTerm: defaultTerm,
    };
    setDraft(empty);
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  if (!open) return null;

  const siteOrigin =
    typeof window !== "undefined" ? window.location.origin : "https://kodepagistudio.com";

  const vm = buildQuotationViewModel({
    locale,
    quoteCode: resolvedCode,
    pkg,
    addons,
    quote,
    recipient: effectiveDraft,
    issueDateIso,
    expiryDateIso,
    siteOrigin,
  });

  const handleDownloadPdf = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      let codeForPdf = resolvedCode;
      if (!codeForPdf && onEnsureSavedCode) {
        codeForPdf = await onEnsureSavedCode();
        if (codeForPdf) setGeneratedCode(codeForPdf);
      }

      const finalVm = buildQuotationViewModel({
        locale,
        quoteCode: codeForPdf,
        pkg,
        addons,
        quote,
        recipient: effectiveDraft,
        issueDateIso,
        expiryDateIso,
        siteOrigin,
      });

      const { generateQuotationPdfBytes } = await import("@/lib/pdf/generate-quotation-pdf");
      const bytes = await generateQuotationPdfBytes(finalVm);
      const buffer = new ArrayBuffer(bytes.byteLength);
      new Uint8Array(buffer).set(bytes);
      const blob = new Blob([buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `KodePagiStudio-Quotation-${codeForPdf || pkg.slug}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quotation-maker-title"
      className="fixed inset-0 z-50 flex flex-col bg-[var(--color-ink)]/70 p-2 sm:p-6 overflow-y-auto print:static print:bg-white print:p-0"
    >
      <div className="mx-auto w-full max-w-[1160px] rounded-[16px] border-2 border-[var(--color-ink)] bg-[var(--color-surface)] shadow-xl print:border-0 print:bg-white print:shadow-none">
        {/* Top Action Chrome (hidden when printing) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] bg-white px-4 py-3 sm:px-6 rounded-t-[14px]">
          <div>
            <h2
              id="quotation-maker-title"
              className="font-display text-lg font-bold text-[var(--color-ink)]"
            >
              {isId ? "Pembuat Dokumen Penawaran (PDF 2 Halaman)" : "Quotation Document Maker (2-Page PDF)"}
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              {isId
                ? "Detail klien hanya disimpan sementara di browser Anda saat mengunduh PDF."
                : "Client details stay strictly in your browser to generate your local PDF."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="btn-primary text-xs sm:text-sm"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>
                {downloading
                  ? isId
                    ? "Membuat PDF…"
                    : "Generating PDF…"
                  : isId
                    ? "Unduh PDF"
                    : "Download PDF"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary text-xs sm:text-sm"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>{isId ? "Cetak A4" : "Print A4"}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={isId ? "Tutup pratinjau" : "Close preview"}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[10px] border border-[var(--color-border-strong)] bg-white text-[var(--color-ink)] hover:bg-[var(--color-surface)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Workspace Split */}
        <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[320px_minmax(0,1fr)] print:block print:p-0">
          {/* Ephemeral Client Personalization Form */}
          <form
            onSubmit={(e) => e.preventDefault()}
            className="no-print space-y-4 rounded-[12px] border border-[var(--color-border-strong)] bg-white p-4 self-start"
          >
            <div>
              <label
                htmlFor="q-client-name"
                className="block text-xs font-bold text-[var(--color-ink)] mb-1"
              >
                {isId ? "Nama Klien / PIC (Opsional)" : "Client Name / Attn (Optional)"}
              </label>
              <input
                id="q-client-name"
                type="text"
                maxLength={80}
                value={draft.clientName}
                onChange={(e) => updateDraft({ clientName: e.target.value })}
                placeholder={isId ? "Contoh: Budi Santoso" : "e.g. Alex Morgan"}
                className="w-full rounded-[8px] border border-[var(--color-border-strong)] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="q-company-name"
                className="block text-xs font-bold text-[var(--color-ink)] mb-1"
              >
                {isId ? "Perusahaan / Instansi (Opsional)" : "Company / Organization (Optional)"}
              </label>
              <input
                id="q-company-name"
                type="text"
                maxLength={100}
                value={draft.companyName}
                onChange={(e) => updateDraft({ companyName: e.target.value })}
                placeholder={isId ? "Contoh: PT Karya Bersama" : "e.g. Acme Operations Ltd."}
                className="w-full rounded-[8px] border border-[var(--color-border-strong)] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="q-payment-term"
                className="block text-xs font-bold text-[var(--color-ink)] mb-1"
              >
                {isId ? "Termin Pembayaran" : "Payment Schedule"}
              </label>
              <select
                id="q-payment-term"
                disabled={pkg.is_monthly}
                value={effectiveDraft.paymentTerm}
                onChange={(e) => updateDraft({ paymentTerm: e.target.value as PaymentTermKey })}
                className="w-full rounded-[8px] border border-[var(--color-border-strong)] px-3 py-2 text-sm"
              >
                {pkg.is_monthly ? (
                  <option value="monthly">{isId ? "Tagihan Bulanan" : "Monthly Billing"}</option>
                ) : (
                  <>
                    <option value="dp_50_50">
                      {isId ? "DP 50% · Pelunasan 50%" : "50% Deposit · 50% Handover"}
                    </option>
                    <option value="dp_30_70">
                      {isId ? "DP 30% · Pelunasan 70%" : "30% Deposit · 70% Handover"}
                    </option>
                    <option value="milestone_30_40_30">
                      {isId ? "Termin 30% / 40% UAT / 30%" : "30% Kickoff / 40% UAT / 30%"}
                    </option>
                    <option value="phased_3x">
                      {isId ? "3 Tahap Setara (34/33/33%)" : "3 Phased Tranches (34/33/33%)"}
                    </option>
                    <option value="full_100">
                      {isId ? "100% Di Awal (Prioritas)" : "100% Upfront (Priority)"}
                    </option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="q-project-note"
                className="block text-xs font-bold text-[var(--color-ink)] mb-1"
              >
                {isId ? "Catatan Kebutuhan Proyek" : "Executive Scope Note"}
              </label>
              <textarea
                id="q-project-note"
                rows={3}
                maxLength={280}
                value={draft.projectNote}
                onChange={(e) => updateDraft({ projectNote: e.target.value })}
                placeholder={
                  isId
                    ? "Misal: Fokus modul inventori gudang & integrasi cabang."
                    : "e.g. Focus on multi-branch warehouse approvals & PDF export."
                }
                className="w-full rounded-[8px] border border-[var(--color-border-strong)] px-3 py-2 text-sm"
              />
            </div>

            <button
              type="button"
              onClick={clearDraft}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-terracotta)] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isId ? "Bersihkan data pribadi" : "Clear personal details"}</span>
            </button>
          </form>

          {/* Live 2-Page A4 Sheet Preview */}
          <div className="min-w-0">
            <QuotationDocument vm={vm} />
          </div>
        </div>
      </div>
    </div>
  );
}
