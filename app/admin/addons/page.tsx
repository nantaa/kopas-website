import { requireAdminUser } from "@/lib/admin-auth";
import { formatIDR } from "@/lib/pricing";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { deactivateAddonAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function AdminAddonsPage() {
  await requireAdminUser();
  const admin = createAdminSupabaseClient();
  const { data: addons } = await admin.from("addons").select("*").order("slug");

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-[var(--color-ink)]">Add-ons</h1>

      <div className="space-y-3">
        {(addons || []).map((a) => (
          <div
            key={a.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-4 text-sm"
          >
            <div>
              <p className="font-display font-bold text-[var(--color-ink)]">
                {a.name_en} / {a.name_id} {!a.is_active && "(Inactive)"}
              </p>
              <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                +{formatIDR(a.price)} · +{a.extra_days} days → {a.target_step_key}
              </p>
            </div>
            {a.is_active && (
              <form action={deactivateAddonAction}>
                <input type="hidden" name="id" value={a.id} />
                <button type="submit" className="btn-secondary text-xs">
                  Deactivate
                </button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

