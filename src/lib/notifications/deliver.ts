import "server-only";
import { createServiceClient } from "@/lib/supabase/admin";
import { appUrl, renderEmail } from "@/lib/email/layout";
import { NOTICE_COPY, NOTICE_EVENTS, requestPath } from "./events";

type Claim = { id: string; event: string; request_id: string; title: string; email: string | null; tokens: string[]; finish_email: boolean; finish_push: boolean };
type Rpc = { rpc: (fn: string, args: object) => Promise<{ data: unknown; error: { message: string } | null }> };

const warned = new Set<string>();
function skip(channel: string, why: string) {
  if (!warned.has(channel)) { warned.add(channel); console.warn(`[notifications] ${channel} atlandı: ${why}`); }
}

function emailConfig() {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from) { skip("email", "RESEND_API_KEY veya EMAIL_FROM eksik"); return null; }
  return { key, from };
}

async function sendEmail(cfg: { key: string; from: string }, to: string, claim: Claim) {
  const copy = NOTICE_COPY[claim.event];
  const { html, text } = renderEmail({
    preheader: copy.body, title: copy.title,
    paragraphs: [`Talep: ${claim.title}`, copy.body],
    cta: { label: copy.cta, url: appUrl() + requestPath(claim.request_id) },
  });
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json", "Idempotency-Key": `${claim.id}email` },
    body: JSON.stringify({ from: cfg.from, to: [to], subject: copy.title, html, text }),
    signal: AbortSignal.timeout(8000),
  });
  return res.ok;
}

// ok means every token got a ticket; dead lists tokens Expo says no longer exist.
async function sendPush(claim: Claim) {
  const copy = NOTICE_COPY[claim.event];
  const res = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    // With Expo "enhanced push security" on, only requests carrying EXPO_ACCESS_TOKEN can push to these devices.
    headers: { Accept: "application/json", "Content-Type": "application/json", ...(process.env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}) },
    body: JSON.stringify(claim.tokens.map(to => ({ to, title: copy.title, body: `${claim.title}: ${copy.body}`, sound: "default", data: { requestId: claim.request_id } }))),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return { ok: false, dead: [] as string[] };
  const tickets = ((await res.json()) as { data?: Array<{ status?: string; details?: { error?: string } }> }).data ?? [];
  const dead = claim.tokens.filter((_, i) => tickets[i]?.details?.error === "DeviceNotRegistered");
  // Dead tokens count as handled; any other non-ok ticket is retried later.
  const ok = tickets.length === claim.tokens.length && tickets.every(t => t.status === "ok" || t.details?.error === "DeviceNotRegistered");
  return { ok, dead };
}

export async function dispatchNotices(limit = 25) {
  const email = emailConfig();
  // Expo push needs no server secret; it simply has nothing to do until a token is registered.
  const service = createServiceClient() as unknown as Rpc;
  const { data, error } = await service.rpc("claim_notice_deliveries", { p_events: NOTICE_EVENTS, p_email: Boolean(email), p_push: true, p_limit: limit });
  if (error) throw new Error("Bildirimler alınamadı.");
  const claims = ((data ?? []) as Claim[]).filter(claim => NOTICE_COPY[claim.event]);
  let emailed = 0, pushed = 0;
  async function handle(claim: Claim) {
    const email_ids: string[] = [], push_ids: string[] = [], dead: string[] = [];
    try {
      if (email && claim.email) { if (await sendEmail(email, claim.email, claim)) email_ids.push(claim.id); }
      else if (claim.finish_email) email_ids.push(claim.id);
    } catch { /* retried on the next run until attempts run out */ }
    try {
      if (claim.tokens.length) {
        const result = await sendPush(claim);
        dead.push(...result.dead);
        if (result.ok) push_ids.push(claim.id);
      } else if (claim.finish_push) push_ids.push(claim.id);
    } catch { /* same */ }
    if (!email_ids.length && !push_ids.length && !dead.length) return;
    // Recorded per notice so a later timeout cannot cause a resend.
    const { error: finishError } = await service.rpc("finish_notice_deliveries", { p_email: email_ids, p_push: push_ids, p_dead_tokens: dead });
    if (finishError) return;
    emailed += email_ids.length; pushed += push_ids.length;
  }
  const queue = [...claims];
  await Promise.all(Array.from({ length: Math.min(5, queue.length) }, async () => {
    for (let claim = queue.shift(); claim; claim = queue.shift()) await handle(claim);
  }));
  return { claimed: claims.length, emailed, pushed };
}
