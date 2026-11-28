import { createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { validMarketId } from "@kacayapayim/core/marketplace";

// Public portfolio photo. Served only while the owning profile is published and not suspended.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validMarketId(id)) return new Response(null, { status: 404 });
  if (!await consumeRateLimit("public-portfolio", 300, 60)) return new Response(null, { status: 429 });
  const service = createServiceClient();
  let { data: path } = await service.rpc("market_portfolio_public", { p_id: id });
  let owner = false;
  if (!path) {
    // Draft or suspended profile: only the signed-in owner may see the photo.
    path = (await (await createClient()).rpc("market_portfolio_own", { p_id: id })).data;
    if (!path) return new Response(null, { status: 404 });
    owner = true;
  }
  const etag = `"${createHash("sha256").update(path).digest("hex")}"`;
  const cacheHeaders = { "Cache-Control": owner ? "private, no-store" : "public, max-age=300", ETag: etag, "X-Content-Type-Options": "nosniff" };
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: cacheHeaders });
  const download = await service.storage.from("business-assets").download(path);
  if (download.error || !download.data || !["image/png", "image/jpeg", "image/webp"].includes(download.data.type)) return new Response(null, { status: 404 });
  return new Response(download.data, { headers: { "Content-Type": download.data.type, ...cacheHeaders } });
}
