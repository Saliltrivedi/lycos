/**
 * Generates branded placeholder artwork (SVG → PNG via Sharp) so a freshly seeded site looks complete
 * without depending on external image hosts. Replace these from the admin panel with real photos.
 */
import sharp from 'sharp';

export type Palette = [string, string, string];

export const PALETTES: Palette[] = [
  ['#1E1B4B', '#4F46E5', '#06B6D4'],
  ['#0F172A', '#2563EB', '#22D3EE'],
  ['#312E81', '#7C3AED', '#F472B6'],
  ['#0C4A6E', '#0891B2', '#34D399'],
  ['#3B0764', '#9333EA', '#F59E0B'],
  ['#1E3A8A', '#4F46E5', '#F59E0B'],
  ['#134E4A', '#0D9488', '#A3E635'],
  ['#7C2D12', '#EA580C', '#FBBF24'],
];

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);
const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function defs(p: Palette, id = 'g') {
  return `<defs>
    <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p[0]}"/><stop offset="0.6" stop-color="${p[1]}"/><stop offset="1" stop-color="${p[2]}"/>
    </linearGradient>
    <radialGradient id="${id}r" cx="0.8" cy="0.2" r="0.7">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.35"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <pattern id="${id}d" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="#ffffff" fill-opacity="0.16"/></pattern>
  </defs>`;
}

function blobs(w: number, h: number, seed: number) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < 5; i++) {
    const cx = r() * w;
    const cy = r() * h;
    const rad = (0.12 + r() * 0.25) * Math.max(w, h);
    out += `<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${rad.toFixed(0)}" fill="#ffffff" fill-opacity="${(0.04 + r() * 0.07).toFixed(2)}"/>`;
  }
  return out;
}

function monitor(x: number, y: number, s: number, accent: string) {
  return `<g transform="translate(${x},${y}) scale(${s})">
    <rect x="0" y="0" width="220" height="140" rx="14" fill="#0B1020" fill-opacity="0.55" stroke="#ffffff" stroke-opacity="0.5" stroke-width="3"/>
    <rect x="18" y="20" width="110" height="10" rx="5" fill="${accent}"/>
    <rect x="18" y="42" width="170" height="8" rx="4" fill="#ffffff" fill-opacity="0.55"/>
    <rect x="18" y="60" width="140" height="8" rx="4" fill="#ffffff" fill-opacity="0.35"/>
    <rect x="18" y="78" width="160" height="8" rx="4" fill="#ffffff" fill-opacity="0.35"/>
    <rect x="18" y="100" width="70" height="20" rx="10" fill="${accent}" fill-opacity="0.9"/>
    <rect x="95" y="140" width="30" height="26" fill="#ffffff" fill-opacity="0.45"/>
    <rect x="60" y="164" width="100" height="10" rx="5" fill="#ffffff" fill-opacity="0.55"/>
  </g>`;
}

async function render(svg: string): Promise<Buffer> {
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/** Course thumbnail 800x500 */
export function courseArt(code: string, title: string, p: Palette, seed: number) {
  const w = 800;
  const h = 500;
  const fs = Math.min(112, Math.floor(400 / (code.length * 0.68)));
  return render(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${defs(p)}
    <rect width="${w}" height="${h}" fill="url(#g)"/><rect width="${w}" height="${h}" fill="url(#gd)"/>${blobs(w, h, seed)}
    <rect width="${w}" height="${h}" fill="url(#gr)"/>
    ${monitor(470, 150, 1.25, p[2])}
    <text x="56" y="250" font-family="${FONT}" font-weight="800" font-size="${fs}" fill="#ffffff" letter-spacing="-2">${esc(code)}</text>
    <text x="60" y="305" font-family="${FONT}" font-weight="500" font-size="26" fill="#ffffff" fill-opacity="0.85">${esc(title.length > 34 ? title.slice(0, 33) + '…' : title)}</text>
    <rect x="60" y="360" width="180" height="40" rx="20" fill="#ffffff" fill-opacity="0.18"/>
    <text x="150" y="387" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="17" fill="#ffffff" letter-spacing="2">LYCOS</text>
  </svg>`);
}

/** Hero banner 1920x900 (text is rendered by the website, so the art leaves the left side calm). */
export function bannerArt(p: Palette, seed: number) {
  const w = 1920;
  const h = 900;
  const r = rng(seed);
  let chips = '';
  const glyphs = ['&lt;/&gt;', '{ }', 'Py', 'JS', '#', 'AI', '₹', 'Σ'];
  for (let i = 0; i < 7; i++) {
    const x = 1050 + r() * 760;
    const y = 80 + r() * 720;
    chips += `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)})"><rect width="96" height="96" rx="24" fill="#ffffff" fill-opacity="0.12" stroke="#ffffff" stroke-opacity="0.3"/>
      <text x="48" y="60" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="34" fill="#ffffff">${glyphs[i % glyphs.length]}</text></g>`;
  }
  return render(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${defs(p)}
    <rect width="${w}" height="${h}" fill="url(#g)"/><rect width="${w}" height="${h}" fill="url(#gd)"/>${blobs(w, h, seed)}
    <rect width="${w}" height="${h}" fill="url(#gr)"/>
    ${monitor(1150, 250, 2.6, p[2])}${chips}
  </svg>`);
}

