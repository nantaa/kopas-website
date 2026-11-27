"use client";

import { Calendar, Handshake, Sparkles } from "lucide-react";
import { formatIDR, roundToThousand, type AddonData } from "@/lib/pricing";
import { getPaymentTermLabel, type PaymentTermKey } from "@/lib/quotation-document";
import type { DeliveryPace } from "@/lib/timeline";

export interface NegotiationState {
  paymentTerms: PaymentTermKey;
  targetBudget: number | null;
  targetLaunchDate: string | null;
  tradeoffCodes: string[];
  clientOnlyNote: string;
}

interface NegotiationPanelProps {
  locale: "id" | "en";
  isMonthly: boolean;
  rushAllowed: boolean;
  pace: DeliveryPace;
  subtotal: number;
  total: number;
  deliveryDays: number;
  flexibleDays: number;
  activeAddons?: (AddonData & { slug: string })[];
  state: NegotiationState;
  onChange: (next: NegotiationState) => void;
  onSelectPace: (nextPace: DeliveryPace) => void;
  onRemoveAddon?: (slug: string) => void;
  onOpenTrack?: () => void;
  onTradeoffTrack?: (kind: string) => void;
}

function countBusinessDaysUntil(isoDate: string): number {
  const target = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (target <= cursor) return 0;

  let count = 0;
  while (cursor < target && count < 400) {
    cursor.setDate(cursor.getDate() + 1);
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) count += 1;
  }
  return count;
}

