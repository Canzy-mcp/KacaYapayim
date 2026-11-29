import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui";
import { createServiceClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { adminChallenge } from "../access";

export const metadata = { title: "Kurucu Ustalar" };

const path = "/admin/kurucu-ustalar";
// founding_entries and its RPC are not in the generated types yet.
const service = () => createServiceClient() as unknown as SupabaseClient;

async function grant(form: FormData) {
  "use server";
  if (await adminChallenge(path)) return;
  const { data } = await (await createClient()).auth.getClaims();
  const businessId = String(form.get("business") || "");
  if (!data?.claims.sub || !/^[0-9a-f-]{36}$/i.test(businessId)) return;
  const { data: granted, error } = await service().rpc("grant_founding_entry", { p_admin_id: data.claims.sub, p_business_id: businessId });
  revalidatePath(path);
  redirect(`${path}?sonuc=${error ? "hata" : granted ? "verildi" : "zaten"}`);
}

const messages: Record<string, string> = {
  verildi: "Kurucu üyelik verildi.",
  zaten: "Bu ustanın üyeliği zaten aktif, değişiklik yapılmadı.",
  hata: "Üyelik verilemedi. Tekrar dene.",
};

export default async function FoundingProvidersPage({ searchParams }: { searchParams: Promise<{ email?: string; sonuc?: string }> }) {
  const challenge = await adminChallenge(path);
  if (challenge) return challenge;
  const { email: rawEmail, sonuc } = await searchParams;
  const email = (rawEmail ?? "").trim().toLowerCase().slice(0, 254);
  const db = service();
  let found: { business: { id: string; name: string } | null; email: string } | null = null;
  if (email) {
    const { data: profile } = await db.from("profiles").select("id,email").eq("email", email).maybeSingle();
    const { data: business } = profile ? await db.from("businesses").select("id,name").eq("owner_id", profile.id).maybeSingle() : { data: null };
    found = profile ? { business, email: profile.email } : null;
  }
  const { data: entries } = await db.from("founding_entries").select("business_id,created_at,businesses(name,owner_id)").order("created_at", { ascending: false }).limit(100);
  const list = (entries ?? []) as unknown as { business_id: string; created_at: string; businesses: { name: string; owner_id: string } | null }[];
  const owners = list.flatMap((item) => item.businesses ? [item.businesses.owner_id] : []);
  const { data: profiles } = owners.length ? await db.from("profiles").select("id,email").in("id", owners) : { data: [] };
  const emails = new Map((profiles ?? []).map((item: { id: string; email: string }) => [item.id, item.email]));

  return <div className="mx-auto max-w-[900px]">
    <h1 className="text-[34px] font-semibold tracking-display">Kurucu ustalar</h1>
    <p className="mt-2 text-sm text-muted">Ödeme açılmadan önce ilk ustalara usta üyeliğini ücretsiz ve süresiz ver.</p>
    {sonuc && messages[sonuc] && <p role="status" className="mt-5 rounded-lg bg-primary-soft px-4 py-3 text-sm">{messages[sonuc]}</p>}
    <Card className="mt-6 p-5">
      <form action={path} className="flex flex-wrap gap-2">
        <input name="email" type="email" defaultValue={email} required maxLength={254} placeholder="Ustanın e-posta adresi" aria-label="Ustanın e-posta adresi" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line-strong bg-white px-3.5 text-sm" />
        <button type="submit" className="min-h-11 rounded-lg border border-line-strong bg-white px-5 text-sm font-semibold hover:bg-surface-2">Ara</button>
      </form>
      {email && (!found ? <p className="mt-4 text-sm text-ink-2">Bu e-postayla kayıtlı hesap yok.</p>
        : !found.business ? <p className="mt-4 text-sm text-ink-2">{found.email} henüz usta kaydını başlatmamış. Önce Ustayım olarak kuruluma girmesi gerekir.</p>
        : <form action={grant} className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <input type="hidden" name="business" value={found.business.id} />
          <span className="min-w-0 break-words text-sm"><strong>{found.business.name}</strong> · {found.email}</span>
          <button type="submit" className="min-h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover">Kurucu usta yap</button>
        </form>)}
    </Card>
    <h2 className="mt-8 text-lg font-semibold">Verilen üyelikler</h2>
    {list.length ? <ul className="mt-3 grid gap-2">{list.map((item) => <li key={item.business_id} className="flex flex-wrap justify-between gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm">
      <span className="min-w-0 break-words font-medium">{item.businesses?.name ?? "Silinmiş işletme"}<span className="font-normal text-ink-2"> · {item.businesses ? emails.get(item.businesses.owner_id) : ""}</span></span>
      <time dateTime={item.created_at} className="text-ink-2">{new Date(item.created_at).toLocaleDateString("tr-TR")}</time>
    </li>)}</ul> : <p className="mt-3 text-sm text-ink-2">Henüz kurucu usta yok.</p>}
  </div>;
}
