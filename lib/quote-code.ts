import crypto from "node:crypto";

export const QUOTE_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateQuoteCode(length = 8): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += QUOTE_CODE_ALPHABET[crypto.randomInt(0, QUOTE_CODE_ALPHABET.length)];
  }
  return out;
}

export async function generateUniqueQuoteCode(
  existsCheck: (code: string) => Promise<boolean>,
  maxAttempts = 3
): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const code = generateQuoteCode();
    if (!(await existsCheck(code))) {
      return code;
    }
  }
  throw new Error("Could not allocate a unique quote code");
}

