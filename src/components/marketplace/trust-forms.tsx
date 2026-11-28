"use client";

import { useActionState } from "react";
import Image from "next/image";
import type { MarketPhoto } from "@kacayapayim/core/marketplace";
import { addPortfolioPhoto, removePortfolioPhoto, saveTrust, setProviderVerified, type TrustState } from "@/app/actions/provider-trust";
import { maxPortfolioPhotos } from "@/lib/marketplace/trust";

const primary = "inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-primary-hover disabled:opacity-60";
const secondary = "inline-flex min-h-11 items-center justify-center rounded-lg border border-line-strong bg-white px-5 py-2 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-60";
const field = "block min-h-12 w-full min-w-0 rounded-xl border border-line-strong bg-white px-3.5 py-2.5 text-base text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 sm:text-sm";

function Notice({ state, ok }: { state: TrustState; ok: string }) {
  return <>{state.error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger-ink">{state.error}</p>}
    {!!state.saved && !state.error && <p role="status" className="text-sm text-success">{ok}</p>}</>;
}

export function TrustForm({ hours, min, max }: { hours?: string | null; min?: number | null; max?: number | null }) {
  const [state, submit, pending] = useActionState(saveTrust, {});
  return <form action={submit} aria-busy={pending} className="grid gap-3">
    <label className="grid gap-1 text-sm font-medium">Çalışma saatleri<input className={field} name="hours" maxLength={120} defaultValue={hours ?? ""} placeholder="Hafta içi 08:00–18:00" /></label>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm font-medium">Başlangıç fiyatı (₺)<input className={field} name="price_min" inputMode="decimal" defaultValue={min ?? ""} placeholder="1500" /></label>
      <label className="grid gap-1 text-sm font-medium">Üst fiyat (₺, isteğe bağlı)<input className={field} name="price_max" inputMode="decimal" defaultValue={max ?? ""} placeholder="3000" /></label>
    </div>
    <p className="text-sm text-muted">Profilinde “kesin fiyat keşiften sonra” notuyla gösterilir. Boş bırakırsan görünmez.</p>
    <div><button type="submit" className={primary} disabled={pending}>{pending ? "Kaydediliyor…" : "Güven bilgilerini kaydet"}</button></div>
    <Notice state={state} ok="Güven bilgilerin güncellendi." />
  </form>;
}

export function PortfolioEditor({ photos }: { photos: MarketPhoto[] }) {
  const [state, submit, pending] = useActionState(addPortfolioPhoto, {});
  const [removed, remove, removing] = useActionState(removePortfolioPhoto, {});
  const full = photos.length >= maxPortfolioPhotos;
  return <div className="grid gap-4">
    {photos.length > 0 && <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">{photos.map((photo, index) => <li key={photo.id} className="min-w-0 rounded-xl border border-line-strong p-2">
      <Image src={`/api/usta/foto/${photo.id}`} alt={photo.caption || `İş fotoğrafı ${index + 1}`} unoptimized width={240} height={180} loading="lazy" sizes="(min-width: 640px) 160px, 45vw" className="aspect-[4/3] w-full rounded-lg object-cover" />
      <p className="mt-1 truncate text-xs text-ink-2">{photo.tag === "before" ? "Önce · " : photo.tag === "after" ? "Sonra · " : ""}{photo.caption || "Açıklama yok"}</p>
      <form action={remove}><input type="hidden" name="id" value={photo.id} /><button type="submit" disabled={removing} className="mt-1 min-h-9 text-xs font-semibold text-danger-ink hover:underline disabled:opacity-60">Sil</button></form>
    </li>)}</ul>}
    <Notice state={removed} ok="Fotoğraf silindi." />
    {full ? <p className="text-sm text-ink-2">En fazla {maxPortfolioPhotos} fotoğraf ekleyebilirsin. Yenisini eklemek için birini sil.</p> :
      <form action={submit} aria-busy={pending} className="grid gap-3 rounded-xl bg-canvas p-4">
        <label className="grid gap-1 text-sm font-medium">Fotoğraf (PNG, JPEG, WebP · en fazla 5 MB)<input className={field} type="file" name="file" accept="image/png,image/jpeg,image/webp" required /></label>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <label className="grid gap-1 text-sm font-medium">Açıklama (isteğe bağlı)<input className={field} name="caption" maxLength={120} placeholder="Salon boyası, 3+1 daire" /></label>
          <label className="grid gap-1 text-sm font-medium">Etiket<select className={field} name="tag" defaultValue=""><option value="">Yok</option><option value="before">Önce</option><option value="after">Sonra</option></select></label>
        </div>
        <div><button type="submit" className={secondary} disabled={pending}>{pending ? "Yükleniyor…" : "Fotoğraf ekle"}</button></div>
        <Notice state={state} ok="Fotoğraf eklendi." />
      </form>}
  </div>;
}

export function VerifyForm({ provider, verified }: { provider: string; verified: boolean }) {
  const [state, submit, pending] = useActionState(setProviderVerified, {});
  return <form action={submit} className="inline-flex flex-wrap items-center gap-2">
    <input type="hidden" name="provider" value={provider} /><input type="hidden" name="verified" value={verified ? "0" : "1"} />
    <button type="submit" disabled={pending} className={secondary}>{verified ? "Doğrulamayı kaldır" : "Doğrulanmış yap"}</button>
    {state.error && <span role="alert" className="text-sm text-danger-ink">{state.error}</span>}
  </form>;
}
