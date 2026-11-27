import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "./supabase/server";
import { createAdminSupabaseClient } from "./supabase/admin";

export async function getAuthenticatedAdmin() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    const admin = createAdminSupabaseClient();
    const { data: profile } = await admin
      .from("admin_profiles")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!profile) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireAdminUser() {
  const user = await getAuthenticatedAdmin();
  if (!user) {
    redirect("/admin/login");
  }
  return user;
}

