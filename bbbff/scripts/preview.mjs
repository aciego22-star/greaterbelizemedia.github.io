// Builds BBBFF_Board_Preview.html: one self-contained file rendered from the same built pages and assets
// as the Netlify deploy (dist/). Each page is shown in a same-origin iframe; navigation uses the address
// bar hash (#/results/), so Back and Forward work and any page can be opened directly.
//   node scripts/preview.mjs [distDir] [outFile]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.resolve(process.argv[2] || path.join(root, 'dist'));
const out = path.resolve(process.argv[3] || path.join(root, 'deliverables/BBBFF_Board_Preview.html'));
const MIME = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.pdf': 'application/pdf' };

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk(dist);
const assets = {};
for (const f of files) {
  const rel = '/' + path.relative(dist, f).split(path.sep).join('/');
  if (!rel.startsWith('/assets/') || rel.startsWith('/assets/og/') || /\.(css|js|txt)$/.test(rel)) continue;
  if (rel.includes('/brand/icon-512') || rel.includes('bbbff-mark-gold-512') || rel.endsWith('.avif') || rel.includes('-share.jpg')) continue;
  assets[rel] = { type: MIME[path.extname(f)] || 'application/octet-stream', b64: fs.readFileSync(f).toString('base64') };
}
const css = fs.readFileSync(path.join(dist, 'assets/site.css'), 'utf8');
const js = fs.readFileSync(path.join(dist, 'assets/site.js'), 'utf8');

const pages = {};
for (const f of files.filter((x) => x.endsWith('.html'))) {
  let rel = '/' + path.relative(dist, f).split(path.sep).join('/');
  rel = rel.endsWith('index.html') ? rel.slice(0, -'index.html'.length) : rel;
  let html = fs.readFileSync(f, 'utf8');
  html = html
    .replace(/<link rel="preload"[^>]*>\n?/g, '')
    .replace(/<link rel="(icon|apple-touch-icon)"[^>]*>\n?/g, '')
    .replace('<link rel="stylesheet" href="/assets/site.css">', '<style>/*__CSS__*/</style>')
    .replace('<script src="/assets/site.js" defer></script>', '');
  html = html.replace(/<source type="image\/avif"[^>]*>/g, ''); // review-size: WebP/JPEG only
  html = html.replace(/(\/assets\/photos\/[a-z0-9-]+-(?:d|m))\.jpg/g, '$1.webp'); // hero fallbacks: use the WebP crop
  html = html.replace('</body>', '<script>/*__BOOT__*/</script><script>/*__JS__*/</script></body>');
  pages[rel] = html;
}

// embed only the assets the pages and stylesheet actually reference
const used = new Set((Object.values(pages).join('\n') + css).match(/\/assets\/[A-Za-z0-9_\-\/.]+/g) || []);
for (const k of Object.keys(assets)) if (!used.has(k)) delete assets[k];

const shell = `<!DOCTYPE html>
<html lang="en-BZ"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>BBBFF Board Preview</title>
<style>html,body{margin:0;height:100%;background:#0b1a3a}iframe{display:block;border:0;width:100%;height:100%}
#loading{position:fixed;inset:0;display:grid;place-items:center;color:#fcb103;font:700 18px system-ui}</style>
</head><body><div id="loading">Loading preview…</div><iframe id="view" title="BBBFF website preview"></iframe>
<script>
var PAGES = ${JSON.stringify(pages).replace(/<\/(script)/gi, '<\\/$1')};
var ASSETS = ${JSON.stringify(assets)};
var CSS = ${JSON.stringify(css)};
var JS = ${JSON.stringify(js).replace(/<\/(script)/gi, '<\\/$1')};
(function () {
  var REDIRECTS = {'/news/': '/whats-new/', '/news/edwin-cruz-obando-wins-mr-belize-2026/': '/whats-new/edwin-cruz-obando-mr-belize-2026/', '/news/randy-hyde-back-to-back-mr-belize-titles/': '/whats-new/randy-hyde-open-your-eyes/'};
  var urls = {};
  Object.keys(ASSETS).forEach(function (k) {
    var bin = atob(ASSETS[k].b64), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    urls[k] = URL.createObjectURL(new Blob([arr], { type: ASSETS[k].type }));
  });
  var swap = function (s) { return s.replace(/\\/assets\\/[A-Za-z0-9_\\-\\/.]+/g, function (m) { return urls[m] || m; }); };
  var css = swap(CSS);
  var frame = document.getElementById('view');
  var scrolls = {};
  var current = null;
  function parse() {
    var h = decodeURIComponent(location.hash.replace(/^#/, '')) || '/';
    var parts = h.split('#');
    var route = parts[0] || '/';
    if (route.charAt(0) !== '/') route = '/' + route;
    if (!/\\.html$/.test(route) && route.slice(-1) !== '/') route += '/';
    return { route: route, anchor: parts[1] || '' };
  }
  function render() {
    var p = parse();
    if (current) scrolls[current] = frame.contentWindow ? frame.contentWindow.scrollY : 0;
    if (REDIRECTS[p.route]) { location.replace('#' + REDIRECTS[p.route]); return; }
    var html = PAGES[p.route] || PAGES['/404.html'];
    var boot = 'window.__anchor=' + JSON.stringify(p.anchor) + ';window.__shareUrl=' + JSON.stringify(location.href.split('#')[0] + '#' + p.route) + ';' +
      'document.addEventListener("click",function(e){var a=e.target.closest("a");if(!a||a.target==="_blank")return;var h=a.getAttribute("href")||"";' +
      'if(h.charAt(0)==="#"){e.preventDefault();var t=document.getElementById(h.slice(1));if(t){t.scrollIntoView();if(t.tabIndex<0||t.id==="main")t.focus({preventScroll:true});}return;}' +
      'if(h.charAt(0)==="/"&&h.indexOf("/assets/")!==0&&h.indexOf("blob:")!==0){e.preventDefault();parent.postMessage({nav:h},"*");}' +
      'if(h.indexOf("blob:")===0&&!a.closest("[data-gallery]")){e.preventDefault();window.open(h,"_blank");}});';
    html = swap(html).replace('/*__CSS__*/', css).replace('/*__BOOT__*/', boot).replace('/*__JS__*/', JS);
    frame.onload = function () {
      document.getElementById('loading').style.display = 'none';
      var w = frame.contentWindow, d = frame.contentDocument;
      document.title = d.title + ' — Preview';
      if (p.anchor) { var t = d.getElementById(p.anchor); if (t && !t.classList.contains('thumb')) t.scrollIntoView(); }
      else if (scrolls[p.route + '|back']) w.scrollTo(0, scrolls[p.route + '|back']);
    };
    current = p.route;
    frame.srcdoc = html;
  }
  window.addEventListener('message', function (e) {
    if (!e.data || !e.data.nav) return;
    if (current) scrolls[current + '|back'] = frame.contentWindow.scrollY;
    location.hash = e.data.nav;
  });
  window.addEventListener('hashchange', render);
  render();
})();
</script></body></html>`;

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, shell);
console.log(`preview: ${Object.keys(pages).length} pages, ${Object.keys(assets).length} assets → ${path.relative(root, out)} (${(fs.statSync(out).size / 1024 / 1024).toFixed(2)} MB)`);
