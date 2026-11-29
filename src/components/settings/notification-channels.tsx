import { saveChannels } from "@/app/actions/notification-channels";
import { channelsTable } from "@/lib/notifications/channels";
import { requireViewer } from "@/lib/viewer";

export async function NotificationChannels() {
  const viewer = await requireViewer();
  const { data } = await (await channelsTable()).select("email_enabled,push_enabled").eq("user_id", viewer.id).maybeSingle();
  return <section className="mt-5 rounded-2xl border border-line bg-white p-6"><h2 className="text-lg font-semibold">Bildirim kanalları</h2>
    <p className="mt-2 text-sm text-muted">Talep, teklif ve mesaj bildirimlerini nereden almak istediğini seç.</p>
    <form action={saveChannels} className="mt-4 space-y-3">
      <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" name="email" defaultChecked={data?.email_enabled ?? true} />E-posta</label>
      <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" name="push" defaultChecked={data?.push_enabled ?? true} />Telefon bildirimi</label>
      <button className="min-h-11 rounded-xl border border-line px-4 text-sm">Kaydet</button>
    </form></section>;
}
