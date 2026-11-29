import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { sanitizeUpload } from "@/lib/storage/sanitize";
import { uploadPrivateFile } from "@/lib/storage/upload";

export const maxRequestPhotos = 5;
const types = ["image/png", "image/jpeg", "image/webp"];

// Uploads the "photos" files of a just-saved request and returns how many could not be saved.
// The request itself is already stored, so a bad photo never blocks publishing.
export async function saveRequestPhotos(client: SupabaseClient, requestId: string, form: FormData) {
  const files = form.getAll("photos").filter((file): file is File => file instanceof File && file.size > 0);
  if (!files.length) return 0;
  const { data } = await client.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) return files.length;
  let failed = Math.max(0, files.length - maxRequestPhotos);
  for (const file of files.slice(0, maxRequestPhotos)) {
    if (!types.includes(file.type) || file.size > 5 * 1024 * 1024 || !await consumeRateLimit("portfolio-decode", 20, 3600, userId)) { failed++; continue; }
    let safe;
    try { safe = await sanitizeUpload(file, false); } catch { failed++; continue; }
    const path = `${userId}/request/${randomUUID()}.webp`;
    if ((await uploadPrivateFile(userId, path, safe.bytes, safe.mime)).error) { failed++; continue; }
    const saved = await client.rpc("market_request_photo_add", { p_request: requestId, p_path: path });
    if (saved.error) { failed++; await client.storage.from("business-assets").remove([path]); }
  }
  return failed;
}
