// Pure helpers for the /usta-bul/sehir/... landing pages. Input is the aggregate from the market_directory_locations RPC.
const tr: Record<string, string> = { ı: "i", İ: "i", ş: "s", Ş: "s", ç: "c", Ç: "c", ğ: "g", Ğ: "g", ö: "o", Ö: "o", ü: "u", Ü: "u" };

export function slugify(value: string) {
  return value.replace(/[ıİşŞçÇğĞöÖüÜ]/g, (ch) => tr[ch]).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

// Stored place names are free text ("istanbul", "İSTANBUL"); show a tidy Turkish form.
export function displayPlace(variants: string[]) {
  const nice = variants.find((v) => /^\p{Lu}\p{Ll}/u.test(v) && v !== v.toLocaleUpperCase("tr-TR"));
  if (nice) return nice;
  return (variants[0] ?? "").toLocaleLowerCase("tr-TR").replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toLocaleUpperCase("tr-TR"));
}

export type LocationRow = { city: string; district: string | null; category: string; providers: number };
export type LocationPayload = { rows: LocationRow[]; categories: { slug: string; name: string }[] };
type CatCounts = Map<string, number>;
type DistrictEntry = { name: string; cats: CatCounts };
type CityEntry = { name: string; cats: CatCounts; districts: Map<string, DistrictEntry> };
export type LocationIndex = { cities: Map<string, CityEntry>; categories: Map<string, string> };

export function buildLocationIndex(payload: LocationPayload): LocationIndex {
  const variants = new Map<string, Set<string>>();
  const dVariants = new Map<string, Set<string>>();
  const add = (map: Map<string, Set<string>>, key: string, v: string) => { (map.get(key) ?? map.set(key, new Set()).get(key)!).add(v); };
  for (const r of payload.rows) {
    const c = slugify(r.city); if (!c) continue;
    add(variants, c, r.city);
    if (r.district) { const d = slugify(r.district); if (d) add(dVariants, `${c}/${d}`, r.district); }
  }
  const cities = new Map<string, CityEntry>();
  for (const r of payload.rows) {
    const c = slugify(r.city); if (!c || !(r.providers > 0)) continue;
    const city = cities.get(c) ?? cities.set(c, { name: displayPlace([...variants.get(c)!]), cats: new Map(), districts: new Map() }).get(c)!;
    if (!r.district) { city.cats.set(r.category, r.providers); continue; }
    const d = slugify(r.district); if (!d) continue;
    const entry = city.districts.get(d) ?? city.districts.set(d, { name: displayPlace([...dVariants.get(`${c}/${d}`)!]), cats: new Map() }).get(d)!;
    entry.cats.set(r.category, r.providers);
  }
  return { cities, categories: new Map(payload.categories.map((c) => [c.slug, c.name])) };
}

// Known trades get their occupation noun; other categories use the directory's own name.
const trade: Record<string, string> = { boya: "Boyacı", elektrik: "Elektrikçi", tesisat: "Tesisatçı", klima: "Klimacı" };
export function categoryLabel(slug: string, name: string) { return trade[slug] ?? name; }

export type Place = { citySlug: string; city: string; districtSlug?: string; district?: string };
export function resolvePlace(index: LocationIndex, citySlug: string, districtSlug?: string): Place | null {
  const city = index.cities.get(citySlug); if (!city) return null;
  if (!districtSlug) return { citySlug, city: city.name };
  const d = city.districts.get(districtSlug); if (!d) return null;
  return { citySlug, city: city.name, districtSlug, district: d.name };
}

// Provider count for a combination; 0 means the page must 404.
export function providerCount(index: LocationIndex, citySlug: string, category?: string, districtSlug?: string) {
  const city = index.cities.get(citySlug); if (!city) return 0;
  const cats = districtSlug ? city.districts.get(districtSlug)?.cats : city.cats;
  if (!cats) return 0;
  return category ? cats.get(category) ?? 0 : [...cats.values()].reduce((a, b) => a + b, 0);
}

export const locationPath = (citySlug: string, category?: string, districtSlug?: string) =>
  `/usta-bul/sehir/${citySlug}${districtSlug ? `/${districtSlug}` : ""}${category ? `/${category}` : ""}`;

export function categoryCounts(index: LocationIndex, citySlug: string) {
  const city = index.cities.get(citySlug);
  return [...(city?.cats ?? [])].map(([slug, count]) => ({ slug, count, name: index.categories.get(slug) ?? slug })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "tr"));
}

export function districtList(index: LocationIndex, citySlug: string, category?: string) {
  const city = index.cities.get(citySlug);
  return [...(city?.districts ?? [])].flatMap(([slug, d]) => (category ? d.cats.has(category) : d.cats.size) ? [{ slug, name: d.name }] : []).sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

// Every indexable combination, for the sitemap. Caller caps the list.
export function allLocationPaths(index: LocationIndex) {
  const paths: string[] = [];
  for (const [c, city] of index.cities) {
    paths.push(locationPath(c));
    for (const cat of city.cats.keys()) paths.push(locationPath(c, cat));
    for (const [d, dist] of city.districts) for (const cat of dist.cats.keys()) paths.push(locationPath(c, cat, d));
  }
  return paths;
}

// Title stays within 47 chars so the root template ("| KaçaYapayım") keeps the full title <= 60.
export function locationTitle(place: string, label?: string) {
  const full = label ? `${place} ${label} Ustaları` : `${place} Usta Bul`;
  if (full.length <= 47) return full;
  return label ? `${place} ${label}`.slice(0, 47).trimEnd() : full.slice(0, 47).trimEnd();
}

// Link blocks for /usta-bul and /meslekler: biggest cities, and city+category pairs (optionally for one category).
export function popularCities(index: LocationIndex, limit = 8) {
  return [...index.cities].map(([slug, c]) => ({ slug, name: c.name, weight: [...c.cats.values()].reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.weight - a.weight || a.name.localeCompare(b.name, "tr")).slice(0, limit);
}

export function popularCombos(index: LocationIndex, category?: string, limit = 8) {
  const out: { href: string; label: string; count: number }[] = [];
  for (const [slug, c] of index.cities) for (const [cat, count] of c.cats) {
    if (category && cat !== category) continue;
    out.push({ href: locationPath(slug, cat), label: `${c.name} ${categoryLabel(cat, index.categories.get(cat) ?? cat)}`, count });
  }
  return out.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "tr")).slice(0, limit);
}
