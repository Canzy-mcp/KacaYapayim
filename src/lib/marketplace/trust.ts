import { parsePrice } from "../money.ts";

export const maxPortfolioPhotos = 8;
const lira = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const fmt = (value: number) => `₺${lira.format(value)}`;

// Median minutes to first reply, rounded up to a friendly bucket. Null when the database had fewer than 3 samples.
export function formatResponseTime(minutes: number | null | undefined): string | null {
  if (minutes == null || !Number.isFinite(minutes) || minutes < 0) return null;
  const span = minutes <= 15 ? "15 dakika" : minutes <= 30 ? "30 dakika" : minutes <= 60 ? "1 saat"
    : minutes < 24 * 60 ? `${Math.ceil(minutes / 60)} saat` : `${Math.ceil(minutes / 1440)} gün`;
  return `Genelde ${span} içinde yanıt verir`;
}

export function formatPriceBand(min: number | null | undefined, max: number | null | undefined): string | null {
  if (min == null) return null;
  const band = max != null && max > min ? `${fmt(min)} – ${fmt(max)}` : `${fmt(min)} ve üzeri`;
  return `Başlangıç: ${band}, kesin fiyat keşiften sonra`;
}

export function parseTrustForm(form: FormData): { hours: string | null; min: number | null; max: number | null; error?: never } | { error: string } {
  const text = (name: string) => { const value = form.get(name); return typeof value === "string" ? value.trim() : ""; };
  const hours = text("hours");
  if (Array.from(hours).length > 120) return { error: "Çalışma saatleri en fazla 120 karakter olabilir." };
  const price = (name: string) => { const raw = text(name); return raw ? parsePrice(raw) : null; };
  const min = price("price_min"), max = price("price_max");
  if (text("price_min") && (min == null || min <= 0) || text("price_max") && (max == null || max <= 0)) return { error: "Fiyatı sıfırdan büyük bir tutar olarak gir." };
  if (max != null && min == null) return { error: "Üst fiyat için başlangıç fiyatını da gir." };
  if (max != null && min != null && max < min) return { error: "Üst fiyat başlangıç fiyatından küçük olamaz." };
  return { hours: hours || null, min, max };
}
