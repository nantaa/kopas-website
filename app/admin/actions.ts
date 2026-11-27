"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdminUser } from "@/lib/admin-auth";
import { adminPackageInputSchema, adminQuoteUpdateSchema } from "@/lib/schemas";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function revalidateCatalogAll() {
  revalidateTag("catalog", "max");
  revalidatePath("/id", "layout");
  revalidatePath("/en", "layout");
  revalidatePath("/admin", "layout");
}

export async function loginAdminAction(
  _prevState: { error: string | null },
  formData: FormData
): Promise<{ error: string | null }> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");

  if (!email || !password) {
    return { error: "Invalid email or password." };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      return { error: "Invalid email or password." };
    }

    const admin = createAdminSupabaseClient();
    const { data: profile } = await admin
      .from("admin_profiles")
      .select("user_id")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (!profile) {
      await supabase.auth.signOut();
      return { error: "Invalid email or password." };
    }
  } catch {
    return { error: "Unable to sign in right now. Check database configuration." };
  }

  redirect("/admin");
}

export async function logoutAdminAction() {
  try {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut();
  } catch {
    // Ignore errors when env vars are unset
  }
  redirect("/admin/login");
}

export async function updateQuoteStatusAction(formData: FormData) {
  await requireAdminUser();
  const rawAgreedTotal = String(formData.get("agreed_total") || "").trim();
  const rawAgreedDays = String(formData.get("agreed_days") || "").trim();
  const rawAgreedTerms = String(formData.get("agreed_payment_terms") || "").trim();
  const rawNegStatus = String(formData.get("negotiation_status") || "").trim();

  const parsed = adminQuoteUpdateSchema.safeParse({
    id: String(formData.get("id") || ""),
    status: String(formData.get("status") || "new"),
    admin_note: formData.get("admin_note") ? String(formData.get("admin_note")) : null,
    negotiation_status: rawNegStatus || undefined,
    agreed_total: rawAgreedTotal ? Number(rawAgreedTotal) : null,
    agreed_days: rawAgreedDays ? Number(rawAgreedDays) : null,
    agreed_payment_terms: rawAgreedTerms ? rawAgreedTerms : null,
  });

  if (!parsed.success) {
    throw new Error("Invalid quote update");
  }

  const admin = createAdminSupabaseClient();
  const { error } = await admin
    .from("quotes")
    .update({
      status: parsed.data.status,
      admin_note: parsed.data.admin_note,
      ...(parsed.data.negotiation_status ? { negotiation_status: parsed.data.negotiation_status } : {}),
      agreed_total: parsed.data.agreed_total ?? null,
      agreed_days: parsed.data.agreed_days ?? null,
      agreed_payment_terms: parsed.data.agreed_payment_terms ?? null,
    })
    .eq("id", parsed.data.id);

  if (error) {
    throw new Error("Failed to update quote");
  }

  revalidatePath("/admin/quotes");
}

export async function savePackageAction(input: unknown) {
  await requireAdminUser();
  const parsed = adminPackageInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Invalid package data" };
  }

  const data = parsed.data;
  const admin = createAdminSupabaseClient();

  const { data: pkgRow, error: pkgErr } = await admin
    .from("packages")
    .upsert(
      {
        id: data.id,
        slug: data.slug,
        category_id: data.category_id,
        name_id: data.name_id,
        name_en: data.name_en,
        summary_id: data.summary_id,
        summary_en: data.summary_en,
        deliverables_id: data.deliverables_id,
        deliverables_en: data.deliverables_en,
        base_price: data.base_price,
        base_days: data.base_days,
        is_monthly: data.is_monthly,
        rush_allowed: data.rush_allowed,
        image_path: data.image_path ?? `/images/packages/${data.slug}.webp`,
        image_alt_id: data.image_alt_id ?? data.name_id,
        image_alt_en: data.image_alt_en ?? data.name_en,
        is_active: data.is_active,
        sort_order: data.sort_order,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    )
    .select("id")
    .single();

  if (pkgErr || !pkgRow) {
    return { ok: false, error: "Could not save package" };
  }

  await admin.from("timeline_steps").delete().eq("package_id", pkgRow.id);
  const { error: stepsErr } = await admin.from("timeline_steps").insert(
    data.steps.map((s) => ({
      package_id: pkgRow.id,
      step_key: s.step_key,
      label_id: s.label_id,
      label_en: s.label_en,
      days: s.days,
      sort_order: s.sort_order,
    }))
  );

  if (stepsErr) {
    return { ok: false, error: "Could not save timeline steps" };
  }

  revalidateCatalogAll();
  return { ok: true };
}

export async function deactivatePackageAction(formData: FormData) {
  await requireAdminUser();
  const id = z.string().uuid().parse(String(formData.get("id") || ""));
  const admin = createAdminSupabaseClient();
  await admin.from("packages").update({ is_active: false }).eq("id", id);
  revalidateCatalogAll();
}

const addonFormSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name_id: z.string().min(2).max(120),
  name_en: z.string().min(2).max(120),
  description_id: z.string().max(240).optional(),
  description_en: z.string().max(240).optional(),
  price: z.number().int().min(0),
  extra_days: z.number().int().min(0),
  target_step_key: z.enum(["brief", "design", "build", "review", "launch", "onboarding"]),
  is_active: z.boolean(),
});

export async function saveAddonAction(input: unknown) {
  await requireAdminUser();
  const parsed = addonFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Invalid add-on data" };
  }
  const admin = createAdminSupabaseClient();
  const { error } = await admin.from("addons").upsert(parsed.data, { onConflict: "slug" });
  if (error) return { ok: false, error: "Could not save add-on" };

  revalidateCatalogAll();
  return { ok: true };
}

export async function deactivateAddonAction(formData: FormData) {
  await requireAdminUser();
  const id = z.string().uuid().parse(String(formData.get("id") || ""));
  const admin = createAdminSupabaseClient();
  await admin.from("addons").update({ is_active: false }).eq("id", id);
  revalidateCatalogAll();
}

