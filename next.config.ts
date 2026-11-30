import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const supabaseHostname = (() => {
  try {
    const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return raw ? new URL(raw).hostname : "127.0.0.1";
  } catch {
    return "127.0.0.1";
  }
})();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "127.0.0.1",
      },
      {
        protocol: "https",
        hostname: supabaseHostname,
      },
    ],
  },
  async headers() {
    const cspConnectSrc = ["'self'", process.env.NEXT_PUBLIC_SUPABASE_URL || "http://127.0.0.1:54321"]
      .filter(Boolean)
      .join(" ");

    const buildCsp = (frameAncestors: string) =>
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline'",
        `img-src 'self' data: blob: ${process.env.NEXT_PUBLIC_SUPABASE_URL || "http://127.0.0.1:54321"}`,
        "font-src 'self'",
        `connect-src ${cspConnectSrc}`,
        `frame-ancestors ${frameAncestors}`,
        "base-uri 'self'",
        "form-action 'self'",
      ].join("; ");

    const publicFrameAncestors =
      "'self' https://antporto.co.id https://www.antporto.co.id http://localhost:3000 http://127.0.0.1:3000 http://localhost:3005 http://127.0.0.1:3005";

    const lockedHeaders = [
      { key: "Content-Security-Policy", value: buildCsp("'none'") },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];

    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: buildCsp(publicFrameAncestors) },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: lockedHeaders,
      },
      {
        source: "/api/:path*",
        headers: lockedHeaders,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
