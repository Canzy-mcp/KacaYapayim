"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { requireCompletedViewer } from "@/lib/viewer";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { sanitizeUpload } from "@/lib/storage/sanitize";
import { uploadPrivateFile } from "@/lib/storage/upload";
import { marketError, validMarketId } from "@kacayapayim/core/marketplace";
import { parseTrustForm } from "@/lib/marketplace/trust";

export type TrustState = { error?: string; saved?: number };

function refresh() {
  revalidatePath("/usta-bul", "layout");
  revalidatePath("/usta-talepleri");
  revalidatePath("/admin/talepler");
}

export async function saveTrust(previous: TrustState, form: FormData): Promise<TrustState> {
  if (!isSupabaseConfigured()) return { error: "Hizmet platformu şu anda kullanılamıyor." };
  const parsed = parseTrustForm(form);
  if (parsed.error !== undefined) return { error: parsed.error, saved: previous.saved };
  const { error } = await (await createClient()).rpc("market_set_trust", { p_hours: parsed.hours ?? "", p_price_min: parsed.min, p_price_max: parsed.max });
  if (error) return { error: marketError(error.message), saved: previous.saved };
  refresh();
  return { saved: (previous.saved ?? 0) + 1 };
}

export async function addPortfolioPhoto(previous: TrustState, form: FormData): Promise<TrustState> {
  if (!isSupabaseConfigured()) return { error: "Hizmet platformu şu anda kullanılamıyor." };
  const viewer = await requireCompletedViewer();
  const file = form.get("file");
  const caption = String(form.get("caption") ?? "").trim();
  const tag = String(form.get("tag") ?? "");
  const fail = (error: string): TrustState => ({ error, saved: previous.saved });
  if (!(file instanceof File) || !["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size <= 0 || file.size > 5 * 1024 * 1024)
    return fail("PNG, JPEG veya WebP seç. Fotoğraf en fazla 5 MB olabilir.");
  if (Array.from(caption).length > 120) return fail("Açıklama en fazla 120 karakter olabilir.");
  if (tag && tag !== "before" && tag !== "after") return fail("Geçersiz etiket.");
  if (!await consumeRateLimit("portfolio-decode", 20, 3600, viewer.id)) return fail("Yükleme sınırına ulaştın. Bir süre sonra tekrar dene.");
  let safe;
  try { safe = await sanitizeUpload(file, false); } catch { return fail("Görsel açılamadı veya türü geçersiz."); }
  const client = await createClient();
  const path = `${viewer.id}/portfolio/${randomUUID()}.webp`;
  const uploaded = await uploadPrivateFile(viewer.id, path, safe.bytes, safe.mime);
  if (uploaded.error) return fail(uploaded.error);
  const saved = await client.rpc("market_portfolio_add", { p_path: path, p_caption: caption, p_tag: tag || undefined });
  if (saved.error) {
    await client.storage.from("business-assets").remove([path]);
    return fail(saved.error.message.includes("MARKET_STALE") ? "En fazla 8 fotoğraf ekleyebilirsin." : saved.error.message.includes("MARKET_ACCESS") ? "Önce usta profilini kaydet." : marketError(saved.error.message));
  }
  refresh();
  return { saved: (previous.saved ?? 0) + 1 };
}

export async function removePortfolioPhoto(previous: TrustState, form: FormData): Promise<TrustState> {
  if (!isSupabaseConfigured()) return { error: "Hizmet platformu şu anda kullanılamıyor." };
  const id = form.get("id");
  if (!validMarketId(id)) return { error: "Fotoğraf bulunamadı.", saved: previous.saved };
  const client = await createClient();
  const removed = await client.rpc("market_portfolio_remove", { p_id: id });
  if (removed.error) return { error: marketError(removed.error.message), saved: previous.saved };
  if (removed.data) await client.storage.from("business-assets").remove([removed.data]);
  refresh();
  return { saved: (previous.saved ?? 0) + 1 };
}

export async function setProviderVerified(previous: TrustState, form: FormData): Promise<TrustState> {
  if (!isSupabaseConfigured()) return { error: "Hizmet platformu şu anda kullanılamıyor." };
  const id = form.get("provider");
  if (!validMarketId(id)) return { error: "Usta bulunamadı.", saved: previous.saved };
  const { error } = await (await createClient()).rpc("market_set_verified", { p_provider: id, p_verified: form.get("verified") === "1" });
  if (error) return { error: marketError(error.message), saved: previous.saved };
  refresh();
  return { saved: (previous.saved ?? 0) + 1 };
}
