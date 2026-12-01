// Builds deliverables/BBBFF_Board_Preview.html: ONE self-contained file made from the built site in dist/
// (same pages, styles, script and images). It opens offline in any browser and also runs as a claude.ai
// artifact, so it follows that viewer's rules:
//   • images are embedded (blob: URLs made from base64), fonts are embedded as data: URIs;
//   • pages are swapped in place and addressed by a plain hash name: #whats-new, #competitions--mr-belize-2026,
//     with an in-page anchor after three hyphens: #competitions--mr-belize-2026---results;
//   • YouTube cannot be embedded in the viewer, so the play button links to the video instead.
//   node scripts/preview.mjs [distDir] [outFile]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.resolve(process.argv.slice(2).filter((a) => !a.startsWith('--'))[0] || path.join(root, 'dist'));
const posArgs = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const EXTERNAL = process.argv.includes('--external-media'); // videos stay as files beside the page (artifact build)
const out = path.resolve(posArgs[1] || path.join(root, 'deliverables/BBBFF_Board_Preview.html'));
const MIME = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk(dist);

const routeOf = (f) => { const r = '/' + path.relative(dist, f).split(path.sep).join('/'); return r.endsWith('index.html') ? r.slice(0, -10) : r; };
const nameOf = (route) => (route === '/' ? 'home' : route === '/404.html' ? 'not-found' : route.replace(/^\/|\/$/g, '').replace(/\//g, '--'));
const hashFor = (route, anchor) => '#' + nameOf(route) + (anchor ? '---' + anchor : '');

// ---- pages ----
const pages = {};
for (const f of files.filter((x) => x.endsWith('.html'))) {
  const route = routeOf(f);
  const html = fs.readFileSync(f, 'utf8');
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || 'BBBFF';
  const bodyClass = (html.match(/<body class="([^"]*)"/) || [])[1] || '';
  let body = html.slice(html.indexOf('>', html.indexOf('<body')) + 1, html.lastIndexOf('</body>'));
  body = body
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<source type="image\/avif"[^>]*>/g, '')
    .replace(/(\/assets\/photos\/[a-z0-9-]+-(?:d|m))\.jpg/g, '$1.webp')
    // in-page anchors first (they keep their page), then internal links → hash names
    .replace(/href="#([^"]+)"/g, (m, a) => `href="${hashFor(route, a)}"`)
    .replace(/href="(\/(?!assets\/)[^"#]*)(?:#([^"]*))?"/g, (m, r, a) => `href="${hashFor(r.endsWith('/') || r.endsWith('.html') ? r : r + '/', a)}"`);
  // YouTube players: the viewer cannot embed other sites, so link to the video
  body = body.replace(/<div class="player" data-player data-yt="([^"]+)" data-title="([^"]*)">([\s\S]*?)<button type="button" class="player-play" data-play[^>]*>([\s\S]*?)<\/button><p class="player-note">[^<]*<\/p><\/div>/g,
    (m, id, t, pic, inner) => `<div class="player">${pic}<a class="player-play" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${inner.replace('<span>Play</span>', '<span>Watch on YouTube</span>')}</a><p class="player-note">Opens on YouTube. On the live site the video plays here after a click.</p></div>`);
  pages[nameOf(route)] = { route, title, bodyClass, body };
}

// ---- styles with embedded fonts ----
let css = fs.readFileSync(path.join(dist, 'assets/site.css'), 'utf8')
  .replace(/url\((\/assets\/fonts\/[^)]+\.woff2)\)/g, (m, p) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(dist, p)).toString('base64')})`);
css += '\nhtml{color-scheme:light}\n';
const js = fs.readFileSync(path.join(dist, 'assets/site.js'), 'utf8');

// ---- images actually referenced ----
const used = new Set((Object.values(pages).map((p) => p.body).join('\n')).match(/\/assets\/[A-Za-z0-9_\-/.]+\.(?:svg|png|jpg|webp|mp4)/g) || []);
const assets = {};
for (const rel of used) {
  const f = path.join(dist, rel);
  if (EXTERNAL && rel.endsWith('.mp4')) continue;
  if (fs.existsSync(f)) assets[rel] = { type: MIME[path.extname(f)], b64: fs.readFileSync(f).toString('base64') };
}
const safe = (o) => JSON.stringify(o).replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');

const shell = `<!DOCTYPE html>
<html lang="en-BZ" class="js"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>BBBFF Board Preview</title>
<style>${css}</style>
</head><body>
<p id="boot" style="padding:2rem;font:600 18px system-ui;color:#0b1a3a">Loading the BBBFF board preview…</p>
<script>window.__manualInit = true; window.__noHashWrite = true;</script>
<script>${js.replace(/<\/(script)/gi, '<\\/$1')}</script>
<script>
{
  const PAGES = ${safe(pages)};
  const ASSETS = ${safe(assets)};
  const urls = {};
  for (const k of Object.keys(ASSETS)) {
    const bin = atob(ASSETS[k].b64), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    try { urls[k] = URL.createObjectURL(new Blob([arr], { type: ASSETS[k].type })); }
    catch (e) { urls[k] = 'data:' + ASSETS[k].type + ';base64,' + ASSETS[k].b64; }
  }
  const swap = (s) => s.replace(/\\/assets\\/[A-Za-z0-9_\\-\\/.]+/g, (m) => urls[m] || (/\\.mp4$/.test(m) ? m.slice(1) : m));
  let current = null;
  const parse = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    const i = h.indexOf('---');
    const name = (i > -1 ? h.slice(0, i) : h) || 'home';
    return { name: PAGES[name] ? name : 'not-found', anchor: i > -1 ? h.slice(i + 3) : '' };
  };
  const scrollToAnchor = (a) => {
    const t = a && document.getElementById(a);
    if (t && !t.classList.contains('thumb')) { t.scrollIntoView(); if (t.tabIndex > -1 || t.id === 'main') t.focus({ preventScroll: true }); }
    else window.scrollTo(0, 0);
  };
  const render = () => {
    const { name, anchor } = parse();
    if (name === current) {
      const t = anchor && document.getElementById(anchor);
      if (t && t.classList.contains('thumb')) { t.click(); return; } // a photo or video link on the album already open
      scrollToAnchor(anchor); return;
    }
    const p = PAGES[name];
    current = name;
    document.body.className = p.bodyClass;
    document.body.innerHTML = swap(p.body);
    document.title = p.title + ' · Preview';
    window.__anchor = anchor;
    window.__shareUrl = 'https://your-site.netlify.app' + p.route;
    window.BBBFF_init();
    scrollToAnchor(anchor);
  };
  window.addEventListener('hashchange', render);
  render();
}
</script>
</body></html>`;

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, shell);
console.log(`preview: ${Object.keys(pages).length} pages, ${Object.keys(assets).length} images → ${path.relative(root, out)} (${(fs.statSync(out).size / 1024 / 1024).toFixed(2)} MB)`);
