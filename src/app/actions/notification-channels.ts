"use server";
import { revalidatePath } from "next/cache";
import { requireViewer } from "@/lib/viewer";
import { channelsTable } from "@/lib/notifications/channels";

export async function saveChannels(form: FormData) {
  const viewer = await requireViewer();
  await (await channelsTable()).upsert({ user_id: viewer.id, email_enabled: form.get("email") === "on", push_enabled: form.get("push") === "on" });
  revalidatePath("/talepler/hesap");
  revalidatePath("/settings");
}
