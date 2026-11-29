import Link from "next/link";
import { notFound } from "next/navigation";
import { guides, guideChecks } from "@/lib/marketing/content";
import { calculators } from "@/lib/marketing/calculators";
import { formatDateTr, guideMetaTitles, guideDates, guideFaqs, guideGroups, guideBodies, guideLeads, guideMetaDescriptions, guideRelatedSlugs, karMarjiSecondExample, karMarjiSteps, guideTables, guideTradeSlugs, marjGuideSlugs, marjMarkupTable, sourcesFor } from "@/lib/marketing/guides-data";
import { breadcrumbNode, faqNode, graph, JsonLd, ogImageUrl, organizationId, siteMetadata, siteOrigin, siteSummary, webPageNode, websiteId } from "@/lib/marketing/seo";
import { tradeBySlug } from "@/lib/marketing/trades";
import { Band, Byline, Callout, Display, EdCrumbs, Eyebrow, FaqList, Photo, Related, SourceList, Summary, Table, body, h2, imageNode, muted, pill, pillOutline, proseLink, type RelatedItem } from "@/lib/marketing/editorial";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return guides.map(g => ({ slug: g.slug })); }
export async function generateMetadata({ params }: Props) {
  const { slug } = await params; const g = guides.find(x => x.slug === slug);
  return g ? siteMetadata(guideMetaTitles[g.slug] ?? g.title, guideMetaDescriptions[g.slug] ?? (g.answer.length > 155 ? `${g.answer.slice(0, 152).trimEnd()}...` : g.answer), `/rehber/${g.slug}`, { type: "article", publishedTime: guideDates[g.slug].published, modifiedTime: guideDates[g.slug].modified }) : {};
}

