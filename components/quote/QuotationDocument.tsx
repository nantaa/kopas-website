import { formatIDR } from "@/lib/pricing";
import type { QuotationViewModel } from "@/lib/quotation-document";

export default function QuotationDocument({ vm }: { vm: QuotationViewModel }) {
  const isId = vm.locale === "id";
  const workingUnit = isId ? "hari kerja" : "working days";

  return (
    <div className="quotation-print-root space-y-6 text-[var(--color-ink)]">
      {/* Page 1: Executive Commercial Quotation */}
      <article className="relative overflow-hidden rounded-[14px] border border-[var(--color-border-strong)] bg-white p-6 sm:p-10 shadow-sm print:rounded-none print:border-0 print:shadow-none">
        {/* Minimalist left rotated spine rail */}
        <aside
          aria-hidden="true"
          className="hidden sm:flex absolute inset-y-6 left-3 w-6 flex-col items-center justify-between border-r border-[var(--color-border)] pr-1.5"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-terracotta)]" />
          <span
            className="text-[9px] font-bold tracking-[0.14em] text-[var(--color-ink-muted)] whitespace-nowrap"
            style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
          >
            {vm.spineText} · PAGE 01/02
          </span>
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-terracotta)]" />
        </aside>

        <div className="sm:pl-8 space-y-6">
          {/* Masthead */}
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-display text-4xl font-bold tracking-tight text-[var(--color-ink)] leading-none">
                quotation<span className="text-[var(--color-cta)]">.</span>
              </p>
              <p className="mt-2 text-xs font-medium text-[var(--color-ink-muted)]">
                {vm.issueDateText}
              </p>
            </div>

            <div className="flex items-start gap-3 text-right">
              <div className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                <p className="font-display text-sm font-bold text-[var(--color-ink)]">
                  Kode Pagi Studio
                </p>
                <p>rifai.aryo@gmail.com</p>
                <p>+62 878-7374-5650 · @rfrynnt</p>
                <p>kodepagistudio.com</p>
              </div>
              <div
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--color-border)] bg-[#F5F6F7]"
              >
                <svg width="20" height="20" viewBox="0 0 64 64" fill="none">
                  <path d="M12 12H48L12 48V12Z" fill="#172536" />
                  <path d="M52 16V52H16L52 16Z" fill="#BD3E22" />
                </svg>
              </div>
            </div>
          </header>

          {/* Sunrise Horizon rule */}
          <div aria-hidden="true" className="grid h-[3px] grid-cols-[60fr_28fr_12fr] overflow-hidden rounded-full">
            <span className="bg-[var(--color-ink)]" />
            <span className="bg-[var(--color-cta)]" />
            <span className="bg-[var(--color-terracotta)]" />
          </div>

          {/* Recipient & Reference Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
                {isId ? "Ditujukan kepada" : "Prepared for"}
              </p>
              <p className="mt-0.5 font-display text-lg font-bold text-[var(--color-ink)]">
                {vm.recipientTitle}
              </p>
              {vm.recipientSubtitle && (
                <p className="text-xs text-[var(--color-ink-muted)]">{vm.recipientSubtitle}</p>
              )}
            </div>

            <div className="sm:text-right space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
                {isId ? "Referensi Penawaran" : "Quote Reference"}
              </p>
              <p className="font-display text-base font-bold text-[var(--color-blue-link)]">
                #{vm.referenceCode}
              </p>
              <p className="text-xs text-[var(--color-ink-muted)]">
                {isId ? `Berlaku hingga ${vm.expiryDateText}` : `Valid until ${vm.expiryDateText}`}
              </p>
            </div>
          </div>

          {/* Summary */}
          <p className="text-xs sm:text-sm leading-relaxed text-[var(--color-ink)]">
            {vm.executiveSummary}
          </p>

          {/* Minimalist Hairline Pricing Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b-2 border-[var(--color-terracotta)] text-[11px] uppercase tracking-wider text-[var(--color-ink-muted)]">
                  <th className="py-2 font-bold">{isId ? "Deskripsi" : "Description"}</th>
                  <th className="py-2 text-center font-bold">Qty</th>
                  <th className="py-2 text-right font-bold">{isId ? "Harga" : "Price"}</th>
                  <th className="py-2 text-right font-bold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {vm.lineItems.map((item) => (
                  <tr key={item.title}>
                    <td className="py-3 pr-3">
                      <p
                        className={`font-semibold ${
                          item.isAccent ? "text-[var(--color-terracotta)]" : "text-[var(--color-ink)]"
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)]">{item.subtitle}</p>
                    </td>
                    <td className="py-3 text-center tabular-nums">{item.qtyLabel}</td>
                    <td className="py-3 text-right tabular-nums whitespace-nowrap">
                      {formatIDR(item.unitPrice)}
                    </td>
                    <td className="py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatIDR(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="ml-auto max-w-xs space-y-1.5 text-xs sm:text-sm">
            <div className="flex justify-between text-[var(--color-ink-muted)]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[var(--color-ink)]">{formatIDR(vm.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[var(--color-ink-muted)]">
              <span>{isId ? "Pajak (Non-PKP)" : "Tax (Excluded)"}</span>
              <span>-</span>
            </div>
            <div className="flex items-baseline justify-between rounded-[8px] bg-[var(--color-bg-warm)] px-3 py-2.5 font-display font-bold text-[var(--color-ink)]">
              <span className="text-xs uppercase tracking-wider">
                {isId ? "Total Investasi" : "Total Investment"}
              </span>
              <span className="text-lg tabular-nums">{formatIDR(vm.total)}</span>
            </div>
          </div>

          {/* Payment Terms & Signature */}
          <div className="grid grid-cols-1 gap-6 border-t border-[var(--color-border)] pt-5 sm:grid-cols-[1.3fr_0.7fr] items-end">
            <div className="space-y-1.5 text-xs text-[var(--color-ink-muted)]">
              <p className="font-bold text-[var(--color-ink)] uppercase tracking-wider text-[11px]">
                {isId ? "Catatan & Termin Pembayaran" : "Notes & Payment Schedule"}
              </p>
              <p>
                • {isId ? "Estimasi pengerjaan" : "Estimated delivery"}:{" "}
                <strong className="text-[var(--color-ink)]">
                  {vm.deliveryDays} {workingUnit}
                </strong>{" "}
                ({vm.paymentTermLabel}).
              </p>
              {vm.tranches.map((tranche) => (
                <p key={tranche.label}>
                  • {tranche.label}:{" "}
                  <strong className="text-[var(--color-ink)] tabular-nums">
                    {formatIDR(tranche.amount)}
                  </strong>{" "}
                  ({tranche.percent}%)
                </p>
              ))}
              {vm.quoteUrl && (
                <p className="pt-1 font-semibold text-[var(--color-blue-link)] break-all">
                  {vm.quoteUrl}
                </p>
              )}
            </div>

            <div className="sm:text-right space-y-4">
              <div className="inline-block border-t border-[var(--color-border-strong)] pt-2 text-xs">
                <p className="font-display font-bold text-[var(--color-ink)]">Rifai Aryo</p>
                <p className="text-[var(--color-ink-muted)]">Kode Pagi Studio</p>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Page 2: Execution Roadmap & Included Deliverables */}
      <article className="relative overflow-hidden rounded-[14px] border border-[var(--color-border-strong)] bg-white p-6 sm:p-10 shadow-sm print:break-before-page print:rounded-none print:border-0 print:shadow-none">
        <aside
          aria-hidden="true"
          className="hidden sm:flex absolute inset-y-6 left-3 w-6 flex-col items-center justify-between border-r border-[var(--color-border)] pr-1.5"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-terracotta)]" />
          <span
            className="text-[9px] font-bold tracking-[0.14em] text-[var(--color-ink-muted)] whitespace-nowrap"
            style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
          >
            {vm.spineText} · PAGE 02/02
          </span>
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-terracotta)]" />
        </aside>

        <div className="sm:pl-8 space-y-6">
          <header className="space-y-1 border-b border-[var(--color-border)] pb-4">
            <p className="font-display text-2xl font-bold text-[var(--color-ink)]">
              execution roadmap<span className="text-[var(--color-cta)]">.</span>
            </p>
            <p className="text-xs font-semibold text-[var(--color-blue-link)]">
              {vm.lineItems[0]?.title} · {vm.deliveryDays} {workingUnit}
            </p>
          </header>

          <ol className="space-y-4 text-xs sm:text-sm">
            {vm.roadmapSteps.map((step) => (
              <li key={step.index} className="space-y-1">
                <p className="font-display font-bold text-[var(--color-ink)]">
                  {step.index}. {step.label}{" "}
                  <span className="font-sans text-xs font-semibold text-[var(--color-ink-muted)] tabular-nums">
                    ({isId ? "Hari" : "Days"} {step.startDay}–{step.endDay} · {step.days}{" "}
                    {isId ? "hk" : "wd"})
                  </span>
                </p>
                <ul className="list-disc pl-5 space-y-0.5 text-xs text-[var(--color-ink-muted)]">
                  {step.bullets.slice(0, 4).map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          {vm.deliverables.length > 0 && (
            <section className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-ink)]">
                {isId ? "Hasil Kerja Utama" : "Included Deliverables"}
              </p>
              <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed">
                {vm.deliverables.join(" · ")}
              </p>
            </section>
          )}
        </div>
      </article>
    </div>
  );
}

