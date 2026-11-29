import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { validMarketId } from "@kacayapayim/core/marketplace";

// Request photo. The RPC returns a path only to the request owner and to providers who may see that request.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validMarketId(id)) return new Response(null, { status: 404 });
  if (!await consumeRateLimit("request-photo", 300, 60)) return new Response(null, { status: 429 });
  const { data: path } = await (await createClient()).rpc("market_request_photo_path", { p_id: id });
  if (!path) return new Response(null, { status: 404 });
  const download = await createServiceClient().storage.from("business-assets").download(path);
  if (download.error || !download.data || download.data.type !== "image/webp") return new Response(null, { status: 404 });
  return new Response(download.data, { headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
