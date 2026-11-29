import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { ogSignature, validOgSignature } from "../src/lib/marketing/og-signature.ts";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("OG text is drawn only when the site signed it", () => {
  const saved = process.env.RATE_LIMIT_HMAC_KEY;
  try {
    delete process.env.RATE_LIMIT_HMAC_KEY;
    assert.equal(validOgSignature("Başlık", "Açıklama", null), true, "local dev without a key stays open");
    process.env.RATE_LIMIT_HMAC_KEY = "k".repeat(40);
    const sig = ogSignature("Başlık", "Açıklama");
    assert.match(sig, /^[a-f0-9]{32}$/);
    assert.equal(validOgSignature("Başlık", "Açıklama", sig), true);
    assert.equal(validOgSignature("Hesabın askıya alındı", "Açıklama", sig), false);
    assert.equal(validOgSignature("Başlık", "Açıklama", null), false);
    assert.equal(validOgSignature("Başlık", "Açıklama", "x"), false);
  } finally {
    if (saved === undefined) delete process.env.RATE_LIMIT_HMAC_KEY; else process.env.RATE_LIMIT_HMAC_KEY = saved;
  }
  const route = read("src/app/api/og/route.tsx");
  assert.match(route, /validOgSignature/);
  assert.match(route, /consumeRateLimit\("public-og"/);
});

test("Turnstile is optional, verified on the server and allowed by CSP", () => {
  const auth = read("src/app/actions/auth.ts");
  assert.equal(auth.match(/await passedTurnstile\(form\)/g)?.length, 3, "login, register and forgot-password");
  const lib = read("src/lib/security/turnstile.ts");
  assert.match(lib, /TURNSTILE_SECRET_KEY && process\.env\.NEXT_PUBLIC_TURNSTILE_SITE_KEY/);
  const csp = read("src/middleware.ts");
  assert.match(csp, /frame-src https:\/\/challenges\.cloudflare\.com/);
  assert.match(csp, /script-src[^;]*'strict-dynamic'[^;]*https:\/\/challenges\.cloudflare\.com/);
});

test("server action files export only actions", () => {
  assert.doesNotMatch(read("src/app/actions/notification-channels.ts"), /export async function channelsTable/);
});

test("mobile auth uses PKCE", () => {
  assert.match(read("apps/mobile/src/lib/supabase.ts"), /flowType: "pkce"/);
});

test("security.txt is published with contact and expiry", () => {
  const txt = read("public/.well-known/security.txt");
  assert.match(txt, /^Contact: mailto:/m);
  const expires = /^Expires: (.+)$/m.exec(txt)?.[1];
  assert.ok(expires && new Date(expires) > new Date(), "Expires must be in the future");
});
