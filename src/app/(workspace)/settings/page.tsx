import { ExportPanel } from "@/components/settings/export-panel";
import { PageHeader } from "@/components/layout";
import { SettingsForm } from "@/components/settings/settings-form";
import { requireCompletedViewer } from "@/lib/viewer";
import Link from "next/link";
import { FeedbackForm } from "@/components/settings/feedback-form";
import { AccountSecurity } from "@/components/settings/account-security";
import { NotificationChannels } from "@/components/settings/notification-channels";
import { Mfa } from "@/components/settings/mfa";
export const metadata = { title: "Ayarlar" };
export default async function SettingsPage() {
  const viewer = await requireCompletedViewer();
  if (!viewer.profile || !viewer.business) throw new Error("Bilgiler yüklenemedi.");
  return <><PageHeader title="Ayarlar" description="Profilini, işletmeni ve kâr hedeflerini güncelle." /><Link href="/billing" className="mb-6 flex min-h-14 items-center justify-between rounded-xl border border-line bg-white px-5 text-[14px] font-semibold text-primary">Üyelik <span aria-hidden>→</span></Link><SettingsForm key={`${viewer.profile.updated_at}-${viewer.business.updated_at}`} profile={viewer.profile} business={viewer.business} /><Link href="/team-access" className="mt-6 flex min-h-12 items-center rounded-xl border bg-white px-5 text-sm font-semibold text-primary">Ekip yetkilerini yönet →</Link><NotificationChannels/><ExportPanel/><Mfa/><AccountSecurity/><FeedbackForm/><div className="mt-6 flex gap-5 text-sm"><Link href="/rehber" className="text-primary">Yardım / Rehber</Link><Link href="/iletisim" className="text-primary">İletişim</Link></div></>;
}
