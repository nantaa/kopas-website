import fs from "node:fs";
import path from "node:path";

/** Returns paths for the provided logo variants and compressed derivatives, or null if missing. */
export function detectBrandLogoPaths(): {
  logomark: string | null;       // square KB mark — used in header nav
  logotype: string | null;       // full logo with wordmark — used in footer
  transparent: string | null;    // full square logo — used for OG / meta
  logomarkPdf: string | null;    // compressed 144x132 PNG — used in PDF & quotation print
  transparentSm: string | null;  // compressed 320px PNG — used in lazy badges
} {
  const pub = path.join(process.cwd(), "public");
  const check = (name: string) =>
    fs.existsSync(path.join(pub, name)) ? `/${name}` : null;

  const logomark = check("kode_pagi_studio_logomark.png");
  const transparent = check("kode_pagi_studio_transparent.png");

  return {
    logomark,
    logotype: check("kode_pagi_studio_logotype.png"),
    transparent,
    logomarkPdf: check("brand/logomark-pdf.png") ?? logomark,
    transparentSm: check("brand/logo-transparent-sm.png") ?? transparent,
  };
}

/** Convenience: returns the logomark path for the header (backward-compat). */
export function detectBrandLogoPath(): string | null {
  return detectBrandLogoPaths().logomark;
}

