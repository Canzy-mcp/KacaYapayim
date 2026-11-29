import Link from "next/link";
import { notFound } from "next/navigation";
import { validMarketId } from "@kacayapayim/core/marketplace";
import { marketDirectory, marketRead } from "@/lib/marketplace/service";
import { getViewer } from "@/lib/viewer";
import { requestReturnPath } from "@/lib/account/home";
import { MarketEmpty, MarketHeading, panel, plainButton } from "@/components/marketplace/ui";
import { RequestForm } from "@/components/marketplace/request-form";
import { parseRequestPrefill, requestHref } from "@/lib/marketplace/prefill";

export const metadata = { title: "Yeni Hizmet Talebi" };

export default async function NewMarketRequestPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const usta = typeof params.usta === "string" ? params.usta : undefined;
  if (params.usta !== undefined && usta === undefined) notFound();
  if (usta !== undefined && !validMarketId(usta)) notFound();
  const raw = parseRequestPrefill(params, []);
  // Guests may fill the form (the directory RPC is public); the draft is saved client-side and finished after registration. Creating a request still needs a session.
  const viewer = await getViewer();
  const next = requestReturnPath(requestHref({ usta, category: typeof params.category === "string" ? params.category : "", city: raw.city, district: raw.district, budget: raw.budget })) ?? "/talepler/yeni";
  const [directory, settings] = await Promise.all([marketDirectory(usta ? { id: usta } : {}), usta && viewer ? marketRead("provider") : null]);
  if (!directory) notFound();
  const provider = usta ? directory.providers.find((entry) => entry.id.toLowerCase() === usta.toLowerCase()) : undefined;
  const ownProfile = provider && settings?.profile?.id === provider.id;
  if (usta && (!provider || ownProfile)) return <div className="mx-auto max-w-2xl">
    <MarketHeading title="Ustaya Çağrı Gönder" />
    <MarketEmpty><p>{ownProfile ? "Kendi usta profiline çağrı gönderemezsin. İş ilanı açarak başka ustalardan teklif alabilirsin." : "Bu usta şu anda doğrudan çağrı alamıyor. Rehberdeki diğer ustaları inceleyebilirsin."}</p>
      <Link href={ownProfile ? "/talepler/yeni" : "/usta-bul"} className={`mt-4 ${plainButton}`}>{ownProfile ? "İş ilanı ver" : "Usta rehberine dön"}</Link>
    </MarketEmpty>
  </div>;
  return <div className="mx-auto max-w-2xl">
    <MarketHeading title={provider ? "Ustaya Çağrı Gönder" : "İş İlanı Ver"} description={provider ? `${provider.display_name} talebini inceleyip fiyat ve kapsam içeren teklif gönderebilir.` : "İşini tarif et. Hizmet bölgende çalışan ustalardan teklif al."}>
      <Link href={provider ? `/usta-bul/${provider.id}` : viewer ? "/talepler" : "/usta-bul"} className={plainButton}>{provider ? "Usta profiline dön" : viewer ? "Taleplerime dön" : "Usta rehberi"}</Link>
    </MarketHeading>
    <div className={panel}><RequestForm provider={provider} categories={directory.categories} prefill={parseRequestPrefill(params, directory.categories.map((item) => item.slug))} guest={viewer ? undefined : { next }} /></div>
  </div>;
}
