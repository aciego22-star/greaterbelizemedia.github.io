// Generates provisional preview artwork (SVG) for every hero slot, album photo and video poster
// listed in content/media.json and content/videos.json. Real photographs replace these files
// through scripts/process-photo.py; this script never overwrites a slot that holds a photograph (status "supplied" or "approved").
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const media = JSON.parse(fs.readFileSync(path.join(root, 'content/media.json'), 'utf8'));
const outDir = path.join(root, 'assets/art');
fs.rmSync(outDir, { recursive: true, force: true }); // all files here are generated
fs.mkdirSync(outDir, { recursive: true });

const PALETTES = [
  { a: '#08142e', b: '#1b3a7a', glow: '#fcb103', soft: '#ffd766', line: '#3a5aa8' },
  { a: '#0a1230', b: '#2b2f78', glow: '#fcb103', soft: '#ffe08a', line: '#4b4fa0' },
  { a: '#061a26', b: '#0f4c63', glow: '#fcb103', soft: '#ffd766', line: '#2d7690' },
  { a: '#1e150d', b: '#6b5233', glow: '#e9c27a', soft: '#f6e3bd', line: '#8d7150' },
  { a: '#120d26', b: '#4a1f3a', glow: '#fcb103', soft: '#ffd27a', line: '#6e3a5c' }
];

// Deterministic pseudo-random so rebuilding gives identical files.
function rng(seed) {
  let s = 0;
  for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const f = (n) => Math.round(n * 10) / 10;

function laurel(cx, cy, r, color, opacity, rand) {
  let out = '';
  for (const side of [-1, 1]) {
    out += `<path d="M ${f(cx + side * r * 0.15)} ${f(cy + r)} Q ${f(cx + side * r * 1.15)} ${f(cy + r * 0.6)} ${f(cx + side * r * 0.85)} ${f(cy - r * 0.75)}" fill="none" stroke="${color}" stroke-width="${f(r * 0.03)}" opacity="${opacity}" stroke-linecap="round"/>`;
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      const ang = Math.PI * (0.5 - side * 0.0) + side * (Math.PI * 0.08 + t * Math.PI * 0.95);
      const px = cx + side * Math.sin(t * Math.PI * 0.62 + 0.25) * r * 0.98;
      const py = cy + r * 0.9 - t * r * 1.65;
      const len = r * (0.2 - t * 0.06);
      const rot = side * (40 + t * 35) + (side < 0 ? 180 : 0);
      out += `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(len)}" ry="${f(len * 0.38)}" transform="rotate(${f(rot + (rand() - 0.5) * 8)} ${f(px)} ${f(py)})" fill="${color}" opacity="${opacity}"/>`;
      void ang;
    }
  }
  return out;
}