/** Generic illustration with a caption (gallery, facilities, about images). */
export function sceneArt(caption: string, p: Palette, seed: number, w = 1200, h = 800) {
  const r = rng(seed);
  let screens = '';
  const cols = 3;
  const rows = 2;
  const s = Math.min(w, h) / 900;
  for (let i = 0; i < cols * rows; i++) {
    const x = w * 0.12 + (i % cols) * (w * 0.27) + r() * 20;
    const y = h * 0.18 + Math.floor(i / cols) * (h * 0.33) + r() * 20;
    screens += monitor(x, y, s * 1.05, p[2]);
  }
  return render(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${defs(p)}
    <rect width="${w}" height="${h}" fill="url(#g)"/><rect width="${w}" height="${h}" fill="url(#gd)"/>${blobs(w, h, seed)}
    ${screens}<rect width="${w}" height="${h}" fill="url(#gr)"/>
    <rect x="0" y="${h - 120}" width="${w}" height="120" fill="#000000" fill-opacity="0.35"/>
    <text x="48" y="${h - 48}" font-family="${FONT}" font-weight="700" font-size="${Math.round(44 * Math.min(1, w / 1200))}" fill="#ffffff">${esc(caption)}</text>
  </svg>`);
}

/** Round-ish avatar with initials. */
export function avatarArt(name: string, p: Palette) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0]!.toUpperCase())
    .join('');
  return render(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">${defs(p)}
    <rect width="400" height="400" fill="url(#g)"/><rect width="400" height="400" fill="url(#gr)"/>
    <circle cx="200" cy="420" r="170" fill="#ffffff" fill-opacity="0.15"/>
    <text x="200" y="235" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="130" fill="#ffffff">${esc(initials)}</text>
  </svg>`);
}

/** Open Graph card 1200x630 with the logo composited on a white card. */
export async function ogArt(logoPng: Buffer, line: string) {
  const p = PALETTES[0]!;
  const bg = await render(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">${defs(p)}
    <rect width="1200" height="630" fill="url(#g)"/><rect width="1200" height="630" fill="url(#gd)"/>${blobs(1200, 630, 7)}
    <rect x="300" y="90" width="600" height="340" rx="28" fill="#ffffff"/>
    <text x="600" y="530" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="40" fill="#ffffff">${esc(line)}</text>
  </svg>`);
  const logo = await sharp(logoPng).resize({ width: 520, height: 280, fit: 'inside' }).toBuffer();
  const lm = await sharp(logo).metadata();
  return sharp(bg)
    .composite([{ input: logo, left: Math.round(600 - (lm.width ?? 520) / 2), top: Math.round(260 - (lm.height ?? 280) / 2) }])
    .png()
    .toBuffer();
}

/** Logo variant for dark backgrounds: dark grey / navy ink becomes white; brand colours are kept. */
export async function darkLogo(logoPng: Buffer) {
  const { data, info } = await sharp(logoPng).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    if (data[i + 3]! > 0 && r < 130 && g < 130 && b < 190) {
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

/** Square favicon from the yellow "L" roundel of the logo. */
export async function faviconFromLogo(logoPng: Buffer) {
  const size = 270;
  const crop = await sharp(logoPng).extract({ left: 136, top: 140, width: size, height: size }).png().toBuffer();
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 1}" fill="#fff"/></svg>`);
  // Sharp resizes before compositing, so mask first and resize in a second pass.
  const masked = await sharp(crop).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  return sharp(masked).resize(256, 256).png().toBuffer();
}
