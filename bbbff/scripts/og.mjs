// Renders a 1200×630 share image for every route listed in .cache/routes.json (written by build.mjs).
// Uses the route's hero artwork, the federation mark and the page title. Requires Playwright (pre-installed
// in the build environment). Output: assets/og/<slug>.jpg, also copied into dist/assets/og/.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.warn('og: Playwright not available, keeping existing share images'); process.exit(0); }

const routes = JSON.parse(fs.readFileSync(path.join(root, '.cache/routes.json'), 'utf8'));
const media = JSON.parse(fs.readFileSync(path.join(root, 'content/media.json'), 'utf8'));
const settings = JSON.parse(fs.readFileSync(path.join(root, 'content/settings.json'), 'utf8'));
const heroes = Object.fromEntries(media.heroes.map((h) => [h.id, h]));
const outDir = path.join(root, 'assets/og');
fs.mkdirSync(outDir, { recursive: true });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const fileUrl = (p) => 'file://' + path.join(root, p.replace(/^\//, ''));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const tmp = path.join(root, '.cache/og.html');
for (const r of routes) {
  if (r.route === '/404.html') continue;
  const h = heroes[r.hero] || heroes['home-1'];
  const bg = (h.status === 'approved' || h.status === 'supplied') ? (h.share || h.desktop) : `/assets/art/${h.id}-d.svg`;
  const title = r.route === '/' ? 'Bodybuilding in Belize' : r.title;
  const kicker = r.kicker || settings.shortName;
  fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:B;src:url(${fileUrl('/assets/fonts/barlow-condensed-latin-800-normal.woff2')})}
@font-face{font-family:S;font-weight:700;src:url(${fileUrl('/assets/fonts/source-sans-3-latin-700-normal.woff2')})}
body{margin:0;width:1200px;height:630px;position:relative;overflow:hidden;background:#0b1a3a;font-family:S}
img.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:70% 50%}
.shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(6,14,32,.92) 0%,rgba(6,14,32,.6) 50%,rgba(6,14,32,.1) 80%)}
.t{position:absolute;left:64px;right:360px;bottom:70px;color:#fff}
.k{color:#fcb103;font-size:24px;letter-spacing:.12em;text-transform:uppercase;margin-bottom:14px}
h1{font-family:B;font-size:${title.length > 40 ? 68 : 84}px;line-height:.98;margin:0;text-transform:uppercase}
.brand{position:absolute;left:64px;top:52px;display:flex;align-items:center;gap:16px;color:#fff;font-size:22px}
.brand b{font-family:B;font-size:40px;color:#fcb103;letter-spacing:.06em}
.brand img{width:72px;height:72px}
</style><img class="bg" src="${fileUrl(bg)}"><div class="shade"></div>
<div class="brand"><img src="${fileUrl(settings.logo.badge)}"><div><b>${settings.shortName}</b><br>${esc(settings.siteName)}</div></div>
<div class="t"><div class="k">${esc(kicker)}</div><h1>${esc(title)}</h1></div>`);
  await page.goto('file://' + tmp);
  await page.evaluate(() => document.fonts.ready);
  const file = path.join(outDir, r.ogSlug + '.jpg');
  await page.screenshot({ path: file, type: 'jpeg', quality: 82 });
  const distOg = path.join(root, 'dist/assets/og');
  if (fs.existsSync(path.join(root, 'dist'))) { fs.mkdirSync(distOg, { recursive: true }); fs.copyFileSync(file, path.join(distOg, r.ogSlug + '.jpg')); }
}
await browser.close();
// remove share images for routes that no longer exist
const keep = new Set(routes.map((r) => r.ogSlug + '.jpg'));
for (const f of fs.readdirSync(outDir)) if (!keep.has(f)) fs.rmSync(path.join(outDir, f));
console.log(`og: rendered ${routes.length - 1} share images`);
