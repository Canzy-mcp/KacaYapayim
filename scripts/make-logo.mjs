// Builds the "Kalem çizgisi" logo as outlined SVG from Bricolage Grotesque ExtraBold, then the PNG source.
// Usage: node scripts/make-logo.mjs <path to Bricolage latin .woff2>   (then: node scripts/prepare-brand.mjs)
import fontkit from '@pdf-lib/fontkit';
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';

const font = fontkit.create(readFileSync(process.argv[2]));
const INK = '#1f1b16', PAPER = '#f5f2ec', TAPE = '#f2c230';
const r = (n) => Math.round(n * 10) / 10;

// Outlined text: returns svg path data in a y-down space, plus bbox and per-glyph boxes.
function text(str, size, x0, baseline, tracking = -0.02) {
  const s = size / font.unitsPerEm, run = font.layout(str);
  let x = x0, d = '', boxes = [];
  run.glyphs.forEach((g, i) => {
    const t = g.path.mapPoints((px, py) => [x + px * s, baseline - py * s]);
    d += t.toSVG();
    const b = g.bbox; boxes.push({ char: [...str][i], x1: x + b.minX * s, x2: x + b.maxX * s, bottom: baseline - b.minY * s });
    x += run.positions[i].xAdvance * s + tracking * size;
  });
  return { d, width: x - x0 - tracking * size, boxes };
}

// Hand-drawn carpenter-pencil stroke from x1 to x2 around y: slight wave, tapered ends.
function pencil(x1, x2, y, h) {
  const w = x2 - x1, top = [], bot = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48, x = x1 + w * t, taper = Math.sqrt(Math.min(1, t * 9, (1 - t) * 7));
    const wave = Math.sin(t * Math.PI * 1.1 + 0.3) * h * 0.18 + Math.sin(t * Math.PI * 5.3) * h * 0.04;
    top.push([x, y - h * 0.5 * taper + wave]); bot.push([x, y + h * 0.5 * taper + wave * 0.6 + h * 0.06]);
  }
  const pts = [...top, ...bot.reverse()];
  return 'M' + pts.map(([a, b]) => `${r(a)} ${r(b)}`).join('L') + 'Z';
}

// Mark: ink tile, paper K, pencil line under it.
{
  const S = 1024, k = text('K', 600, 0, 0);
  const kx = (S - k.width) / 2, base = 650;
  const K = text('K', 600, kx, base);
  const line = pencil(kx - 30, kx + k.width + 30, base + 92, 64);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}"><rect width="${S}" height="${S}" rx="${S * 0.22}" fill="${INK}"/><path d="${K.d}" fill="${PAPER}"/><path d="${line}" fill="${TAPE}"/></svg>`;
  writeFileSync('public/brand/logo-mark.svg', svg);
  await sharp(Buffer.from(svg), { density: 300 }).resize(1254, 1254).png().toFile('public/brand/logo-source.png');
}

// Stacked wordmark: "Kaça" / pencil line (broken around the ç cedilla) / "Yapayım".
for (const [file, color] of [['public/brand/logo-wordmark.svg', INK], ['public/brand/logo-wordmark-light.svg', PAPER]]) {
  const top = text('Kaça', 200, 0, 150), bottom = text('Yapayım', 118, 0, 0);
  const W = Math.max(top.width, bottom.width), pad = 12;
  const t = text('Kaça', 200, pad + (W - top.width) / 2, 150);
  const b = text('Yapayım', 118, pad + (W - bottom.width) / 2, 306);
  const c = t.boxes.find((x) => x.char === 'ç'), ly = 182, gap = 10;
  const lineL = pencil(pad - 2, c.x1 + (c.x2 - c.x1) * 0.3 - gap, ly, 20);
  const lineR = pencil(c.x1 + (c.x2 - c.x1) * 0.7 + gap, pad + W + 2, ly, 20);
  const H = 342;
  writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(W + pad * 2)} ${H}"><path d="${t.d}" fill="${color}"/><path d="${lineL}${lineR}" fill="${TAPE}"/><path d="${b.d}" fill="${color}"/></svg>`);
}
console.log('logo-mark.svg, logo-wordmark(.light).svg, logo-source.png written');