export default async function Page({ params }: Props) {
  const { slug } = await params; const g = guides.find(x => x.slug === slug); if (!g) notFound();
  const path = `/rehber/${g.slug}`; const url = `${siteOrigin}${path}`; const dates = guideDates[g.slug];
  const checks = guideChecks[g.slug]; const table = guideTables[g.slug]; const faqs = guideFaqs[g.slug]; const sources = sourcesFor(g.slug); const lead = guideLeads[g.slug];
  const group = guideGroups.find(x => (x.slugs as readonly string[]).includes(g.slug))!;
  const siblings = (guideRelatedSlugs[g.slug] ?? []).flatMap(slug => guides.find(x => x.slug === slug) ?? []);
  const calc = calculators.find(c => g.related === `/hesaplama-araclari/${c.slug}`);
  const trade = tradeBySlug(guideTradeSlugs(g.slug)[0]);
  const photo = ["boyaci-teklifi-nasil-hazirlanir", "elektrik-isi-nasil-fiyatlandirilir"].includes(g.slug) && trade ? { src: `/images/marketing/${trade.image}.webp`, alt: trade.imageAlt, caption: "Temsili görsel" } : null;
  const isCustomer = (guideGroups.find(x => x.id === "usta-secimi")!.slugs as readonly string[]).includes(g.slug); const bodies = guideBodies[g.slug];
  const isMarj = (marjGuideSlugs as readonly string[]).includes(g.slug);
  const crumbs = [{ name: "Ana Sayfa", path: "/" }, { name: "Rehber", path: "/rehber" }, { name: g.title, path }];
  const related: RelatedItem[] = [
    ...(calc ? [{ href: g.related, label: calc.title, note: "Kendi rakamlarınla hesapla." }] : []),
    ...siblings.map(s => ({ href: `/rehber/${s.slug}`, label: s.title, note: s.answer })),
  ].slice(0, 4);
  return <article>
    <JsonLd data={graph(
      webPageNode({ path, name: g.title, description: g.answer }), breadcrumbNode(crumbs),
      { "@type": "Article", "@id": `${url}#article`, headline: g.title, description: g.answer, datePublished: dates.published, dateModified: dates.modified, inLanguage: "tr-TR", isAccessibleForFree: true, author: { "@id": organizationId }, publisher: { "@id": organizationId }, publishingPrinciples: `${siteOrigin}/yayin-politikasi`, isPartOf: { "@id": websiteId }, mainEntityOfPage: { "@id": `${url}#webpage` }, image: photo ? { "@id": `${url}#photo` } : ogImageUrl(g.title, g.answer, `/rehber/${g.slug}`), citation: sources.map(s => ({ "@type": "CreativeWork", name: s.label, url: s.url.startsWith("http") ? s.url : `${siteOrigin}${s.url}` })) },
      ...(photo ? [imageNode(url, "photo", photo.src, photo.alt, photo.caption)] : []),
      ...(faqs ? [faqNode(path, faqs)] : []),
    )} />
    <Band>
      <div className="mx-auto max-w-[68ch]">
        <EdCrumbs items={[{ name: "Ana Sayfa", href: "/" }, { name: "Rehber", href: "/rehber" }, { name: g.title }]} />
        <div className="mt-6"><Eyebrow>{group.question}</Eyebrow></div>
        <Display>{g.title}</Display>
        <Byline updatedLabel="Son güncelleme" modified={dates.modified} formatted={formatDateTr(dates.modified)} />
        <p className={`mt-8 ${body} text-[1.1875rem] font-medium sm:text-[1.375rem] sm:leading-[1.5]`}>{lead.direct}</p>
        <Summary items={lead.summary} />
        {photo && <div className="mt-8"><Photo src={photo.src} alt={photo.alt} caption={photo.caption} priority sizes="(min-width: 768px) 68ch, 100vw" /></div>}
        <p className={`mt-6 text-sm leading-6 ${muted}`}>{siteSummary} Bu yazıdaki rakamlar hesap örneğidir, piyasa fiyatı değildir.</p>
      </div>
    </Band>
    <Band tone="gray" narrow>
      <h2 className={h2}>{isCustomer ? "Kısa kural" : "Formül"}</h2><p className={`mt-4 ${body} font-medium`}>{g.formula}</p>
      <h2 className={`${h2} mt-14`}>{isCustomer ? "Örnek" : "Çalışılmış örnek"}</h2><p className={`mt-4 ${body}`}>{g.example}</p>
      {table && <Table caption={table.caption} head={table.head} rows={table.rows} />}
      <Callout tone="note" title="Örnekteki varsayımlar"><p>{lead.assumptions}</p></Callout>
      {g.slug === "kar-marji-nasil-hesaplanir" && <>
        <h2 className={`${h2} mt-14`}>Adım adım kâr marjı hesaplama</h2>
        <ol className="mt-5 grid gap-3">{karMarjiSteps.map(([t, d], i) => <li key={t} className="flex gap-3 border-t border-line-strong pt-4 leading-[1.6]"><span aria-hidden="true" className="mt-1 grid size-6 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary">{i + 1}</span><span className="min-w-0"><strong>{t}.</strong> {d}</span></li>)}</ol>
        <p className={`mt-6 ${body}`}>Aynı yolu başka rakamlarla da izleyebilirsin. Maliyet 12.500 TL, satış fiyatı 17.500 TL olan bir işte sonuç şöyledir.</p>
        <Table caption={karMarjiSecondExample.caption} head={karMarjiSecondExample.head} rows={karMarjiSecondExample.rows} />
        <p className={`mt-4 ${body}`}>Tersini de yapabilirsin: hedef marj belliyse fiyat = maliyet ÷ (1 − marj). Maliyet 30.000 TL ve hedef marj %25 ise fiyat 30.000 ÷ 0,75 = 40.000 TL olur. Hesabı kendi rakamlarınla <Link href="/hesaplama-araclari/kar-marji" className={proseLink}>kâr marjı hesaplama aracında</Link> dene.</p>
      </>}
      {isMarj && <>
        <h2 className={`${h2} mt-14`}>Kâr marjı ve markup farkı</h2>
        <p className={`mt-4 ${body}`}>İki yüzde aynı kârdan çıkar ama farklı tabana bölünür. Aşağıdaki tablo aynı 20.000 TL maliyeti iki yöntemle gösterir.</p>
        <Table caption={marjMarkupTable.caption} head={marjMarkupTable.head} rows={marjMarkupTable.rows} />
        <p className="mt-6"><Link href="/hesaplama-araclari/kar-marji" className={pill}>Kâr marjı hesaplama aracı</Link></p>
        <p className={`mt-4 ${body}`}>{g.slug === "kar-marji-nasil-hesaplanir" ? <>Farkı ayrıntısıyla <Link href="/rehber/markup-ve-marj-farki" className={proseLink}>markup ve marj rehberinde</Link> oku.</> : <>Marjın nasıl çıkarıldığını <Link href="/rehber/kar-marji-nasil-hesaplanir" className={proseLink}>kâr marjı nasıl hesaplanır rehberinde</Link> adım adım gör.</>}</p>
      </>}
    </Band>
    {bodies && <Band narrow>{bodies.map((b, i) => <section key={b.h} className={i ? "mt-12" : ""}><h2 className={h2}>{b.h}</h2>{b.p.map(t => <p key={t} className={`mt-4 ${body}`}>{t}</p>)}</section>)}</Band>}
    <Band narrow tone={bodies ? "gray" : "white"}>
      <h2 className={h2}>Uygulamada neye dikkat etmeli?</h2><p className={`mt-4 ${body}`}>{g.detail}</p>
      <h2 className={`${h2} mt-14`}>{checks.heading}</h2>
      <ul className="mt-5 grid gap-3">{checks.items.map(item => <li key={item} className="flex gap-3 border-t border-line-strong pt-4 leading-[1.6]"><span aria-hidden="true" className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary">✓</span><span className="min-w-0">{item}</span></li>)}</ul>
      <Callout tone="warn" title="Sınırlar"><p>{checks.caution}</p></Callout>
      {isCustomer && <Callout tone="note" title="KaçaYapayım'da teklif al"><p>İşini tarif et, bölgendeki ustalardan teklif gelsin. Teklifleri kapsamlarıyla yan yana karşılaştır. Müşteri olarak kullanım ücretsizdir.</p><div className="mt-5 flex flex-wrap gap-3"><Link href="/talepler/yeni" className={pill}>İş ilanı ver</Link><Link href="/usta-bul" className={pillOutline}>Usta bul</Link></div></Callout>}
    </Band>
    {faqs && <Band tone="gray" narrow label="faq-title"><FaqList items={faqs} /></Band>}
    <Band tone={faqs ? "white" : "gray"} label="related">
      <Related items={related} title="Aynı konudaki rehberler ve araçlar" />
      <p className={`mt-8 ${muted}`}>{trade ? <><Link href={`/usta-bul?category=${trade.category}`} className={proseLink}>{trade.name} ustası bul</Link>{" · "}</> : <><Link href="/usta-bul" className={proseLink}>Usta bul</Link>{" · "}</>}Diğer rehberler: <Link href="/rehber" className={proseLink}>Tüm rehberler</Link></p>
      <div className="mt-12 max-w-[68ch]"><SourceList items={sources} /></div>
    </Band>
  </article>;
}