function motif(kind, w, h, p, rand, portrait) {
  const cx = portrait ? w * 0.5 : w * 0.68;
  const cy = portrait ? h * 0.36 : h * 0.46;
  const s = portrait ? w * 0.42 : h * 0.4;
  let g = '';
  const cone = (x, spread, op) =>
    `<polygon points="${f(x - s * 0.06)},0 ${f(x + s * 0.06)},0 ${f(x + spread)},${f(h)} ${f(x - spread)},${f(h)}" fill="url(#beam)" opacity="${op}"/>`;
  const floor = `<ellipse cx="${f(cx)}" cy="${f(portrait ? h * 0.66 : h * 0.86)}" rx="${f(s * 1.6)}" ry="${f(s * 0.22)}" fill="${p.glow}" opacity="0.16"/>`;
  switch (kind) {
    case 'award': {
      g += cone(cx, s * 1.1, 0.55) + floor;
      const top = cy - s * 0.55;
      g += `<path d="M ${f(cx - s * 0.42)} ${f(top)} h ${f(s * 0.84)} c 0 ${f(s * 0.55)} ${f(-s * 0.18)} ${f(s * 0.72)} ${f(-s * 0.32)} ${f(s * 0.8)} v ${f(s * 0.25)} h ${f(s * 0.2)} v ${f(s * 0.12)} h ${f(-s * 0.6)} v ${f(-s * 0.12)} h ${f(s * 0.2)} v ${f(-s * 0.25)} c ${f(-s * 0.14)} ${f(-s * 0.08)} ${f(-s * 0.32)} ${f(-s * 0.25)} ${f(-s * 0.32)} ${f(-s * 0.8)} z" fill="url(#gold)"/>`;
      g += `<path d="M ${f(cx - s * 0.42)} ${f(top + s * 0.08)} c ${f(-s * 0.25)} 0 ${f(-s * 0.25)} ${f(s * 0.35)} ${f(s * 0.02)} ${f(s * 0.42)} M ${f(cx + s * 0.42)} ${f(top + s * 0.08)} c ${f(s * 0.25)} 0 ${f(s * 0.25)} ${f(s * 0.35)} ${f(-s * 0.02)} ${f(s * 0.42)}" fill="none" stroke="${p.glow}" stroke-width="${f(s * 0.04)}"/>`;
      g += `<rect x="${f(cx - s * 0.42)}" y="${f(top + s * 1.22)}" width="${f(s * 0.84)}" height="${f(s * 0.16)}" rx="${f(s * 0.02)}" fill="${p.line}"/>`;
      g += laurel(cx, cy + s * 0.05, s * 0.95, p.soft, 0.22, rand);
      break;
    }
    case 'laurel':
      g += cone(cx, s * 0.9, 0.45) + floor;
      g += laurel(cx, cy, s * 0.9, p.glow, 0.9, rand);
      g += `<circle cx="${f(cx)}" cy="${f(cy - s * 0.05)}" r="${f(s * 0.32)}" fill="none" stroke="${p.soft}" stroke-width="${f(s * 0.015)}" opacity="0.5"/>`;
      break;
    case 'spotlight':
      g += cone(cx - s * 0.6, s * 0.7, 0.5) + cone(cx + s * 0.6, s * 0.7, 0.5) + floor;
      for (let i = 0; i < 7; i++) {
        const y = (portrait ? h * 0.66 : h * 0.86) + i * s * 0.07;
        g += `<line x1="0" y1="${f(y)}" x2="${f(w)}" y2="${f(y)}" stroke="${p.line}" stroke-width="2" opacity="${f(0.5 - i * 0.06)}"/>`;
      }
      break;
    case 'lineup': {
      g += floor;
      const n = portrait ? 4 : 7;
      for (let i = 0; i < n; i++) {
        const x = cx + (i - (n - 1) / 2) * s * (portrait ? 0.42 : 0.34);
        g += cone(x, s * 0.16, 0.35);
        g += `<rect x="${f(x - s * 0.06)}" y="${f(cy - s * 0.2)}" width="${f(s * 0.12)}" height="${f(s * 0.95)}" rx="${f(s * 0.05)}" fill="${p.soft}" opacity="0.14"/>`;
      }
      g += `<rect x="${f(cx - s * 1.6)}" y="${f(cy - s * 0.85)}" width="${f(s * 3.2)}" height="${f(s * 0.16)}" fill="${p.soft}" opacity="0.12"/>`;
      break;
    }
    case 'curtains': {
      for (let i = 0; i < 14; i++) {
        const x = (i / 13) * w;
        g += `<rect x="${f(x - w * 0.03)}" y="0" width="${f(w * 0.05)}" height="${f(h)}" fill="${i % 2 ? p.b : p.a}" opacity="0.55"/>`;
      }
      g += `<path d="M 0 0 H ${f(w)} V ${f(h * 0.12)} Q ${f(w / 2)} ${f(h * 0.22)} 0 ${f(h * 0.12)} Z" fill="${p.a}" opacity="0.9"/>`;
      g += cone(cx, s * 1.2, 0.5) + floor;
      break;
    }
    case 'podium': {
      g += cone(cx, s * 1.0, 0.45);
      const base = portrait ? h * 0.62 : h * 0.86;
      const bw = s * 0.55;
      [[0, 1.0, '1'], [-1, 0.68, '2'], [1, 0.48, '3']].forEach(([o, ht]) => {
        g += `<rect x="${f(cx + o * bw - bw / 2)}" y="${f(base - s * ht)}" width="${f(bw * 0.96)}" height="${f(s * ht)}" fill="${o === 0 ? 'url(#gold)' : p.line}" opacity="${o === 0 ? 1 : 0.85}"/>`;
      });
      break;
    }
    case 'mirror': {
      g += `<rect x="${f(cx - s * 0.7)}" y="${f(cy - s * 0.85)}" width="${f(s * 1.4)}" height="${f(s * 1.6)}" rx="${f(s * 0.06)}" fill="${p.a}" stroke="${p.line}" stroke-width="${f(s * 0.03)}"/>`;
      for (let i = 0; i < 6; i++) {
        const y = cy - s * 0.78 + i * s * 0.3;
        g += `<circle cx="${f(cx - s * 0.78)}" cy="${f(y)}" r="${f(s * 0.045)}" fill="${p.soft}"/><circle cx="${f(cx + s * 0.78)}" cy="${f(y)}" r="${f(s * 0.045)}" fill="${p.soft}"/>`;
      }
      g += `<rect x="${f(cx - s * 0.6)}" y="${f(cy - s * 0.75)}" width="${f(s * 1.2)}" height="${f(s * 1.4)}" fill="url(#beam)" opacity="0.35"/>`;
      break;
    }
    case 'document': {
      for (let i = 2; i >= 0; i--) {
        const dx = (i - 1) * s * 0.18, rot = (i - 1) * 6;
        g += `<g transform="rotate(${rot} ${f(cx + dx)} ${f(cy)})"><rect x="${f(cx + dx - s * 0.48)}" y="${f(cy - s * 0.66)}" width="${f(s * 0.96)}" height="${f(s * 1.3)}" fill="${i === 0 ? '#f4ecda' : '#d9cfb8'}" opacity="${i === 0 ? 0.95 : 0.6}"/>`;
        if (i === 0) {
          g += `<rect x="${f(cx + dx - s * 0.36)}" y="${f(cy - s * 0.52)}" width="${f(s * 0.5)}" height="${f(s * 0.07)}" fill="${p.a}"/>`;
          for (let l = 0; l < 9; l++) g += `<rect x="${f(cx + dx - s * 0.36)}" y="${f(cy - s * 0.32 + l * s * 0.09)}" width="${f(s * (0.72 - (l % 3) * 0.08))}" height="${f(s * 0.025)}" fill="${p.line}" opacity="0.6"/>`;
          g += `<circle cx="${f(cx + dx + s * 0.25)}" cy="${f(cy + s * 0.48)}" r="${f(s * 0.09)}" fill="none" stroke="${p.glow}" stroke-width="${f(s * 0.02)}"/>`;
        }
        g += '</g>';
      }
      break;
    }
    case 'mic': {
      g += cone(cx, s * 0.8, 0.4);
      g += `<rect x="${f(cx - s * 0.18)}" y="${f(cy - s * 0.65)}" width="${f(s * 0.36)}" height="${f(s * 0.7)}" rx="${f(s * 0.18)}" fill="url(#gold)"/>`;
      for (let i = 0; i < 5; i++) g += `<line x1="${f(cx - s * 0.18)}" x2="${f(cx + s * 0.18)}" y1="${f(cy - s * 0.5 + i * s * 0.1)}" y2="${f(cy - s * 0.5 + i * s * 0.1)}" stroke="${p.a}" stroke-width="${f(s * 0.012)}" opacity="0.5"/>`;
      g += `<path d="M ${f(cx - s * 0.3)} ${f(cy - s * 0.15)} a ${f(s * 0.3)} ${f(s * 0.3)} 0 0 0 ${f(s * 0.6)} 0" fill="none" stroke="${p.soft}" stroke-width="${f(s * 0.03)}"/>`;
      g += `<line x1="${f(cx)}" x2="${f(cx)}" y1="${f(cy + s * 0.15)}" y2="${f(cy + s * 0.6)}" stroke="${p.soft}" stroke-width="${f(s * 0.03)}"/>`;
      for (let r = 1; r <= 3; r++) g += `<path d="M ${f(cx + s * (0.3 + r * 0.18))} ${f(cy - s * (0.35 + r * 0.05))} q ${f(s * 0.12)} ${f(s * (0.2 + r * 0.05))} 0 ${f(s * (0.4 + r * 0.1))}" fill="none" stroke="${p.glow}" stroke-width="${f(s * 0.018)}" opacity="${f(0.7 - r * 0.15)}"/>`;
      break;
    }
    case 'prints': {
      const n = 5;
      for (let i = 0; i < n; i++) {
        const x = cx + (rand() - 0.5) * s * 1.8, y = cy + (rand() - 0.5) * s * 1.0, rot = (rand() - 0.5) * 24;
        const pw = s * (0.55 + rand() * 0.2), ph = pw * (rand() > 0.5 ? 1.25 : 0.78);
        g += `<g transform="rotate(${f(rot)} ${f(x)} ${f(y)})"><rect x="${f(x - pw / 2)}" y="${f(y - ph / 2)}" width="${f(pw)}" height="${f(ph)}" fill="#efe6d2"/><rect x="${f(x - pw / 2 + pw * 0.07)}" y="${f(y - ph / 2 + pw * 0.07)}" width="${f(pw * 0.86)}" height="${f(ph - pw * 0.24)}" fill="${p.b}"/><rect x="${f(x - pw / 2 + pw * 0.07)}" y="${f(y - ph / 2 + pw * 0.07)}" width="${f(pw * 0.86)}" height="${f(ph - pw * 0.24)}" fill="url(#beam)" opacity="0.5"/></g>`;
      }
      break;
    }
    case 'camera': {
      g += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.62)}" fill="${p.a}" stroke="${p.line}" stroke-width="${f(s * 0.05)}"/>`;
      g += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.42)}" fill="none" stroke="${p.glow}" stroke-width="${f(s * 0.02)}" opacity="0.8"/>`;
      g += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.24)}" fill="url(#beam)"/>`;
      g += `<circle cx="${f(cx - s * 0.1)}" cy="${f(cy - s * 0.1)}" r="${f(s * 0.06)}" fill="#fff" opacity="0.5"/>`;
      const c = s * 0.9, L = s * 0.18, t = f(s * 0.02);
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        g += `<path d="M ${f(cx + sx * c)} ${f(cy + sy * c - sy * L)} V ${f(cy + sy * c)} H ${f(cx + sx * c - sx * L)}" fill="none" stroke="${p.soft}" stroke-width="${t}" opacity="0.7"/>`;
      }
      g += `<circle cx="${f(cx + c - s * 0.05)}" cy="${f(cy - c + s * 0.05)}" r="${f(s * 0.035)}" fill="#e5484d"/>`;
      break;
    }
    case 'desk': {
      g += cone(cx, s * 1.0, 0.4);
      g += `<rect x="${f(cx - s * 0.9)}" y="${f(cy - s * 0.75)}" width="${f(s * 1.8)}" height="${f(s * 0.42)}" fill="${p.line}"/><rect x="${f(cx - s * 0.9)}" y="${f(cy - s * 0.75)}" width="${f(s * 0.25)}" height="${f(s * 0.42)}" fill="url(#gold)"/>`;
      g += laurel(cx + s * 0.35, cy - s * 0.54, s * 0.12, p.glow, 0.9, rand);
      g += `<rect x="${f(cx - s * 1.1)}" y="${f(cy + s * 0.2)}" width="${f(s * 2.2)}" height="${f(s * 0.12)}" fill="${p.soft}" opacity="0.8"/><rect x="${f(cx - s * 1.0)}" y="${f(cy + s * 0.32)}" width="${f(s * 2.0)}" height="${f(s * 0.45)}" fill="${p.a}" stroke="${p.line}" stroke-width="3"/>`;
      g += `<rect x="${f(cx - s * 0.5)}" y="${f(cy + s * 0.05)}" width="${f(s * 0.32)}" height="${f(s * 0.15)}" fill="#f4ecda" transform="rotate(-8 ${f(cx - s * 0.34)} ${f(cy + s * 0.12)})"/>`;
      break;
    }
    default:
      g += cone(cx, s, 0.5);
  }
  return g;
}

