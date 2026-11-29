import { createHmac, timingSafeEqual } from "node:crypto";

// Only text the site itself put in an OG URL is drawn on the branded image; anything else falls back to the default copy.
export function ogSignature(title: string, description: string) {
  const key = process.env.RATE_LIMIT_HMAC_KEY;
  return key ? createHmac("sha256", key).update(`og:${title}\n${description}`).digest("hex").slice(0, 32) : "";
}

export function validOgSignature(title: string, description: string, signature: string | null) {
  const expected = ogSignature(title, description);
  if (!expected) return true;
  return typeof signature === "string" && signature.length === expected.length && timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
