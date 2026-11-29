import "server-only";

// Cloudflare Turnstile on the public auth forms. Off until both keys are set, so a half-configured
// deploy never locks everyone out. Tokens are single-use: the form gets a fresh one after each attempt.
export function turnstileEnabled() {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

export async function passedTurnstile(form: FormData) {
  if (!turnstileEnabled()) return true;
  const token = form.get("cf-turnstile-response");
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    return ((await response.json()) as { success?: unknown }).success === true;
  } catch {
    return false;
  }
}

export const turnstileError = "Güvenlik doğrulamasını tamamla ve tekrar dene.";
