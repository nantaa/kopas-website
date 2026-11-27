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
                className="rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-5 grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr_auto] items-end"
              >
                <input type="hidden" name="id" value={q.id} />

                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-display font-bold text-[var(--color-ink)]">{q.code}</span>
                    <span className="text-xs uppercase font-bold text-[var(--color-blue-link)]">
                      {q.locale}
                    </span>
                    {q.lead_score !== null && (
                      <span className="rounded bg-[var(--color-bg-warm)] px-2 py-0.5 text-xs font-bold text-[var(--color-ink)] tabular-nums">
                        Score {q.lead_score}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">
                    {pkgSnap.name_en || "Package"} · {formatIDR(q.total)} · {q.delivery_days} days
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                      <option value="contacted">Contacted</option>
                      <option value="closed">Closed</option>
                    </select>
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

                <button type="submit" className="btn-primary text-xs">
                  Save
                </button>
              </form>
            );
          })}
        </div>
      )}
    </div>
  );
}

