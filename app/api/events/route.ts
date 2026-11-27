import { NextResponse } from "next/server";
import { jsonError, verifySameOrigin } from "@/lib/api-utils";
import { checkRateLimit } from "@/lib/rate-limit";
import { createRequestId } from "@/lib/request-id";
import { eventBatchSchema } from "@/lib/schemas";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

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

  const parsed = eventBatchSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "invalid_payload", "Invalid telemetry payload.", requestId);
  }

  const { sessionId, events } = parsed.data;

  try {
    const allowed = await checkRateLimit(`events:${sessionId}`, 60, 60);
    if (!allowed) {
      return jsonError(429, "rate_limited", "Event rate limit exceeded.", requestId);
    }

    const admin = createAdminSupabaseClient();
    const { data: pkgSlugsRows } = await admin
      .from("packages")
      .select("slug")
      .eq("is_active", true);

    const activeSlugs = new Set((pkgSlugsRows || []).map((r) => String(r.slug)));

    // Section 9.4 Rule 1: reject unknown package slugs before inserting
    for (const ev of events) {
      if ("slug" in ev.props && !activeSlugs.has(ev.props.slug)) {
        return jsonError(400, "invalid_payload", "Unknown package slug in event props.", requestId);
      }
      if ("result" in ev.props && !activeSlugs.has(ev.props.result)) {
        return jsonError(400, "invalid_payload", "Unknown finder result slug in event props.", requestId);
      }
    }

    const rows = events.map((ev) => ({
      session_id: sessionId,
      name: ev.name,
      props: ev.props,
      locale: ev.locale,
      path: ev.path,
    }));

    const { error } = await admin.from("events").insert(rows);
    if (error) {
      return jsonError(500, "server_error", "Failed to store events.", requestId);
    }

    return new NextResponse(null, {
      status: 204,
      headers: { "Cache-Control": "no-store", "x-request-id": requestId },
    });
  } catch {
    return jsonError(500, "server_error", "Unexpected server error.", requestId);
  }
}

