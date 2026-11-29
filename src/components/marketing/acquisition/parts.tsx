import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { breadcrumbNode, faqNode, graph, JsonLd, webPageNode } from "@/lib/marketing/seo";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
// Tailwind 4 scale utilities set the `scale` property, so it is listed in the transition.
const press = "transition-[background-color,scale] duration-300 ease-[var(--ease-spring)] active:scale-[.96] motion-reduce:transition-none";
export const pillPrimary = `inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-[16px] font-semibold text-white no-underline shadow-primary hover:bg-primary-hover ${press} ${focus}`;
export const pillSecondary = `inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-6 text-[16px] font-semibold text-ink no-underline shadow-xs hover:bg-surface-2 ${press} ${focus}`;
export const textLink = `font-semibold text-primary underline decoration-primary-200 decoration-2 underline-offset-4 hover:decoration-primary ${focus}`;
export const display = "font-display text-[clamp(2.5rem,1.6rem+4vw,4.5rem)] font-bold leading-[1.02] tracking-display text-ink text-balance";
export const headline = "font-display text-[clamp(1.875rem,1.3rem+2.2vw,2.875rem)] font-bold leading-[1.12] tracking-display text-ink text-balance";
export const title = "text-[clamp(1.125rem,1.05rem+.35vw,1.3125rem)] font-semibold leading-[1.3] tracking-heading text-ink";
export const lead = "text-[clamp(1.0625rem,1rem+.3vw,1.1875rem)] leading-[1.6] text-ink-2";
export const tile = "min-w-0 rounded-xl border border-line bg-surface p-6 shadow-xs sm:p-7";

export function Band({ tone = "white", children, label, id, className = "" }: { tone?: "white" | "gray"; children: ReactNode; label?: string; id?: string; className?: string }) {
  return <section id={id} aria-labelledby={label} className={`scroll-mt-28 py-16 sm:py-20 lg:py-24 ${tone === "gray" ? "border-y border-line-strong bg-surface" : "bg-canvas"} ${className}`}><div data-reveal className="mx-auto w-full min-w-0 max-w-[1180px] px-5 sm:px-8 lg:px-12">{children}</div></section>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="inline-flex items-center gap-2.5 text-[12.5px] font-bold uppercase tracking-wider text-ink-2"><span aria-hidden="true" className="h-1 w-[18px] bg-tape" />{children}</p>;
}

export function Intro({ eyebrow, h, id, text, center = false, as: Tag = "h2" }: { eyebrow?: string; h: string; id: string; text?: string; center?: boolean; as?: "h1" | "h2" }) {
  return <div className={`min-w-0 max-w-3xl ${center ? "mx-auto text-center" : ""}`}>{eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}<Tag id={id} className={`${eyebrow ? "mt-4" : ""} ${Tag === "h1" ? display : headline}`}>{h}</Tag>{text && <p className={`mt-5 max-w-[60ch] ${lead} ${center ? "mx-auto" : ""}`}>{text}</p>}</div>;
}

