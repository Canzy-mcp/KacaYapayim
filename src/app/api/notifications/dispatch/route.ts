import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { dispatchNotices } from "@/lib/notifications/deliver";
import { createServiceClient } from "@/lib/supabase/admin";
import { consumeRateLimit } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const digest = (value: string) => createHash("sha256").update(value).digest();

// pg_cron sends the Vault secret it generated itself; CRON_SECRET in the env is an optional second key.
async function authorized(header: string) {
  const secret = process.env.CRON_SECRET;
  if (secret && timingSafeEqual(digest(header), digest(`Bearer ${secret}`))) return true;
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (token.length < 32 || token.length > 200 || !await consumeRateLimit("notify-dispatch", 30, 60)) return false;
  const { data, error } = await (createServiceClient() as unknown as { rpc: (fn: string, args: object) => Promise<{ data: unknown; error: unknown }> })
    .rpc("verify_cron_secret", { p_token: token });
  return !error && data === true;
}

export async function POST(request: NextRequest) {
  if (!await authorized(request.headers.get("authorization") ?? "")) {
    return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  }
  try {
    return NextResponse.json(await dispatchNotices());
  } catch {
    return NextResponse.json({ error: "Bildirimler gönderilemedi." }, { status: 500 });
  }
}
