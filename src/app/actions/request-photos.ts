"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { validMarketId } from "@kacayapayim/core/marketplace";

// Owner removes one photo of a request; the RPC only deletes rows of the caller's own requests.
export async function removeRequestPhoto(form: FormData) {
  const id = form.get("id"), request = form.get("request");
  if (!validMarketId(id) || !validMarketId(request)) return;
  const client = await createClient();
  const removed = await client.rpc("market_request_photo_remove", { p_id: id });
  if (removed.data) await client.storage.from("business-assets").remove([removed.data]);
  revalidatePath(`/talepler/${request}`);
}