export default function NegotiationPanel({
  locale,
  isMonthly,
  rushAllowed,
  pace,
  subtotal,
  total,
  deliveryDays,
  flexibleDays,
  activeAddons = [],
  state,
  onChange,
  onSelectPace,
  onRemoveAddon,
  onOpenTrack,
  onTradeoffTrack,
}: NegotiationPanelProps) {
  const isId = locale === "id";
  const flexibleDiscount = roundToThousand(subtotal * 0.1);
  const availableBusinessDays = state.targetLaunchDate
    ? countBusinessDaysUntil(state.targetLaunchDate)
    : null;
  const hasScheduleConflict =
    availableBusinessDays !== null && availableBusinessDays < deliveryDays;

  const minDate = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().slice(0, 10);
  })();

  const toggleTradeoff = (code: string, kind: string) => {
    const exists = state.tradeoffCodes.includes(code);
    const nextCodes = exists
      ? state.tradeoffCodes.filter((c) => c !== code)
      : [...state.tradeoffCodes, code].slice(0, 6);
    onChange({ ...state, tradeoffCodes: nextCodes });
    if (!exists) onTradeoffTrack?.(kind);
  };

  return (
    <details
      onToggle={(e) => {
        if ((e.currentTarget as HTMLDetailsElement).open) {
          onOpenTrack?.();
        }
      }}
      className="rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-3.5 text-sm"
    >
      <summary className="flex cursor-pointer items-center justify-between gap-2 font-display text-xs font-bold text-[var(--color-ink)]">
        <span className="inline-flex items-center gap-2">
          <Handshake className="h-4 w-4 text-[var(--color-terracotta)]" aria-hidden="true" />
          <span>
            {isId
              ? "Anggaran atau jadwal ketat? Ajukan penyesuaian"
              : "Tight budget or timeline? Adjust & negotiate"}
          </span>
        </span>
      </summary>

      <div className="mt-4 space-y-4 border-t border-[var(--color-border)] pt-3">
        {/* 1. Payment Terms Relief */}
        {!isMonthly && (
          <div className="space-y-1.5">
            <label
              htmlFor="neg-payment-terms"
              className="block text-xs font-bold text-[var(--color-ink)]"
            >
              {isId ? "Skema Termin Pembayaran" : "Payment Milestone Split"}
            </label>
            <select
              id="neg-payment-terms"
              value={state.paymentTerms}
              onChange={(e) => {
                const nextTerm = e.target.value as PaymentTermKey;
                const cleanCodes = state.tradeoffCodes.filter((c) => !c.startsWith("split:"));
                if (nextTerm !== "dp_50_50") {
                  cleanCodes.push(`split:${nextTerm}`);
                  onTradeoffTrack?.("split");
                }
                onChange({ ...state, paymentTerms: nextTerm, tradeoffCodes: cleanCodes.slice(0, 6) });
              }}
              className="w-full rounded-[8px] border border-[var(--color-border-strong)] bg-white px-2.5 py-2 text-xs font-medium"
            >
              <option value="dp_50_50">{getPaymentTermLabel("dp_50_50", locale)}</option>
              <option value="dp_30_70">{getPaymentTermLabel("dp_30_70", locale)}</option>
              {total >= 5_000_000 && (
                <option value="milestone_30_40_30">
                  {getPaymentTermLabel("milestone_30_40_30", locale)}
                </option>
              )}
              {total >= 15_000_000 && (
                <option value="phased_3x">{getPaymentTermLabel("phased_3x", locale)}</option>
              )}
              <option value="full_100">{getPaymentTermLabel("full_100", locale)}</option>
            </select>
          </div>
        )}

        {/* 2. Target Budget + Flexible Off-Peak Toggle */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="neg-target-budget" className="text-xs font-bold text-[var(--color-ink)]">
              {isId ? "Target Anggaran (IDR)" : "Target Budget (IDR)"}
            </label>
            <div className="flex items-center gap-1.5">
              {[0.9, 0.85].map((ratio) => {
                const pctLabel = `-${Math.round((1 - ratio) * 100)}%`;
                const suggested = roundToThousand(total * ratio);
                return (
                  <button
                    key={pctLabel}
                    type="button"
                    onClick={() => onChange({ ...state, targetBudget: suggested })}
                    className="rounded border border-[var(--color-border-strong)] bg-white px-2 py-0.5 text-[11px] font-semibold text-[var(--color-blue-link)] hover:bg-[var(--color-bg-warm)] cursor-pointer"
                  >
                    {pctLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <input
            id="neg-target-budget"
            type="number"
            inputMode="numeric"
            min={0}
            step={100000}
            value={state.targetBudget ?? ""}
            onChange={(e) => {
              const raw = e.target.value.trim();
              onChange({ ...state, targetBudget: raw ? Math.max(0, Number(raw)) : null });
            }}
            placeholder={formatIDR(total)}
            className="w-full rounded-[8px] border border-[var(--color-border-strong)] bg-white px-3 py-2 text-xs tabular-nums"
          />

          {/* Smart Deterministic Trade-off Options */}
          {!isMonthly && rushAllowed && (
            <div className="rounded-[8px] border border-[var(--color-border)] bg-white p-2.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-[var(--color-ink)] inline-flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--color-cta)]" aria-hidden="true" />
                    <span>
                      {isId ? "Jadwal Fleksibel (-10%)" : "Flexible Schedule (-10%)"}
                    </span>
                  </p>
                  <p className="text-[11px] text-[var(--color-ink-muted)]">
                    {isId
                      ? `Hemat ${formatIDR(flexibleDiscount)} jika durasi ${flexibleDays} hari kerja`
                      : `Save ${formatIDR(flexibleDiscount)} with ${flexibleDays} working days`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextPace: DeliveryPace = pace === "flexible" ? "standard" : "flexible";
                    onSelectPace(nextPace);
                    toggleTradeoff("pace:flexible", "pace");
                  }}
                  className={`min-h-[34px] rounded-[8px] border px-2.5 text-xs font-bold cursor-pointer ${
                    pace === "flexible"
                      ? "border-[var(--color-ink)] bg-[var(--color-bg-warm)] text-[var(--color-ink)]"
                      : "border-[var(--color-border-strong)] bg-white text-[var(--color-blue-link)]"
                  }`}
                >
                  {pace === "flexible" ? (isId ? "Aktif" : "Active") : isId ? "Pilih" : "Apply"}
                </button>
              </div>
            </div>
          )}

          {onRemoveAddon && activeAddons.length > 0 && state.targetBudget && state.targetBudget < total && (
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-[var(--color-ink-muted)]">
                {isId ? "Opsi penghematan tambahan:" : "Trim optional add-ons:"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeAddons.map((addon) => (
                  <button
                    key={addon.slug}
                    type="button"
                    onClick={() => {
                      onRemoveAddon(addon.slug);
                      onTradeoffTrack?.("drop_addon");
                    }}
                    className="rounded border border-[var(--color-terracotta)] bg-white px-2 py-1 text-[11px] font-semibold text-[var(--color-terracotta)] hover:bg-[var(--color-bg-warm)] cursor-pointer"
                  >
                    − {isId ? addon.name_id : addon.name_en} (-{formatIDR(addon.price)})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 3. Target Launch Date */}
        <div className="space-y-1.5">
          <label
            htmlFor="neg-launch-date"
            className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-ink)]"
          >
            <Calendar className="h-3.5 w-3.5 text-[var(--color-blue-link)]" aria-hidden="true" />
            <span>{isId ? "Target Tanggal Rilis (Opsional)" : "Target Launch Date (Optional)"}</span>
          </label>
          <input
            id="neg-launch-date"
            type="date"
            min={minDate}
            value={state.targetLaunchDate ?? ""}
            onChange={(e) =>
              onChange({ ...state, targetLaunchDate: e.target.value || null })
            }
            className="w-full rounded-[8px] border border-[var(--color-border-strong)] bg-white px-3 py-2 text-xs"
          />
          {hasScheduleConflict && (
            <p className="text-[11px] font-semibold text-[var(--color-terracotta)]">
              {isId
                ? `Tersisa ${availableBusinessDays} hari kerja (jadwal ini butuh ${deliveryDays} hari kerja). Aktifkan Kilat atau bagi per fase di catatan.`
                : `Only ${availableBusinessDays} working days away (${deliveryDays} required). Switch to Rush or propose phased rollout below.`}
            </p>
          )}
        </div>

        {/* 4. WhatsApp-Only Client Note */}
        <div className="space-y-1">
          <label htmlFor="neg-wa-note" className="block text-xs font-bold text-[var(--color-ink)]">
            {isId ? "Catatan untuk WhatsApp (Maks 160 huruf)" : "WhatsApp Note (Max 160 chars)"}
          </label>
          <input
            id="neg-wa-note"
            type="text"
            maxLength={160}
            value={state.clientOnlyNote}
            onChange={(e) => onChange({ ...state, clientOnlyNote: e.target.value })}
            placeholder={
              isId
                ? "Contoh: Butuh fase gudang rilis duluan bulan depan."
                : "e.g. Need Phase 1 inventory live next month."
            }
            className="w-full rounded-[8px] border border-[var(--color-border-strong)] bg-white px-3 py-2 text-xs"
          />
          <p className="text-[11px] text-[var(--color-ink-muted)]">
            {isId
              ? "Hanya dikirim ke WhatsApp Anda; tidak pernah disimpan ke server kami."
              : "Sent only via WhatsApp; never saved on our servers."}
          </p>
        </div>
      </div>
    </details>
  );
}

