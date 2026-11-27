import { requireAdminUser } from "@/lib/admin-auth";
import { formatIDR } from "@/lib/pricing";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { updateQuoteStatusAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function AdminQuotesPage() {
  await requireAdminUser();
  const admin = createAdminSupabaseClient();

  const { data: quotes } = await admin
    .from("quotes")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-[var(--color-ink)]">Saved quotes</h1>
        <a
          href="/api/admin/quotes-csv"
          download="kodepagistudio-quotes.csv"
          className="btn-secondary text-xs"
        >
          Export CSV
        </a>
      </div>

      {!quotes || quotes.length === 0 ? (
        <p className="rounded-[12px] border border-[var(--color-border)] p-6 text-sm text-[var(--color-ink-muted)]">
          No quotes saved yet.
        </p>
      ) : (
        <div className="space-y-4">
          {quotes.map((q) => {
            const pkgSnap = (q.package_snapshot || {}) as { name_en?: string };
            return (
              <form
                key={q.id}
                action={updateQuoteStatusAction}
                className="rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-5 space-y-4"
              >
                <input type="hidden" name="id" value={q.id} />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display font-bold text-[var(--color-ink)]">{q.code}</span>
                      <span className="text-xs uppercase font-bold text-[var(--color-blue-link)]">
                        {q.locale}
                      </span>
                      {q.lead_score !== null && (
                        <span className="rounded bg-[var(--color-bg-warm)] px-2 py-0.5 text-xs font-bold text-[var(--color-ink)] tabular-nums">
                          Score {q.lead_score}
                        </span>
                      )}
                      {q.negotiation_status && q.negotiation_status !== "none" && (
                        <span className="rounded bg-[var(--color-surface)] border border-[var(--color-terracotta)] px-2 py-0.5 text-xs font-bold text-[var(--color-terracotta)]">
                          Nego: {q.negotiation_status}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[var(--color-ink)]">
                      {pkgSnap.name_en || "Package"} · {formatIDR(q.total)} · {q.delivery_days} working days ({q.pace || "standard"} · {q.payment_terms || "dp_50_50"})
                    </p>
                    {(q.target_budget || q.target_launch_date || (q.tradeoff_codes && q.tradeoff_codes.length > 0)) && (
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        {q.target_budget ? `Target Budget: ${formatIDR(q.target_budget)} · ` : ""}
                        {q.target_launch_date ? `Launch: ${q.target_launch_date} · ` : ""}
                        {q.tradeoff_codes?.length ? `Trade-offs: ${q.tradeoff_codes.join(", ")}` : ""}
                      </p>
                    )}
                  </div>

                  <button type="submit" className="btn-primary text-xs">
                    Save
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <label
                      htmlFor={`status-${q.id}`}
                      className="block text-xs font-semibold text-[var(--color-ink-muted)] mb-1"
                    >
                      Status
                    </label>
                    <select
                      id={`status-${q.id}`}
                      name="status"
                      defaultValue={q.status}
                      className="w-full rounded-[8px] border border-[var(--color-border-strong)] px-2.5 py-2 text-sm"
                    >
                      <option value="new">New</option>
                      <option value="negotiating">Negotiating</option>
                      <option value="contacted">Contacted</option>
                      <option value="won">Won</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`neg-${q.id}`}
                      className="block text-xs font-semibold text-[var(--color-ink-muted)] mb-1"
                    >
                      Negotiation State
                    </label>
                    <select
                      id={`neg-${q.id}`}
                      name="negotiation_status"
                      defaultValue={q.negotiation_status ?? "none"}
                      className="w-full rounded-[8px] border border-[var(--color-border-strong)] px-2.5 py-2 text-sm"
                    >
                      <option value="none">None</option>
                      <option value="requested">Requested</option>
                      <option value="counter_sent">Counter Sent</option>
                      <option value="accepted">Accepted</option>
                      <option value="declined">Declined</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`agreed-total-${q.id}`}
                      className="block text-xs font-semibold text-[var(--color-ink-muted)] mb-1"
                    >
                      Counter Total (IDR)
                    </label>
                    <input
                      id={`agreed-total-${q.id}`}
                      name="agreed_total"
                      type="number"
                      min={0}
                      defaultValue={q.agreed_total ?? ""}
                      placeholder="Optional"
                      className="w-full rounded-[8px] border border-[var(--color-border-strong)] px-2.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`agreed-days-${q.id}`}
                      className="block text-xs font-semibold text-[var(--color-ink-muted)] mb-1"
                    >
                      Counter Days
                    </label>
                    <input
                      id={`agreed-days-${q.id}`}
                      name="agreed_days"
                      type="number"
                      min={1}
                      defaultValue={q.agreed_days ?? ""}
                      placeholder="Optional"
                      className="w-full rounded-[8px] border border-[var(--color-border-strong)] px-2.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`note-${q.id}`}
                      className="block text-xs font-semibold text-[var(--color-ink-muted)] mb-1"
                    >
                      Private note
                    </label>
                    <input
                      id={`note-${q.id}`}
                      name="admin_note"
                      type="text"
                      defaultValue={q.admin_note ?? ""}
                      placeholder="Optional note"
                      className="w-full rounded-[8px] border border-[var(--color-border-strong)] px-2.5 py-2 text-sm"
                    />
                  </div>
                </div>
              </form>
            );
          })}
        </div>
      )}
    </div>
  );
}