function svg(id, kind, hue, w, h, portrait) {
  const p = PALETTES[hue % PALETTES.length];
  const rand = rng(id + w + 'x' + h);
  const dots = Array.from({ length: 70 }, () => `<circle cx="${f(rand() * w)}" cy="${f(rand() * h * 0.7)}" r="${f(0.8 + rand() * 2.2)}" fill="${p.soft}" opacity="${f(0.05 + rand() * 0.18)}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.a}"/><stop offset="1" stop-color="${p.b}"/></linearGradient>
<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.soft}" stop-opacity="0.9"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></linearGradient>
<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="0.5" stop-color="${p.glow}"/><stop offset="1" stop-color="#b37a00"/></linearGradient>
<radialGradient id="vig" cx="${portrait ? 0.5 : 0.68}" cy="0.4" r="0.85"><stop offset="0.45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></radialGradient>
</defs>
<rect width="${w}" height="${h}" fill="url(#bg)"/>${dots}
${motif(kind, w, h, p, rand, portrait)}
<rect width="${w}" height="${h}" fill="url(#vig)"/>
</svg>`;
}

const write = (name, content) => fs.writeFileSync(path.join(outDir, name), content.replace(/\n/g, ''));
let count = 0;

for (const hero of media.heroes) {
  if (hero.status && hero.status !== 'provisional') continue; // a photograph fills this slot
  const home = hero.route === '/';
  write(`${hero.id}-d.svg`, svg(hero.id, hero.motif, hero.hue, 1920, home ? 1080 : 960, false));
  write(`${hero.id}-m.svg`, svg(hero.id + 'm', hero.motif, hero.hue, 1080, home ? 1920 : 1350, true));
  count += 2;
}
const RATIOS = { '3:2': [1500, 1000], '2:3': [1000, 1500], '16:9': [1600, 900], '4:5': [1200, 1500], '1:1': [1200, 1200] };
for (const album of media.albums) {
  for (const photo of album.photos) {
    if (photo.status && photo.status !== 'provisional') continue;
    const [w, h] = RATIOS[photo.ratio] || RATIOS['3:2'];
    write(`${photo.id}.svg`, svg(photo.id, photo.motif, photo.hue, w, h, h > w));
    count++;
  }
}
console.log(`art: wrote ${count} provisional SVGs to assets/art/`);
