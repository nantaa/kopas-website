import fs from "node:fs";
import path from "node:path";

export function detectBrandLogoPath(): string | null {
  const brandDir = path.join(process.cwd(), "public", "brand");
  const candidates = ["logo.svg", "logo.png", "logo.webp", "logo.jpg"];
  for (const file of candidates) {
    if (fs.existsSync(path.join(brandDir, file))) {
      return `/brand/${file}`;
    }
  }
  return null;
}

