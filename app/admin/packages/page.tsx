import { requireAdminUser } from "@/lib/admin-auth";
import { formatIDR } from "@/lib/pricing";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { deactivatePackageAction } from "../actions";
import PackageEditorClient from "@/components/admin/PackageEditorClient";

export const dynamic = "force-dynamic";

export default async function AdminPackagesPage() {
  await requireAdminUser();
  const admin = createAdminSupabaseClient();

  const [{ data: categories }, { data: packages }, { data: steps }] = await Promise.all([
    admin.from("categories").select("*").order("sort_order"),
    admin.from("packages").select("*").order("sort_order"),
    admin.from("timeline_steps").select("*").order("sort_order"),
  ]);

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold text-[var(--color-ink)]">Packages</h1>

      <PackageEditorClient
        categories={categories || []}
        initialPackages={(packages || []).map((p) => ({
          ...p,
          steps: (steps || []).filter((s) => s.package_id === p.id),
        }))}
      />

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[var(--color-ink)]">
          Existing packages
        </h2>
        <div className="space-y-2">
          {(packages || []).map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-4 text-sm"
            >
              <div>
                <p className="font-display font-bold text-[var(--color-ink)]">
                  {p.name_en} / {p.name_id} {!p.is_active && "(Inactive)"}
                </p>
                <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                  {formatIDR(p.base_price)} · {p.base_days} days
                </p>
              </div>
              {p.is_active && (
                <form action={deactivatePackageAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <button type="submit" className="btn-secondary text-xs">
                    Deactivate
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

