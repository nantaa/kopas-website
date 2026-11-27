import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/admin-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getAuthenticatedAdmin();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("quotes")
    .select(
      "code, locale, pace, payment_terms, target_budget, target_launch_date, subtotal, rush_fee, total, delivery_days, status, negotiation_status, lead_score, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(500);

  const header =
    "code,locale,pace,payment_terms,target_budget,target_launch_date,subtotal,rush_fee,total,delivery_days,status,negotiation_status,lead_score,created_at";
  const rows = (data || []).map((q) =>
    [
      q.code,
      q.locale,
      q.pace,
      q.payment_terms,
      q.target_budget ?? "",
      q.target_launch_date ?? "",
      q.subtotal,
      q.rush_fee,
      q.total,
      q.delivery_days,
      q.status,
      q.negotiation_status,
      q.lead_score ?? "",
      q.created_at,
    ].join(",")
  );

  return new NextResponse([header, ...rows].join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="kodepagistudio-quotes.csv"',
      "Cache-Control": "no-store",
    },
  });
}

