import { NextResponse } from "next/server";

export function verifySameOrigin(request: Request): boolean {
  const originHeader = request.headers.get("origin");
  if (!originHeader) {
    // Allow non-browser same-origin test invocations only if explicitly absent? Spec 12 requires checking Origin matches NEXT_PUBLIC_SITE_URL
    return false;
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  try {
    const reqOrigin = new URL(originHeader).origin;
    const expectedOrigin = new URL(siteUrl).origin;
    if (reqOrigin === expectedOrigin) return true;
    // Allow 127.0.0.1 vs localhost parity in local dev
    if (
      (expectedOrigin === "http://localhost:3000" && reqOrigin === "http://127.0.0.1:3000") ||
      (expectedOrigin === "http://127.0.0.1:3000" && reqOrigin === "http://localhost:3000")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  requestId: string
): NextResponse {
  console.error(
    JSON.stringify({
      level: "error",
      code,
      status,
      requestId,
      ts: new Date().toISOString(),
    })
  );
  return NextResponse.json(
    {
      error: {
        code,
        message,
        requestId,
      },
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "x-request-id": requestId,
      },
    }
  );
}