export function Crumbs({ items }: { items: { name: string; href?: string }[] }) {
  return <nav aria-label="İçerik yolu" className="text-sm text-ink-2"><ol className="flex flex-wrap items-center gap-x-2">{items.map((it, i) => <li key={it.name} className="flex items-center gap-2">{i > 0 && <span aria-hidden="true">/</span>}{it.href ? <Link href={it.href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{it.name}</Link> : <span aria-current="page">{it.name}</span>}</li>)}</ol></nav>;
}

/** Info-page header: breadcrumb, display title, lead and actions on the white band. */
export function PageHead({ crumbs, eyebrow, h, text, children }: { crumbs: { name: string; href?: string }[]; eyebrow: string; h: string; text: string; children?: ReactNode }) {
  return <section className="border-b border-line-strong bg-canvas pb-12 pt-4 sm:pb-16 lg:pb-20" aria-labelledby="page-title"><div className="mx-auto w-full min-w-0 max-w-[1180px] px-5 sm:px-8 lg:px-12"><Crumbs items={crumbs} />
    <div className="mt-6 sm:mt-10"><Intro as="h1" eyebrow={eyebrow} h={h} id="page-title" text={text} />{children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}</div></div></section>;
}

export function Photo({ src, alt, ratio = "aspect-[4/3]", sizes, priority = false, caption }: { src: string; alt: string; ratio?: string; sizes: string; priority?: boolean; caption?: string }) {
  return <figure className="m-0 min-w-0"><div className={`relative ${ratio} overflow-hidden rounded-2xl border border-line bg-neutral-soft`}><Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" /></div>{caption && <figcaption className="mt-3 text-[13px] leading-[1.45] text-muted sm:text-sm">{caption}</figcaption>}</figure>;
}

export function Steps({ items }: { items: readonly { title: string; text: string }[] }) {
  return <ol className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))]">{items.map((s, i) => <li key={s.title} className={`${tile} p-6`}><span aria-hidden="true" className="block border-b-4 border-tape pb-1 font-display text-[40px] font-bold leading-none text-ink tabular-nums w-fit">{String(i + 1).padStart(2, "0")}</span><h3 className={`mt-5 ${title}`}>{s.title}</h3><p className="mt-3 leading-[1.55] text-ink-2">{s.text}</p></li>)}</ol>;
}

export function Faq({ items, id = "faq-title", heading = "Sık sorulan sorular" }: { items: readonly (readonly [string, string])[]; id?: string; heading?: string }) {
  return <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16"><h2 id={id} className={headline}>{heading}</h2>
    <div className="grid min-w-0 gap-3">{items.map(([q, a]) => <details key={q} className="group rounded-xl border border-line bg-surface px-5 shadow-xs open:border-line-strong sm:px-6"><summary className={`flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[16px] font-semibold text-ink marker:content-none [&::-webkit-details-marker]:hidden ${focus}`}><span className="min-w-0">{q}</span><span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-md bg-neutral-soft text-lg leading-none text-ink-2 transition-transform duration-150 group-open:rotate-45 motion-reduce:transition-none">+</span></summary><p className="pb-5 leading-[1.65] text-ink-2">{a}</p></details>)}</div></div>;
}

export const ctaLight = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-tape px-6 text-[16px] font-bold text-ink no-underline shadow-primary transition-colors duration-150 hover:bg-tape-hover focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white";
export const ctaGhost = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-white/60 px-6 text-[16px] font-semibold text-white no-underline transition-colors duration-150 hover:bg-white/10 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white";

export function CtaBand({ h, text, id, children }: { h: string; text: string; id: string; children: ReactNode }) {
  return <section aria-labelledby={id} className="bg-canvas py-16 sm:py-20"><div className="mx-auto w-full min-w-0 max-w-[1180px] px-5 sm:px-8 lg:px-12"><div className="relative overflow-hidden rounded-xl bg-primary px-6 py-14 text-center sm:px-12 sm:py-20"><span aria-hidden="true" className="absolute inset-x-0 top-0 h-2 bg-tape" /><h2 id={id} className="relative mx-auto max-w-[20ch] font-display text-[clamp(1.875rem,1.3rem+2.2vw,2.875rem)] font-bold leading-[1.08] tracking-display !text-white text-balance">{h}</h2><p className="relative mx-auto mt-4 max-w-[48ch] text-lg leading-[1.6] text-white/85">{text}</p><div className="relative mt-8 flex flex-wrap justify-center gap-3">{children}</div></div></div></section>;
}

/** WebPage + BreadcrumbList (+ FAQPage only when the FAQ is visible on the page). */
export function PageLd({ path, name, description, type, crumbs, faqs, extra = [] }: { path: string; name: string; description: string; type?: string; crumbs: { name: string; path: string }[]; faqs?: readonly (readonly [string, string])[]; extra?: object[] }) {
  return <JsonLd data={graph(webPageNode({ path, name, description, type }), breadcrumbNode(crumbs), ...(faqs ? [faqNode(path, faqs)] : []), ...extra)} />;
}
