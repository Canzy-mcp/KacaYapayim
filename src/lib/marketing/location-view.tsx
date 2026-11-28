import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProviderCard } from "@/components/marketplace/ui";
import { marketDirectory } from "@/lib/marketplace/service";
import { directoryHref, requestHref } from "@/lib/marketplace/prefill";
import { breadcrumbNode, graph, JsonLd, siteMetadata, siteOrigin, webPageNode } from "./seo";
import { locationIndex } from "./locations-data";
import { categoryCounts, categoryLabel, districtList, locationPath, locationTitle, providerCount, resolvePlace } from "./locations";
import { guides } from "./content";
import { trades } from "./trades";
import { Band, Display, EdCrumbs, Eyebrow, Related, body, h2, muted, pill, pillOutline, proseLink, type RelatedItem } from "./editorial";

export type LocationParams = { il: string; ilce?: string; meslek?: string };

async function resolve({ il, ilce, meslek }: LocationParams) {
  const index = await locationIndex();
  if (!index) return null;
  const place = resolvePlace(index, il, ilce);
  if (!place) return null;
  const catName = meslek ? index.categories.get(meslek) : undefined;
  if (meslek && !catName) return null;
  const count = providerCount(index, il, meslek, ilce);
  if (count < 1) return null; // no published provider: no page
  return { index, place, category: meslek ? { slug: meslek, name: catName!, label: categoryLabel(meslek, catName!) } : undefined, count };
}

function copy(r: NonNullable<Awaited<ReturnType<typeof resolve>>>, params: LocationParams) {
  const { place, category, count, index } = r;
  const name = place.district ?? place.city;
  const where = place.district ? `${place.district}, ${place.city}` : place.city;
  const h1 = category ? `${name} ${category.label} Ustaları` : `${place.city} Usta Bul`;
  const title = locationTitle(name, category?.label);
  const cats = categoryCounts(index, params.il);
  const intro = category
    ? `${where} için ${category.name} alanında ${count} yayımlanmış usta profili var.${place.district ? " Profilini tüm il için açan ustalar da ilçe aramasında listelenir." : ""} Profilleri incele, karşılaştır ve işini tarif ederek ücretsiz teklif iste.`
    : `${place.city} için yayımlanmış ${count} usta profili var. Hizmet alanları: ${cats.slice(0, 5).map((c) => `${c.name} (${c.count})`).join(", ")}. Aradığın hizmeti seç, profilleri karşılaştır veya işini ilan olarak paylaş.`;
  const description = category
    ? `${where} ${category.name} ustaları: ${count} yayımlanmış profil. Profilleri karşılaştır, işini tarif et ve ücretsiz teklif iste.`
    : `${place.city} usta rehberi: ${count} yayımlanmış profil, ${cats.length} hizmet alanı. Boyacı, elektrikçi, tesisatçı ve diğer ustalardan teklif iste.`;
  return { name, where, h1, title, intro, description, cats };
}

export async function locationMetadata(params: LocationParams): Promise<Metadata> {
  const r = await resolve(params); if (!r) return {};
  const c = copy(r, params);
  return siteMetadata(c.title, c.description, locationPath(params.il, params.meslek, params.ilce));
}

