import { NextResponse } from "next/server";
import { jsonError, verifySameOrigin } from "@/lib/api-utils";
import { computeLeadScore } from "@/lib/lead-score";
import { buildQuote, type AddonData, type PackageData } from "@/lib/pricing";
import { generateUniqueQuoteCode } from "@/lib/quote-code";
import { checkRateLimit } from "@/lib/rate-limit";
import { createRequestId } from "@/lib/request-id";
import { quotePayloadSchema } from "@/lib/schemas";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { DeliveryPace, StepKey } from "@/lib/timeline";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = createRequestId();

  if (!verifySameOrigin(request)) {
    return jsonError(403, "bad_origin", "Invalid request origin.", requestId);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "invalid_payload", "Malformed JSON request body.", requestId);
  }

  const parsed = quotePayloadSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "invalid_payload", "Invalid quote selection payload.", requestId);
  }

  const {
    packageSlug,
    addonSlugs,
    rush,
    pace,
    paymentTerms,
    targetBudget,
    targetLaunchDate,
    tradeoffCodes,
    locale,
    requestId: clientRequestId,
    sessionId,
  } = parsed.data;

  const requestedPace: DeliveryPace = pace ?? (rush ? "rush" : "standard");

  try {
    const allowedSession = await checkRateLimit(`quotes:${sessionId || "anon"}`, 10, 3600);
    const allowedGlobal = await checkRateLimit("global:quotes", 200, 3600);
    if (!allowedSession || !allowedGlobal) {
      return jsonError(429, "rate_limited", "Too many quote requests. Try again soon.", requestId);
    }

    const admin = createAdminSupabaseClient();

    const { data: existingQuote } = await admin
      .from("quotes")
      .select("code, total, delivery_days, expires_at")
      .eq("request_id", clientRequestId)
      .maybeSingle();

    if (existingQuote) {
      return NextResponse.json(
        {
          code: existingQuote.code,
          total: existingQuote.total,
          deliveryDays: existingQuote.delivery_days,
          expiresAt: existingQuote.expires_at,
        },
        {
          status: 200,
          headers: { "Cache-Control": "no-store", "x-request-id": requestId },
        }
      );
    }

    const { data: pkgRow, error: pkgErr } = await admin
      .from("packages")
      .select("*")
      .eq("slug", packageSlug)
      .eq("is_active", true)
      .maybeSingle();

    if (pkgErr || !pkgRow) {
      return jsonError(404, "unknown_item", "Selected package does not exist.", requestId);
    }

    if (requestedPace === "rush" && (!pkgRow.rush_allowed || pkgRow.is_monthly)) {
      return jsonError(
        422,
        "rush_not_allowed",
        "Rush delivery is not available for this package.",
        requestId
      );
    }

    const [{ data: stepRows }, { data: linkRows }] = await Promise.all([
      admin
        .from("timeline_steps")
        .select("*")
        .eq("package_id", pkgRow.id)
        .order("sort_order"),
      admin.from("package_addons").select("addon_id").eq("package_id", pkgRow.id),
    ]);

    const allowedAddonIds = new Set((linkRows || []).map((l) => String(l.addon_id)));
    let chosenAddons: (AddonData & { description_id?: string | null; description_en?: string | null })[] = [];

    if (addonSlugs.length > 0) {
      const { data: addonRows } = await admin
        .from("addons")
        .select("*")
        .in("slug", addonSlugs)
        .eq("is_active", true);

      if (!addonRows || addonRows.length !== addonSlugs.length) {
        return jsonError(404, "unknown_item", "One or more selected add-ons were not found.", requestId);
      }

      for (const a of addonRows) {
        if (!allowedAddonIds.has(String(a.id))) {
          return jsonError(
            409,
            "addon_not_allowed",
            "An add-on is not available for the selected package.",
            requestId
          );
        }
      }

      chosenAddons = addonRows.map((a) => ({
        id: String(a.id),
        slug: String(a.slug),
        name_id: String(a.name_id),
        name_en: String(a.name_en),
        description_id: a.description_id ? String(a.description_id) : null,
        description_en: a.description_en ? String(a.description_en) : null,
        price: Number(a.price),
        extra_days: Number(a.extra_days),
        target_step_key: String(a.target_step_key),
      }));
    }

    const packageData: PackageData = {
      id: String(pkgRow.id),
      slug: String(pkgRow.slug),
      name_id: String(pkgRow.name_id),
      name_en: String(pkgRow.name_en),
      base_price: Number(pkgRow.base_price),
      base_days: Number(pkgRow.base_days),
      is_monthly: Boolean(pkgRow.is_monthly),
      rush_allowed: Boolean(pkgRow.rush_allowed),
      steps: (stepRows || []).map((s) => ({
        step_key: s.step_key as StepKey,
        label_id: String(s.label_id),
        label_en: String(s.label_en),
        days: Number(s.days),
        sort_order: Number(s.sort_order),
      })),
    };

    const computed = buildQuote(packageData, chosenAddons, requestedPace);
    const code = await generateUniqueQuoteCode(async (candidate) => {
      const { data } = await admin.from("quotes").select("id").eq("code", candidate).maybeSingle();
      return Boolean(data);
    });

    let usedFinder = false;
    if (sessionId) {
      const { data: finderEv } = await admin
        .from("events")
        .select("id")
        .eq("session_id", sessionId)
        .eq("name", "finder_completed")
        .limit(1)
        .maybeSingle();
      usedFinder = Boolean(finderEv);
    }

    const effectivePaymentTerms = pkgRow.is_monthly
      ? "monthly"
      : paymentTerms ?? "dp_50_50";
    const isNegotiationRequested =
      Boolean(targetBudget && targetBudget > 0) ||
      Boolean(targetLaunchDate) ||
      Boolean(tradeoffCodes && tradeoffCodes.length > 0) ||
      computed.pace === "flexible" ||
      (effectivePaymentTerms !== "dp_50_50" && effectivePaymentTerms !== "monthly");

    const baseLeadScore = computeLeadScore({
      total: computed.total,
      rush: computed.rushApplied,
      addonsCount: chosenAddons.length,
      usedFinder,
      clickedWhatsApp: false,
      hasSession: Boolean(sessionId),
    });
    const budgetBoost =
      targetBudget && computed.total > 0 && targetBudget >= computed.total * 0.8 ? 10 : 0;
    const leadScore = Math.min(100, baseLeadScore + budgetBoost);

    const { data: inserted, error: insertErr } = await admin
      .from("quotes")
      .insert({
        code,
        request_id: clientRequestId,
        package_id: packageData.id,
        package_snapshot: {
          slug: packageData.slug,
          name_id: packageData.name_id,
          name_en: packageData.name_en,
          summary_id: String(pkgRow.summary_id),
          summary_en: String(pkgRow.summary_en),
          deliverables_id: Array.isArray(pkgRow.deliverables_id) ? pkgRow.deliverables_id : [],
          deliverables_en: Array.isArray(pkgRow.deliverables_en) ? pkgRow.deliverables_en : [],
          base_price: packageData.base_price,
          is_monthly: packageData.is_monthly,
        },
        addons_snapshot: chosenAddons.map((a) => ({
          slug: a.slug,
          name_id: a.name_id,
          name_en: a.name_en,
          description_id: a.description_id ?? "",
          description_en: a.description_en ?? "",
          price: a.price,
          extra_days: a.extra_days,
          target_step_key: a.target_step_key,
        })),
        timeline_snapshot: computed.steps.map((s) => ({
          step_key: s.step_key,
          label_id: s.label_id,
          label_en: s.label_en,
          baseDays: s.baseDays,
          days: s.days,
          addedDays: s.addedDays,
          rushCutDays: s.rushCutDays,
        })),
        rush: computed.rushApplied,
        pace: computed.pace,
        payment_terms: effectivePaymentTerms,
        target_budget: targetBudget ?? null,
        target_launch_date: targetLaunchDate ?? null,
        tradeoff_codes: tradeoffCodes ?? [],
        status: isNegotiationRequested ? "negotiating" : "new",
        negotiation_status: isNegotiationRequested ? "requested" : "none",
        subtotal: computed.subtotal,
        rush_fee: computed.rushFee,
        total: computed.total,
        delivery_days: computed.deliveryDays,
        locale,
        session_id: sessionId ?? null,
        lead_score: leadScore,
      })
      .select("code, total, delivery_days, expires_at")
      .single();

    if (insertErr || !inserted) {
      return jsonError(500, "server_error", "Could not save the quote.", requestId);
    }

    return NextResponse.json(
      {
        code: inserted.code,
        total: inserted.total,
        deliveryDays: inserted.delivery_days,
        expiresAt: inserted.expires_at,
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store", "x-request-id": requestId },
      }
    );
  } catch {
    return jsonError(500, "server_error", "Internal server error.", requestId);
  }
}
