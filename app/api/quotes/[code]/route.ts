import { NextResponse } from "next/server";
import { jsonError, verifySameOrigin } from "@/lib/api-utils";
import { buildQuote, type AddonData, type PackageData } from "@/lib/pricing";
import { checkRateLimit } from "@/lib/rate-limit";
import { createRequestId } from "@/lib/request-id";
import { quoteCodeSchema, quoteNegotiatePatchSchema } from "@/lib/schemas";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { StepKey } from "@/lib/timeline";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const requestId = createRequestId();

  if (!verifySameOrigin(request)) {
    return jsonError(403, "bad_origin", "Invalid request origin.", requestId);
  }

  const { code } = await context.params;
  if (!quoteCodeSchema.safeParse(code).success) {
    return jsonError(400, "invalid_code", "Invalid quote code format.", requestId);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "invalid_payload", "Malformed JSON body.", requestId);
  }

  const parsed = quoteNegotiatePatchSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "invalid_payload", "Invalid negotiation parameters.", requestId);
  }

  try {
    const allowed = await checkRateLimit(`quotes_neg:${code}`, 8, 3600);
    if (!allowed) {
      return jsonError(429, "rate_limited", "Too many negotiation updates.", requestId);
    }

    const admin = createAdminSupabaseClient();
    const { data: quoteRow } = await admin
      .from("quotes")
      .select("*")
      .eq("code", code)
      .maybeSingle();

    if (!quoteRow) {
      return jsonError(404, "not_found", "Quote not found.", requestId);
    }

    if (new Date(quoteRow.expires_at).getTime() < Date.now()) {
      return jsonError(410, "expired", "Quote has expired.", requestId);
    }

    if (parsed.data.action === "accept_counter") {
      if (quoteRow.agreed_total === null) {
        return jsonError(409, "no_counter", "No counter-offer available to accept.", requestId);
      }

      const { error: updateErr } = await admin
        .from("quotes")
        .update({
          negotiation_status: "accepted",
          status: "contacted",
          total: quoteRow.agreed_total,
          delivery_days: quoteRow.agreed_days ?? quoteRow.delivery_days,
          payment_terms: quoteRow.agreed_payment_terms ?? quoteRow.payment_terms,
        })
        .eq("id", quoteRow.id);

      if (updateErr) {
        return jsonError(500, "server_error", "Could not accept counter-offer.", requestId);
      }

      return NextResponse.json(
        {
          code,
          total: quoteRow.agreed_total,
          deliveryDays: quoteRow.agreed_days ?? quoteRow.delivery_days,
          negotiationStatus: "accepted",
        },
        { status: 200, headers: { "Cache-Control": "no-store", "x-request-id": requestId } }
      );
    }

    const pkgSnap = (quoteRow.package_snapshot || {}) as {
      slug?: string;
      name_id?: string;
      name_en?: string;
      base_price?: number;
      is_monthly?: boolean;
    };
    const addonsSnap = (quoteRow.addons_snapshot || []) as {
      slug: string;
      name_id: string;
      name_en: string;
      price: number;
      extra_days?: number;
      target_step_key?: string;
    }[];
    const timelineSnap = (quoteRow.timeline_snapshot || []) as {
      step_key: StepKey;
      label_id: string;
      label_en: string;
      baseDays?: number;
      days: number;
      addedDays?: number;
      rushCutDays?: number;
    }[];

    const resolvedSteps = timelineSnap.map((s, idx) => ({
      step_key: s.step_key,
      label_id: s.label_id,
      label_en: s.label_en,
      days: s.baseDays ?? Math.max(1, s.days - (s.addedDays || 0) + (s.rushCutDays || 0)),
      sort_order: idx + 1,
    }));

    const pkgData: PackageData = {
      id: String(quoteRow.package_id || "snap"),
      slug: pkgSnap.slug || "package",
      name_id: pkgSnap.name_id || "Paket",
      name_en: pkgSnap.name_en || "Package",
      base_price: Number(pkgSnap.base_price ?? quoteRow.subtotal),
      base_days: resolvedSteps.reduce((acc, s) => acc + s.days, 0),
      is_monthly: Boolean(pkgSnap.is_monthly),
      rush_allowed: !Boolean(pkgSnap.is_monthly),
      steps: resolvedSteps,
    };

    const addonsData: AddonData[] = addonsSnap.map((a) => ({
      id: a.slug,
      slug: a.slug,
      name_id: a.name_id,
      name_en: a.name_en,
      price: Number(a.price),
      extra_days: Number(a.extra_days ?? 0),
      target_step_key: a.target_step_key ?? "build",
    }));

    const nextPace = parsed.data.pace ?? quoteRow.pace ?? "standard";
    const recomputed = buildQuote(pkgData, addonsData, nextPace);

    const { error: patchErr } = await admin
      .from("quotes")
      .update({
        pace: recomputed.pace,
        rush: recomputed.rushApplied,
        subtotal: recomputed.subtotal,
        rush_fee: recomputed.rushFee,
        total: recomputed.total,
        delivery_days: recomputed.deliveryDays,
        timeline_snapshot: recomputed.steps.map((s) => ({
          step_key: s.step_key,
          label_id: s.label_id,
          label_en: s.label_en,
          baseDays: s.baseDays,
          days: s.days,
          addedDays: s.addedDays,
          rushCutDays: s.rushCutDays,
        })),
        payment_terms: parsed.data.paymentTerms ?? quoteRow.payment_terms,
        target_budget:
          parsed.data.targetBudget === undefined
            ? quoteRow.target_budget
            : parsed.data.targetBudget,
        target_launch_date:
          parsed.data.targetLaunchDate === undefined
            ? quoteRow.target_launch_date
            : parsed.data.targetLaunchDate,
        tradeoff_codes: parsed.data.tradeoffCodes ?? quoteRow.tradeoff_codes ?? [],
        negotiation_status: "requested",
        status: "negotiating",
      })
      .eq("id", quoteRow.id);

    if (patchErr) {
      return jsonError(500, "server_error", "Could not update negotiation terms.", requestId);
    }

    return NextResponse.json(
      {
        code,
        total: recomputed.total,
        deliveryDays: recomputed.deliveryDays,
        pace: recomputed.pace,
        negotiationStatus: "requested",
      },
      { status: 200, headers: { "Cache-Control": "no-store", "x-request-id": requestId } }
    );
  } catch {
    return jsonError(500, "server_error", "Internal server error.", requestId);
  }
}