export async function LocationPage(params: LocationParams) {
  const r = await resolve(params); if (!r) notFound();
  const { place, category, index } = r; const c = copy(r, params);
  const directory = await marketDirectory({ city: place.city, ...(category ? { category: category.slug } : {}), ...(place.district ? { district: place.district } : {}) });
  const providers = directory?.providers.slice(0, 20) ?? [];
  if (!directory || !providers.length) notFound();
  const path = locationPath(params.il, params.meslek, params.ilce);
  const crumbs = [{ name: "Ana Sayfa", path: "/" }, { name: "Usta Bul", path: "/usta-bul" }];
  if (place.district || category) crumbs.push({ name: place.city, path: locationPath(params.il) });
  if (place.district) crumbs.push({ name: place.district, path: locationPath(params.il, category?.slug, params.ilce) });
  else if (category) crumbs.push({ name: category.label, path });
  const crumbItems = crumbs.map((x, i) => ({ name: x.name, href: i < crumbs.length - 1 ? x.path : undefined }));
  const request = requestHref({ category: category?.slug, city: place.city, district: place.district });
  const directoryLink = directoryHref({ category: category?.slug ?? "", city: place.city, district: place.district ?? "" });
  const trade = category ? trades.find((t) => t.category === category.slug) : undefined;
  const districts = districtList(index, params.il, category?.slug);
  const related: RelatedItem[] = [
    ...(place.district && category ? [{ href: locationPath(params.il, category.slug), label: `${place.city} ${category.label} Ustaları`, note: "Tüm ilçelerdeki profilleri gör." }] : []),
    ...(trade ? [{ href: `/meslekler/${trade.slug}`, label: `${trade.name} sayfası`, note: "İş kapsamını, fiyat etkenlerini ve örnek teklifi gör." }] : []),
    ...(trade ? [{ href: `/hesaplama-araclari/${trade.calculators[0]}`, label: "Maliyet hesaplama aracı", note: "Kendi rakamlarınla hesapla." }] : []),
    ...(trade ? [{ href: `/rehber/${trade.guides[0]}`, label: guides.find((g) => g.slug === trade.guides[0])?.title ?? "Rehber", note: "İşi tarif ederken ve teklifleri karşılaştırırken kullan." }] : []),
  ].slice(0, 4);
  const listUrl = `${siteOrigin}${path}`;

  return <>
    <JsonLd data={graph(
      webPageNode({ path, name: c.h1, description: c.description, type: "CollectionPage" }),
      breadcrumbNode(crumbs),
      { "@type": "ItemList", "@id": `${listUrl}#providers`, numberOfItems: providers.length, itemListOrder: "https://schema.org/ItemListUnordered",
        itemListElement: providers.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.display_name, url: `${siteOrigin}/usta-bul/${p.id}` })) },
    )} />
    <Band>
      <EdCrumbs items={crumbItems} />
      <div className="mt-6 max-w-[68ch]">
        <Eyebrow>{place.district ? place.city : "Usta bul"}</Eyebrow>
        <Display>{c.h1}</Display>
        <p className={`mt-6 ${body} ${muted}`}>{c.intro}</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href={request} className={pill}>Bu bölgede teklif al</Link><Link href={directoryLink} className={pillOutline}>Aramayı filtrele</Link></div>
        <p className={`mt-5 text-sm leading-6 ${muted}`}>Profiller ustalar tarafından yayımlanır. KaçaYapayım fiyat belirlemez; tutar ustanın yazılı teklifinde yer alır. Müşteri olarak kullanım ücretsizdir.</p>
      </div>
    </Band>
    <Band tone="gray" label="providers">
      <h2 id="providers" className={h2}>{c.name} {category ? `${category.label} profilleri` : "usta profilleri"}</h2>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{providers.map((p) => <ProviderCard key={p.id} provider={p} categories={directory.categories} />)}</div>
    </Band>
    {(!category || districts.length > 0) && <Band label="more-places">
      {!category && <>
        <h2 id="more-places" className={h2}>{place.city} için hizmetler</h2>
        <ul className="mt-6 flex flex-wrap gap-3">{c.cats.map((x) => <li key={x.slug}><Link href={locationPath(params.il, x.slug)} className={pillOutline}>{categoryLabel(x.slug, x.name)} ({x.count})</Link></li>)}</ul>
      </>}
      {category && districts.length > 0 && <>
        <h2 id="more-places" className={h2}>{place.city} ilçeleri</h2>
        <ul className="mt-6 flex flex-wrap gap-3">{districts.map((d) => <li key={d.slug}><Link href={locationPath(params.il, category.slug, d.slug)} className={pillOutline}>{d.name} {category.label}</Link></li>)}</ul>
      </>}
    </Band>}
    {related.length > 0 && <Band tone="gray" label="related"><Related items={related} title="Rehber, araç ve meslek sayfası" />
      <p className={`mt-8 ${muted}`}>Diğer şehirler ve hizmetler için <Link href="/usta-bul" className={proseLink}>usta rehberine</Link> dön.</p></Band>}
  </>;
}

