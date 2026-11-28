"use server";
import { revalidatePath } from "next/cache";
import { requireViewer } from "@/lib/viewer";
import { createClient } from "@/lib/supabase/server";

type Table = {
  upsert: (row: object) => PromiseLike<{ error: unknown }>;
  select: (cols: string) => { eq: (c: string, v: string) => { maybeSingle: () => PromiseLike<{ data: { email_enabled: boolean; push_enabled: boolean } | null }> } };
};
export async function channelsTable() {
  return (await createClient() as unknown as { from: (name: string) => Table }).from("notification_channels");
}

export async function saveChannels(form: FormData) {
  const viewer = await requireViewer();
  await (await channelsTable()).upsert({ user_id: viewer.id, email_enabled: form.get("email") === "on", push_enabled: form.get("push") === "on" });
  revalidatePath("/talepler/hesap");
  revalidatePath("/settings");
}
