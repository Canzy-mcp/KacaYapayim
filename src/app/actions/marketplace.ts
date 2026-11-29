"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { marketError, validMarketId, type MarketAction } from "@kacayapayim/core/marketplace";
import { BILLING_ENTRY_REQUIRED_MESSAGE, isEntryRequiredMessage } from "@/lib/billing/catalog";
import { parseMarketForm } from "@/lib/marketplace/form-payload";
import { dispatchNotices } from "@/lib/notifications/deliver";
import { saveRequestPhotos } from "@/lib/marketplace/request-photos";

export type MarketFormState = { error?: string; saved?: number; needsEntry?: boolean };

export async function marketAction(action: MarketAction, previous: MarketFormState, form: FormData): Promise<MarketFormState> {
  if (!isSupabaseConfigured()) return { error: "Hizmet platformu şu anda kullanılamıyor." };
  const parsed = parseMarketForm(action, form);
  if (!parsed.payload) return { error: parsed.error, saved: previous.saved };
  const client = await createClient();
  const { data, error } = await client.rpc("market_write", { p_action: action, p_payload: parsed.payload });
  if (error) {
    if (isEntryRequiredMessage(error.message)) return { error: BILLING_ENTRY_REQUIRED_MESSAGE, saved: previous.saved, needsEntry: true };
    return { error: marketError(error.message), saved: previous.saved };
  }
  // Send e-mail and push for any notice this action created; the cron job covers failures and mobile.
  if (!["profile", "favorite", "unfavorite", "mark_read", "report", "moderate"].includes(action)) after(() => dispatchNotices().catch(() => {}));
  revalidatePath("/talepler", "layout");
  revalidatePath("/usta-bul", "layout");
  revalidatePath("/usta-talepleri");
  revalidatePath("/admin/talepler");
  if (action === "create" || action === "edit") {
    if (!validMarketId(data)) return { error: "Talep numarası alınamadı. Taleplerini kontrol et." };
    // Photos come after the request exists; a failed photo never blocks the redirect, the detail page says so.
    const failed = await saveRequestPhotos(client, data, form).catch(() => 1);
    redirect(failed ? `/talepler/${data}?foto=hata` : `/talepler/${data}`);
  }
  if (["award", "start", "finish", "complete", "reopen", "cancel", "decline"].includes(action)) {
    revalidatePath("/jobs");
    revalidatePath("/jobs/[id]", "layout");
    revalidatePath("/work");
    revalidatePath("/dashboard");
  }
  return { saved: (previous.saved ?? 0) + 1 };
}
