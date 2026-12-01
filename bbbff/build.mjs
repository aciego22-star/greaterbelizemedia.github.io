#!/usr/bin/env node
// BBBFF static site generator. Zero dependencies: Node 18+ only.
// Reads content/*.json, writes a complete static site to dist/ (or --out <dir>).
//
//   node build.mjs                       preview build (noindex) into dist/
//   node build.mjs --production          public build (indexable; requires SITE_URL or settings.baseUrl)
//   node build.mjs --drafts              include draft articles (never use for a release)
//   node build.mjs --extra-articles f    merge extra federation article records (used by the template test)
//   SITE_URL=https://example.org node build.mjs   absolute URLs for canonical, Open Graph and sitemap
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, def) => (args.includes(name) ? args[args.indexOf(name) + 1] : def);

const OUT = path.resolve(ROOT, opt('--out', 'dist'));
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', f), 'utf8'));

const settings = read('settings.json');
const sources = Object.fromEntries(read('sources.json').map((s) => [s.id, s]));
const events = read('events.json');
const federation = read('federation.json');
const articles = read('articles.json');
const videos = read('videos.json').filter((v) => v.status !== 'draft');
const media = read('media.json');
const pages = read('pages.json');
const archives = read('archives.json');

if (flag('--production')) settings.preview = false;
// Internal review notes (photo chips, editorial checks, spelling flags) stay out of every build unless switched on.
const NOTES = settings.showEditorialNotes === true;
const BASE = (process.env.SITE_URL || settings.baseUrl || '').replace(/\/$/, '');
if (!settings.preview && !BASE) {
  console.error('Production builds need SITE_URL (or settings.baseUrl) for canonical and share URLs.');
  process.exit(1);
}

let fedArticles = articles.federation.slice();
const extra = opt('--extra-articles');
if (extra) fedArticles = fedArticles.concat(JSON.parse(fs.readFileSync(path.resolve(extra), 'utf8')));
fedArticles = fedArticles.filter((a) => flag('--drafts') || a.status !== 'draft');

// What's New: published entries only, newest first (records with the same date keep their file order).
let updates = read('whats-new.json');
const extraU = opt('--extra-updates');
if (extraU) updates = updates.concat(JSON.parse(fs.readFileSync(path.resolve(extraU), 'utf8')));
updates = updates
  .filter((u) => u.status === 'published' || (flag('--drafts') && u.status === 'draft'))
  .map((u, i) => ({ ...u, _i: i }))
  .sort((a, b) => b.publishedOn.localeCompare(a.publishedOn) || a._i - b._i);
const updateBySlug = Object.fromEntries(updates.map((u) => [u.slug, u]));

const heroes = Object.fromEntries(media.heroes.map((h) => [h.id, h]));
const albums = media.albums.filter((a) => a.photos.some((p) => p.status === 'approved' || p.status === 'supplied'));
// Albums sort by event date, or by the date they were added when the event date is not yet known.
const albumDate = (a) => a.eventDate || a.addedOn || '';
const sortedAlbums = albums.slice().sort((x, y) => albumDate(y).localeCompare(albumDate(x)));
const latestCompetitionAlbum = sortedAlbums.find((a) => a.kind === 'competition') || sortedAlbums[0];
const countMedia = (a) => {
  const v = a.photos.filter((p) => p.type === 'video').length, ph = a.photos.length - v;
  return [ph ? `${ph} ${ph === 1 ? 'photo' : 'photos'}` : '', v ? `${v} ${v === 1 ? 'video' : 'videos'}` : ''].filter(Boolean).join(' · ');
};
const eventById = Object.fromEntries(events.map((e) => [e.id, e]));
const sortedEvents = events.slice().sort((a, b) => b.date.localeCompare(a.date));
const mrBelize = sortedEvents.filter((e) => e.series === 'Mr. Belize');
const today = new Date().toISOString().slice(0, 10);
const upcoming = sortedEvents.filter((e) => e.status === 'announced' || e.status === 'changed' || e.status === 'cancelled').filter((e) => e.date >= today).reverse();
const latest = mrBelize.find((e) => e.status === 'completed');

// ---------- helpers ----------
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function fmtDate(iso, opts = {}) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  if (!m) return String(y);
  if (!d || opts.monthOnly) return `${MONTHS[m - 1]} ${y}`;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
const eventDate = (e) => e.dateDisplay || fmtDate(e.date);
const abs = (p) => (BASE ? BASE + p : p);
const ext = (url, text, cls = '') => `<a class="${cls}" href="${esc(url)}" rel="noopener" target="_blank">${text}<span class="ext" aria-hidden="true">↗</span><span class="visually-hidden"> (opens in a new tab)</span></a>`;
const mailto = (subject, body = '') => `mailto:${settings.email}?subject=${encodeURIComponent(subject)}${body ? '&body=' + encodeURIComponent(body) : ''}`;
const ATHLETE_BODY = 'Hello BBBFF,\n\nI’m interested in competing at a future BBBFF event. Could you send me the current divisions, eligibility requirements and entry process?\n\nName:\nTown or district:\nDivision I’m considering:\nPhone (optional):\n\nThank you.';
const statusLabel = { completed: 'Completed', announced: 'Announced', changed: 'Changed', cancelled: 'Cancelled' };
const resultsLabel = { reported: 'Press-reported results', confirmed: 'Board-confirmed results', selected: 'Selected results' };

function sourceLine(id, prefix = '') {
  const s = sources[id];
  if (!s) return '';
  const meta = `${esc(s.publisher)}${s.date ? ' · ' + esc(s.date.length > 4 ? fmtDate(s.date) : s.date) : ''}`;
  if (!s.url) return '';
  return `<li>${prefix}${ext(s.url, esc(s.title))} <span class="muted">${meta}</span></li>`;
}
const sourcesBlock = (ids, heading = 'Sources') =>
  ids && ids.some((i) => sources[i] && sources[i].url) ? `<section class="sources" aria-labelledby="src-h"><h2 id="src-h" class="h-small">${heading}</h2><ul>${ids.map((i) => sourceLine(i)).join('')}</ul></section>` : '';
const flagsBlock = (items) =>
  NOTES && items && items.length
    ? `<aside class="editor-note" aria-label="Editorial checks"><p class="editor-note-title">Editorial checks · preview only</p><ul>${items.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></aside>`
    : '';

const isPhoto = (h) => !!h && (h.status === 'approved' || h.status === 'supplied');
function picture(hero, { eager = false, home = false, cls = '', sizes = '100vw' } = {}) {
  if (!hero) return '';
  const dW = 1920, dH = home ? 1080 : 960, mW = 1080, mH = home ? 1920 : 1350;
  let desktop, mobile, sources = '';
  if (isPhoto(hero)) {
    desktop = hero.desktop; mobile = hero.mobile;
    for (const fmt of ['avif', 'webp']) {
      if (hero[fmt]) {
        sources += `<source type="image/${fmt}" media="(max-width: 700px)" srcset="${esc(hero[fmt].mobile)}">`;
        sources += `<source type="image/${fmt}" srcset="${esc(hero[fmt].desktop)}">`;
      }
    }
  } else {
    desktop = `/assets/art/${hero.id}-d.svg`; mobile = `/assets/art/${hero.id}-m.svg`;
  }
  const style = `--focal:${hero.focal || '50% 50%'};--focal-m:${hero.focalMobile || hero.focal || '50% 50%'}`;
  return `<picture class="${cls}">${sources}<source media="(max-width: 700px)" srcset="${esc(mobile)}" width="${mW}" height="${mH}"><img src="${esc(desktop)}" width="${dW}" height="${dH}" alt="${esc(hero.alt)}" style="${style}" sizes="${sizes}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
}
const provChip = (hero) => {
  if (!hero) return '';
  if (!isPhoto(hero)) return !NOTES ? '' : `<span class="prov-chip" title="${esc('Photo to request: ' + hero.request)}">Preview artwork · photo pending</span>`;
  if (hero.credit) return `<span class="photo-credit">Photo: ${esc(hero.credit)}</span>`;
  return NOTES ? `<span class="prov-chip chip-photo" title="${esc(hero.caption || '')}">Photo · credit to confirm</span>` : '';
};
// Inline markup allowed in story text: {link:/path/|label} and {email}.
const rich = (t) => esc(t)
  .replace(/\{link:([^|}]+)\|([^}]+)\}/g, (m, href, label) => `<a href="${href}">${label}</a>`)
  .replace(/\{email\}/g, `<a href="mailto:${settings.email}">${settings.email}</a>`);

function shareBar(route, title) {
  const url = abs(route);
  const fb = BASE ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` : 'https://www.facebook.com/sharer/sharer.php';
  const wa = BASE ? `https://wa.me/?text=${encodeURIComponent(title + ' ' + url)}` : 'https://wa.me/';
  return `<div class="share" data-share data-title="${esc(title)}" data-url="${esc(BASE ? url : '')}">
<span class="share-label">Share</span>
<button type="button" class="share-btn" data-share-native hidden>Share…</button>
<a class="share-btn" data-share-fb href="${esc(fb)}" rel="noopener" target="_blank">${FB_ICON()}Facebook</a>
<a class="share-btn" data-share-wa href="${esc(wa)}" rel="noopener" target="_blank">WhatsApp</a>
<button type="button" class="share-btn" data-share-copy>Copy link</button>
<span class="share-status" role="status" aria-live="polite"></span></div>`;
}

const crumbs = (items) =>
  `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items.map(([label, href], i) => (i === items.length - 1 ? `<li><span aria-current="page">${esc(label)}</span></li>` : `<li><a href="${href}">${esc(label)}</a></li>`)).join('')}</ol></nav>`;

function pageHero({ hero, title, kicker = '', intro = '', crumbsHtml = '', meta = '' }) {
  return `<section class="page-hero">
${picture(hero, { eager: true })}
<div class="page-hero-shade" aria-hidden="true"></div>
<div class="wrap page-hero-text">${crumbsHtml}${kicker ? `<p class="kicker">${kicker}</p>` : ''}<h1>${esc(title)}</h1>${intro ? `<p class="lede">${intro}</p>` : ''}${meta}</div>
${provChip(hero)}
</section>`;
}

const related = (eventId) => ({
  updates: updates.filter((u) => u.event === eventId),
  albums: albums.filter((a) => a.event === eventId),
  videos: videos.filter((v) => v.event === eventId)
});

// ---------- cards ----------
const thumb = (heroOrId, alt = '') => {
  const h = typeof heroOrId === 'string' ? heroes[heroOrId] : heroOrId;
  return h ? `<img src="${isPhoto(h) ? esc(h.thumb || h.desktop) : `/assets/art/${h.id}-d.svg`}" alt="${esc(alt)}" loading="lazy" decoding="async" width="640" height="360">` : '';
};
const updateDates = (u) => {
  let extra = '';
  if (u.subjectYear) extra = ` · <span>Subject year ${esc(u.subjectYear)}</span>`;
  else if (u.dateLabel === 'Event date' && u.dateValue) extra = ` · <span>Event <time datetime="${u.dateValue}">${fmtDate(u.dateValue)}</time></span>`;
  return `<time datetime="${u.publishedOn}">${fmtDate(u.publishedOn)}</time>${extra}`;
};
const updateCard = (u) => `<article class="card">
<a class="card-media" href="/whats-new/${u.slug}/" tabindex="-1" aria-hidden="true">${thumb(u.hero)}</a>
<div class="card-body"><p class="label">${esc(u.category)}</p><h3><a href="/whats-new/${u.slug}/">${esc(u.title)}</a></h3><p>${esc(u.excerpt)}</p><p class="meta">${updateDates(u)}</p></div></article>`;
const videoCard = (v) => `<article class="card">
<a class="card-media video-thumb" href="/videos/${v.slug}/" tabindex="-1" aria-hidden="true">${thumb(v.poster)}<span class="play-badge"><svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span></a>
<div class="card-body"><p class="label">${esc(v.label)}</p><h3><a href="/videos/${v.slug}/">${esc(v.title)}</a></h3><p class="meta">${esc(v.publisher)} · <time datetime="${v.date}">${fmtDate(v.date)}</time></p></div></article>`;
const albumCard = (a) => `<article class="card">
<a class="card-media" href="/gallery/${a.slug}/" tabindex="-1" aria-hidden="true">${thumb(a.hero)}</a>
<div class="card-body"><p class="label">${[a.year, countMedia(a)].filter(Boolean).map(esc).join(' · ')}</p><h3><a href="/gallery/${a.slug}/">${esc(a.title)}</a></h3><p>${esc(a.summary)}</p></div></article>`;
const eventCard = (e) => `<article class="card event-card">
<a class="card-media" href="/competitions/${e.slug}/" tabindex="-1" aria-hidden="true">${thumb(e.hero)}</a>
<div class="card-body"><p class="label"><span class="status status-${e.status}">${statusLabel[e.status]}</span> <time datetime="${e.date}">${eventDate(e)}</time></p>
<h3><a href="/competitions/${e.slug}/">${esc(e.name)}</a></h3>
<p class="meta">${esc(e.venue)}, ${esc(e.city)}</p>
${e.champion ? `<p><strong>${esc(e.championTitle)}:</strong> ${esc(e.champion)}</p>` : ''}
<p><a class="text-link" href="/competitions/${e.slug}/#results">Results</a></p></div></article>`;
const relatedBlock = (eventId, { exclude = '' } = {}) => {
  const r = related(eventId);
  const cards = [...r.updates.filter((u) => '/whats-new/' + u.slug + '/' !== exclude).map(updateCard), ...r.albums.map(albumCard), ...r.videos.filter((v) => '/videos/' + v.slug + '/' !== exclude).map(videoCard)];
  return cards.length ? `<section class="section" aria-labelledby="rel-h"><div class="wrap"><h2 id="rel-h">Stories, photos and video</h2><div class="grid cards-3">${cards.join('')}</div></div></section>` : '';
};

function resultsTables(e) {
  const hasPoints = (d) => d.results.some((r) => r.points);
  return e.divisions
    .map((d) => `<div class="division"><table class="results-table"><caption>${esc(d.name)}</caption>
<thead><tr><th scope="col">Place</th><th scope="col">Athlete</th>${hasPoints(d) ? '<th scope="col" class="num">Points</th>' : ''}</tr></thead>
<tbody>${d.results.map((r) => `<tr${r.place === '1' ? ' class="first"' : ''}><td>${esc(r.place)}</td><td>${esc(r.athlete)}${r.note ? `<span class="note">${esc(r.note)}</span>` : ''}${NOTES && r.flag ? `<span class="flag">Check: ${esc(r.flag)}</span>` : ''}</td>${hasPoints(d) ? `<td class="num">${esc(r.points || '–')}</td>` : ''}</tr>`).join('')}</tbody></table></div>`)
    .join('');
}

// ---------- layout ----------
const NAV = [
  { label: 'Federation', href: '/federation/' },
  { label: 'Competitions', id: 'comp', children: [{ label: 'Events', href: '/competitions/' }, { label: 'Results', href: '/results/' }] },
  { label: 'Athlete Guide', href: '/athlete-guide/' },
  { label: 'What’s New', href: '/whats-new/' },
  { label: 'Articles', href: '/articles/' },
  { label: 'Media', id: 'media', children: [{ label: 'Photos & Video', href: '/gallery/' }, { label: 'Archives', href: '/archives/' }] },
  { label: 'Contact', href: '/contact/', cta: true }
];
const inSection = (route, href) => href !== '/' && route.startsWith(href);
function header(route) {
  const item = (n) => {
    if (!n.children) {
      const cur = route === n.href ? ' aria-current="page"' : inSection(route, n.href) ? ' data-section="true"' : '';
      return `<li><a class="nav-link${n.cta ? ' nav-cta' : ''}" href="${n.href}"${cur}>${n.label}</a></li>`;
    }
    const active = n.children.some((c) => inSection(route, c.href));
    return `<li class="has-sub"><button type="button" class="nav-link sub-toggle" aria-expanded="false" aria-controls="sub-${n.id}"${active ? ' data-section="true"' : ''}>${n.label}<svg class="chev" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>
<ul class="sub" id="sub-${n.id}">${n.children.map((c) => `<li><a href="${c.href}"${route === c.href ? ' aria-current="page"' : inSection(route, c.href) ? ' data-section="true"' : ''}>${c.label}</a></li>`).join('')}</ul></li>`;
  };
  return `<a class="skip-link" href="#main">Skip to main content</a>
${settings.preview ? '<div class="preview-bar" role="note">Board review preview · not yet public</div>' : ''}
<header class="site-header"><div class="wrap header-bar">
<a class="brand" href="/" aria-label="${esc(settings.siteName)} home"><picture><source srcset="${settings.logo.badgeWebp}" type="image/webp"><img src="${settings.logo.badge}" width="48" height="48" alt=""></picture><span class="brand-text"><span class="brand-abbr">${settings.shortName}</span><span class="brand-name">Belize Body Building &amp; Fitness Federation</span></span></a>
<button type="button" class="menu-toggle" aria-expanded="false" aria-controls="site-nav"><span class="menu-icon" aria-hidden="true"></span><span class="menu-text">Menu</span></button>
<nav id="site-nav" class="site-nav" aria-label="Main"><ul class="nav-list">${NAV.map(item).join('')}</ul></nav>
</div></header>`;
}
const ALL_PAGES = [['Home', '/'], ['Federation', '/federation/'], ['Competitions', '/competitions/'], ['Results', '/results/'], ['Athlete Guide', '/athlete-guide/'], ['Articles', '/articles/'], ['What’s New', '/whats-new/'], ['Photos & Video', '/gallery/'], ['Archives', '/archives/'], ['Contact', '/contact/']];
// Brand marks drawn from the official Facebook and Messenger logos (blue “f” disc; Messenger gradient bubble with lightning bolt).
let brandId = 0;
function FB_ICON() { return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10.6" fill="#fff"/><path fill="#0866FF" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/></svg>`; }
const MSG_ICON = () => { const id = `msg-g${++brandId}`; return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><defs><radialGradient id="${id}" cx="0.19" cy="0.99" r="1.09"><stop offset="0" stop-color="#0099FF"/><stop offset="0.61" stop-color="#A033FF"/><stop offset="0.93" stop-color="#FF5280"/><stop offset="1" stop-color="#FF7061"/></radialGradient></defs><ellipse cx="12" cy="11.6" rx="8.2" ry="7.6" fill="#fff"/><path fill="url(#${id})" d="M.001 11.639C.001 4.949 5.241 0 12.001 0S24 4.95 24 11.639c0 6.689-5.24 11.638-12 11.638-1.21 0-2.38-.16-3.47-.46a.96.96 0 0 0-.64.05l-2.39 1.05a.96.96 0 0 1-1.35-.85l-.07-2.14a.97.97 0 0 0-.32-.68A11.39 11.389 0 0 1 .002 11.64zm8.32-2.19l-3.52 5.6c-.35.53.32 1.139.82.75l3.79-2.87c.26-.2.6-.2.87 0l2.8 2.1c.84.63 2.04.4 2.6-.48l3.52-5.6c.35-.53-.32-1.13-.82-.75l-3.79 2.87c-.25.2-.6.2-.86 0l-2.8-2.1a1.8 1.8 0 0 0-2.61.48z"/></svg>`; };
const ICONS = { facebook: FB_ICON, messenger: MSG_ICON };
function socialLinks(cls = 'social') {
  const s = settings.social;
  const items = ['facebook', 'messenger', 'instagram', 'youtube'].filter((k) => s[k] && s[k].url);
  const label = { facebook: 'Facebook', messenger: 'Messenger' };
  return items.length ? `<ul class="${cls}">${items.map((k) => `<li>${ext(s[k].url, (ICONS[k] ? ICONS[k]() : '') + `<span>${esc(label[k] || s[k].label)}</span>`, 'social-link social-' + k)}</li>`).join('')}</ul>` : '';
}
function footer() {
  return `<footer class="site-footer"><div class="wrap footer-grid">
<div class="footer-brand"><img src="${settings.logo.mark}" width="44" height="46" alt="" loading="lazy"><p class="footer-name">${esc(settings.siteName)}</p><p>${esc(federation.purpose)}</p></div>
<nav aria-label="Footer"><h2 class="h-small">Explore</h2><ul class="footer-links">${ALL_PAGES.map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></nav>
<div><h2 class="h-small">Contact</h2><p><a class="email-link" href="mailto:${settings.email}">${settings.email}</a></p><p>${esc(settings.location)}</p>${socialLinks('social footer-social')}</div>
</div><div class="wrap footer-base"><p>© ${new Date().getFullYear()} ${esc(settings.siteName)} (${settings.shortName}). Press reports are summarised with links to their original publishers.</p>${settings.credit ? `<p class="site-credit">${esc(settings.credit.text)} <a href="${esc(settings.credit.url)}" rel="noopener" target="_blank">${esc(settings.credit.name)}<span class="visually-hidden"> (opens in a new tab)</span></a></p>` : ''}</div></footer>`;
}

const routes = [];
function page({ route, title, description, body, hero, ogKicker = '', type = 'website', bodyClass = '', seoTitle = '', jsonLd = null }) {
  const fullTitle = seoTitle || (route === '/' ? `${settings.siteName} (${settings.shortName})` : `${title} · ${settings.shortName}`);
  const ogSlug = route === '/' ? 'home' : route.replace(/^\/|\/$/g, '').replace(/\//g, '--').replace(/\.html$/, '');
  const ogPath = fs.existsSync(path.join(ROOT, 'assets/og', ogSlug + '.jpg')) ? `/assets/og/${ogSlug}.jpg` : '/assets/og/home.jpg';
  routes.push({ route, title, ogSlug, kicker: ogKicker, hero: hero ? hero.id : 'home-1' });
  const html = `<!DOCTYPE html>
<html lang="en-BZ">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
${settings.preview ? '<meta name="robots" content="noindex, nofollow">' : ''}
${BASE ? `<link rel="canonical" href="${esc(abs(route))}">` : ''}
<meta property="og:site_name" content="${esc(settings.siteName)}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(abs(ogPath))}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
${BASE ? `<meta property="og:url" content="${esc(abs(route))}">` : ''}
<meta property="og:locale" content="en_BZ">
<meta name="twitter:card" content="summary_large_image">
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
<meta name="theme-color" content="#0b1a3a">
<link rel="icon" href="/assets/brand/favicon-32.png" sizes="32x32">
<link rel="icon" href="/assets/brand/favicon-64.png" sizes="64x64">
<link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/barlow-condensed-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/source-sans-3-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
<script>document.documentElement.classList.add('js')</script>
<script src="/assets/site.js" defer></script>
</head>
<body class="${bodyClass}">
${header(route)}
<main id="main" tabindex="-1">
${body}
</main>
${footer()}
<button type="button" class="to-top" data-to-top aria-label="Back to top" hidden><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 15l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
</body>
</html>
`;
  const file = route.endsWith('.html') ? path.join(OUT, route) : path.join(OUT, route, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

// ---------- pages ----------
function home() {
  // Slide 04 is resolved from the newest competition album, so adding a newer album updates it automatically.
  const slides = pages.home.slides.map((s) => {
    if (s.source !== 'latest-competition-album') return s;
    const a = latestCompetitionAlbum;
    return { hero: a.slideHero || a.hero, kicker: a.slideKicker || a.title, title: a.slideTitle || a.title, text: a.slideText || a.summary, cta: a.slideCta || 'See the photos and video', href: `/gallery/${a.slug}/` };
  });
  const slideHtml = slides
    .map((s, i) => {
      const h = heroes[s.hero];
      return `<div class="slide${i === 0 ? ' is-active' : ''}${s.layout ? ' ' + s.layout : ''}" id="slide-${i + 1}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}: ${esc(s.title)}"${i === 0 ? '' : ' aria-hidden="true"'}>
${picture(h, { eager: i === 0, home: true })}
<div class="slide-shade" aria-hidden="true"></div>
<a class="slide-link" href="${s.href}" tabindex="-1" aria-hidden="true"></a>
<div class="wrap slide-text">${s.kicker ? `<p class="kicker"><span class="slide-num">0${i + 1}</span> ${esc(s.kicker)}</p>` : ''}<h2 class="slide-title">${esc(s.title)}</h2><p class="slide-lede">${esc(s.text)}</p><a class="btn btn-gold" href="${s.href}"${i === 0 ? '' : ' tabindex="-1"'}>${esc(s.cta)}</a></div>
${provChip(h)}</div>`;
    })
    .join('');
  const album = latestCompetitionAlbum;
  const video = videos.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
  const latestUpdates = updates.slice(0, 3);
  // If a hero frame already links to one of the three stories, show a compact headline list instead of picture cards.
  const heroLinksUpdate = slides.some((s) => latestUpdates.some((u) => s.href.startsWith(`/whats-new/${u.slug}/`)));
  const whatsNew = latestUpdates.length
    ? `<section class="section whats-new-home" aria-labelledby="wn-h"><div class="wrap">
<div class="section-head"><h2 id="wn-h">What’s New with BBBF</h2><p><a class="text-link" href="/whats-new/">See all federation updates</a></p></div>
${heroLinksUpdate
    ? `<ol class="update-list">${latestUpdates.map((u) => `<li><p class="label">${esc(u.category)}</p><h3><a href="/whats-new/${u.slug}/">${esc(u.title)}</a></h3><p class="meta">${updateDates(u)}</p><p>${esc(u.excerpt)}</p></li>`).join('')}</ol>`
    : `<div class="grid cards-3">${latestUpdates.map(updateCard).join('')}</div>`}
</div></section>`
    : '';
  const body = `<section class="home-hero" aria-labelledby="home-h1">
<h1 id="home-h1" class="home-h1"><span class="visually-hidden">${esc(settings.siteName)}: </span>${esc(pages.home.h1)}</h1>
<div class="carousel" data-carousel aria-roledescription="carousel" aria-label="Featured stories">
<div class="slides" aria-live="off">${slideHtml}</div>
<div class="carousel-controls wrap">
<button type="button" class="cc-btn" data-prev aria-label="Previous story"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2"/></svg></button>
<div class="cc-dots">${slides.map((s, i) => `<button type="button" class="cc-dot" data-go="${i}" aria-label="Show story ${i + 1}: ${esc(s.title)}"${i === 0 ? ' aria-current="true"' : ''}></button>`).join('')}</div>
<button type="button" class="cc-btn" data-next aria-label="Next story"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2"/></svg></button>
<button type="button" class="cc-btn cc-pause" data-pause aria-label="Pause rotation" hidden><svg class="i-pause" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg><svg class="i-play" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></button>
</div></div>
<div class="quick-strip"><div class="wrap quick-grid">
<a class="quick-link" href="/competitions/${latest.slug}/#results"><span class="quick-k">Latest results</span><span class="quick-v">${esc(latest.name)} · ${esc(latest.champion)}</span></a>
<a class="quick-link" href="/athlete-guide/"><span class="quick-k">How to compete</span><span class="quick-v">First-time competitor guide</span></a>
</div></div>
</section>

${whatsNew}

${upcoming.length ? `<section class="section alt" aria-labelledby="next-h"><div class="wrap"><h2 id="next-h">Next event</h2><div class="grid cards-3">${upcoming.slice(0, 1).map(eventCard).join('')}</div></div></section>` : ''}

<section class="section band" aria-labelledby="guide-h"><div class="wrap guide-band">
<div><p class="kicker">Athlete Guide</p><h2 id="guide-h">Thinking about your first show?</h2><p>Find an event, check which divisions it offers and ask the federation to confirm eligibility and entry. It starts with one email.</p></div>
<p class="actions"><a class="btn btn-gold" href="/athlete-guide/">Read the Athlete Guide</a><a class="btn btn-light" href="${esc(mailto('Athlete enquiry', ATHLETE_BODY))}">Email the federation</a></p>
</div></section>

<section class="section alt" aria-labelledby="media-h"><div class="wrap"><div class="section-head"><h2 id="media-h">Photos and video</h2><p><a class="text-link" href="/gallery/">All photos and video</a></p></div>
<div class="grid cards-2">${album ? albumCard(album) : ''}${video ? videoCard(video) : ''}</div></div></section>

${(() => {
  const f = archives.feature;
  return `<section class="section home-archives" aria-labelledby="ha-h"><div class="wrap home-archives-grid">
<a class="home-archives-media" href="/archives/#${f.id}" tabindex="-1" aria-hidden="true"><img src="${esc(f.posterWebp || f.poster)}" alt="" loading="lazy" decoding="async" width="1280" height="720"><span class="play-badge"><svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span><span class="thumb-chip thumb-dur">${esc(f.duration)}</span></a>
<div><p class="kicker">From the Archives</p><h2 id="ha-h">${esc(f.title)}, Mr. Belize 1989</h2>
<p>${esc(f.caption[0].replace(/\s*\p{Extended_Pictographic}.*$/u, ''))}</p>
<p class="actions"><a class="btn btn-gold" href="/archives/#${f.id}">Watch Joe’s film</a><a class="btn btn-light" href="/archives/#greats-h">Explore the Archives</a></p>
<p class="home-archives-more">More Belizean greats: ${archives.greats.map((g) => `<a href="/archives/#${g.id}">${esc(g.name)}</a>`).join(', ')}.</p>
</div></div></section>`;
})()}

<section class="section" aria-labelledby="intro-h"><div class="wrap narrow intro-block">
<h2 id="intro-h">Belizean bodybuilding, in one place</h2>
<p>${esc(pages.home.intro)}</p>
<p><a class="btn btn-ghost" href="/federation/">About the federation</a></p></div></section>`;
  page({ route: '/', title: pages.home.title, description: pages.home.description, body, hero: heroes['home-1'], ogKicker: 'Official federation website', bodyClass: 'is-home' });
}

function federationPage() {
  const p = pages.federation;
  const people = federation.people
    .map((m) => `<li class="person"><span class="avatar" aria-hidden="true">${esc(m.name.split(' ').map((w) => w[0]).join('').slice(0, 2))}</span><div><p class="person-name">${esc(m.name)}</p><p class="person-role">${esc(m.role)}</p><p class="muted small">${esc(m.note)}</p>${NOTES && m.flag ? `<p class="flag">Check: ${esc(m.flag)}</p>` : ''}</div></li>`)
    .join('');
  const tl = federation.timeline
    .map((t) => {
      const s = sources[t.source];
      const src = s && s.url ? ext(s.url, esc(s.publisher), 'src-link') : '';
      return `<li class="tl-item"><p class="tl-year">${esc(t.year)}</p><div class="tl-body"><h3>${t.link ? `<a href="${t.link}">${esc(t.title)}</a>` : esc(t.title)}</h3><p>${esc(t.text)}</p>${src ? `<p class="tl-src">Source: ${src}</p>` : ''}${NOTES && t.flag ? `<p class="flag">Check: ${esc(t.flag)}</p>` : ''}</div></li>`;
    })
    .join('');
  const body = `${pageHero({ hero: heroes[p.hero], title: p.h1, kicker: p.kicker, intro: esc(p.intro) })}
<section class="section"><div class="wrap two-col">
<div><h2>Our purpose</h2><p class="big">${esc(federation.purpose)}</p><p class="muted small">${esc(federation.purposeSource)}</p></div>
<aside class="panel"><h2 class="h-small">Federation publications</h2><p>Federation announcements and archive material about bodybuilding in Belize.</p><p><a class="btn btn-navy" href="/articles/">Go to Articles</a></p></aside>
</div></section>
<section class="section alt" aria-labelledby="people-h"><div class="wrap"><h2 id="people-h">People</h2><p class="muted">${esc(federation.peopleNote)}</p><ul class="people">${people}</ul></div></section>
<section class="section" aria-labelledby="tl-h"><div class="wrap"><h2 id="tl-h">Milestones</h2><p class="muted">Dated items from published sources. The 45th Mr. Belize in 2026 does not by itself establish the federation’s founding date.</p><ol class="timeline">${tl}</ol></div></section>`;
  page({ route: '/federation/', title: p.title, description: p.description, body, hero: heroes[p.hero] });
}

function competitionsPage() {
  const p = pages.competitions;
  const past = sortedEvents.filter((e) => e.status === 'completed');
  const body = `${pageHero({ hero: heroes[p.hero], title: p.h1, kicker: p.kicker, intro: esc(p.intro) })}
<section class="section" aria-labelledby="up-h"><div class="wrap"><h2 id="up-h">Upcoming events</h2>
${upcoming.length ? `<div class="grid cards-3">${upcoming.map(eventCard).join('')}</div>` : `<div class="empty-state"><p><strong>No upcoming event has been announced yet.</strong> Dates for the next championship will appear here first, in ${esc(settings.timezoneLabel)}.</p><p>The latest edition is <a href="/competitions/${latest.slug}/">${esc(latest.name)}</a>. Athletes can <a href="${esc(mailto('Athlete enquiry', ATHLETE_BODY))}">email the federation</a> about future shows or read the <a href="/athlete-guide/">Athlete Guide</a>.</p></div>`}
</div></section>
<section class="section alt" aria-labelledby="past-h"><div class="wrap"><h2 id="past-h">Past editions</h2><div class="grid cards-3">${past.map(eventCard).join('')}</div>
<p class="muted small">Earlier championships are listed on the <a href="/results/#earlier">Results</a> page while their records are gathered.</p></div></section>`;
  page({ route: '/competitions/', title: p.title, description: p.description, body, hero: heroes[p.hero] });
}

function eventPage(e) {
  const route = `/competitions/${e.slug}/`;
  const facts = [
    ['Date', `<time datetime="${e.date}">${eventDate(e)}</time>${e.time ? ` · ${esc(e.time)} ${esc(settings.timezoneLabel)}` : ''}`],
    ['Venue', esc(e.venue)],
    ['City', esc(e.city)],
    ['Status', `<span class="status status-${e.status}">${statusLabel[e.status]}</span>`],
    e.edition ? ['Edition', esc(e.edition)] : null,
    e.champion ? [esc(e.championTitle), `<strong>${esc(e.champion)}</strong>`] : null
  ].filter(Boolean);
  const upcomingInfo = e.status !== 'completed'
    ? `<section class="section" aria-labelledby="info-h"><div class="wrap"><h2 id="info-h">Spectators and competitors</h2><dl class="facts">${[
        ['Spectator admission', e.spectatorInfo || 'To be announced'],
        ['Divisions', (e.divisionList || []).join(', ') || 'To be announced'],
        ['Athlete check-in', e.checkIn || 'To be announced'],
        ['How to enter', e.entryRoute || `Email <a href="${esc(mailto('Entry: ' + e.name, ATHLETE_BODY))}">${settings.email}</a>`],
        ['Entry deadline', e.deadline || 'To be announced']
      ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div></section>`
    : '';
  const body = `${pageHero({ hero: heroes[e.hero], title: e.name, kicker: `<a href="/competitions/">Competitions</a> · ${esc(eventDate(e))}`, intro: esc(e.summary), crumbsHtml: crumbs([['Home', '/'], ['Competitions', '/competitions/'], [e.name, route]]) })}
<section class="section tight"><div class="wrap"><dl class="facts facts-row">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
${e.spectatorInfo && e.status === 'completed' ? `<p class="muted small">${esc(e.spectatorInfo)}</p>` : ''}
${shareBar(route, e.name)}</div></section>
${e.notice && updateBySlug[e.notice] ? `<section class="section tight"><div class="wrap"><p class="notice-banner"><strong>${esc(statusLabel[e.status])}:</strong> <a href="/whats-new/${e.notice}/">${esc(updateBySlug[e.notice].title)}</a> <span class="muted">(${fmtDate(updateBySlug[e.notice].revisedOn || updateBySlug[e.notice].publishedOn)})</span></p></div></section>` : ''}
${upcomingInfo}
${e.divisions && e.divisions.length ? `<section class="section results-section" id="results" aria-labelledby="results-h" tabindex="-1"><div class="wrap">
<div class="section-head"><h2 id="results-h">Results</h2><p class="badge badge-${e.resultsStatus}">${resultsLabel[e.resultsStatus]}</p></div>
${e.champion ? `<div class="champion big-champ"><span class="champion-k">${esc(e.championTitle)}</span><span class="champion-v">${esc(e.champion)}</span></div>` : ''}
<p class="muted">${esc(e.resultsNote)}${e.sources.length ? ` Source: ${ext(sources[e.sources[0]].url, esc(sources[e.sources[0]].publisher))}.` : ''}</p>
${e.scoreSheet ? `<p><a class="btn btn-ghost" href="${esc(e.scoreSheet.file)}">Official score sheet (${esc(e.scoreSheet.type)}, ${esc(e.scoreSheet.size)})</a></p>` : ''}
<div class="results-grid">${resultsTables(e)}</div></div></section>` : ''}
<section class="section alt"><div class="wrap narrow prose"><h2>About this edition</h2>${e.body.map((t) => `<p>${esc(t)}</p>`).join('')}
${sourcesBlock(e.sources)}${flagsBlock(e.flags)}
<p class="edition-nav">${(() => {
    const list = sortedEvents.filter((x) => x.series === e.series);
    const i = list.indexOf(e);
    const newer = list[i - 1], older = list[i + 1];
    return `${older ? `<a class="text-link" href="/competitions/${older.slug}/">← ${esc(older.name)}</a>` : ''}${newer ? `<a class="text-link" href="/competitions/${newer.slug}/">${esc(newer.name)} →</a>` : ''}<a class="text-link" href="/results/">All results</a>`;
  })()}</p></div></section>
${relatedBlock(e.id)}`;
  page({ route, title: e.name, description: `${e.name}: ${e.summary}`, body, hero: heroes[e.hero], ogKicker: `${eventDate(e)} · ${e.venue}`, type: 'article' });
}

function resultsPage() {
  const p = pages.results;
  const done = sortedEvents.filter((e) => e.status === 'completed' && e.divisions && e.divisions.length);
  const body = `${pageHero({ hero: heroes[p.hero], title: p.h1, kicker: p.kicker, intro: esc(p.intro) })}
<section class="section"><div class="wrap">
<nav class="year-chips" aria-label="Jump to a year"><ul>${done.map((e) => `<li><a href="#y-${e.slug}">${e.date.slice(0, 4)}${e.series !== 'Mr. Belize' ? ' · Intl' : ''}</a></li>`).join('')}<li><a href="#earlier">Earlier</a></li></ul></nav>
<div class="table-wrap"><table class="archive-table"><caption class="visually-hidden">Championship archive</caption>
<thead><tr><th scope="col">Date</th><th scope="col">Edition</th><th scope="col">Champion</th><th scope="col">Venue</th><th scope="col">Results</th></tr></thead>
<tbody>${done.map((e) => `<tr><td><time datetime="${e.date}">${eventDate(e)}</time></td><th scope="row"><a href="/competitions/${e.slug}/">${esc(e.name)}</a></th><td>${esc(e.champion)}</td><td>${esc(e.venue)}</td><td><a class="text-link" href="/competitions/${e.slug}/#results" aria-label="${esc(e.name)} results">View<span class="visually-hidden"> results</span></a></td></tr>`).join('')}</tbody></table></div>
</div></section>
${done.map((e, i) => `<section class="section ${i % 2 ? '' : 'alt'}" id="y-${e.slug}" aria-labelledby="h-${e.slug}"><div class="wrap">
<div class="section-head"><h2 id="h-${e.slug}"><a href="/competitions/${e.slug}/">${esc(e.name)}</a></h2><p class="badge badge-${e.resultsStatus}">${resultsLabel[e.resultsStatus]}</p></div>
<p class="meta-row"><time datetime="${e.date}">${eventDate(e)}</time><span>${esc(e.venue)}, ${esc(e.city)}</span></p>
<ul class="division-winners">${e.divisions.map((d) => `<li><span class="dw-name">${esc(d.name)}</span><span class="dw-athlete">${esc(d.results[0].athlete)}</span></li>`).join('')}</ul>
<p><a class="btn btn-navy" href="/competitions/${e.slug}/#results">Full placings</a></p></div></section>`).join('')}
<section class="section" id="earlier" aria-labelledby="earlier-h"><div class="wrap"><h2 id="earlier-h">Earlier editions on record</h2>
<div class="table-wrap"><table class="archive-table"><thead><tr><th scope="col">Date</th><th scope="col">Venue</th><th scope="col">Champion</th><th scope="col">Source</th></tr></thead>
<tbody>${federation.earlierEditions.map((x) => `<tr><td><time datetime="${x.date}">${fmtDate(x.date)}</time></td><td>${esc(x.venue)}</td><td>${esc(x.champion || '—')}<span class="note">${esc(x.note)}</span></td><td>${ext(sources[x.source].url, esc(sources[x.source].publisher))}</td></tr>`).join('')}</tbody></table></div>
<p class="muted small">${esc(federation.earlierEditionsNote)} Hold results sheets or programmes? <a href="${esc(mailto('Archive submission'))}">Send them to the federation</a>.</p></div></section>`;
  page({ route: '/results/', title: p.title, description: p.description, body, hero: heroes[p.hero] });
}

function athleteGuide() {
  const p = pages['athlete-guide'];
  const divisions = latest.divisions.filter((d) => !/^Overall/.test(d.name)).map((d) => d.name);
  const body = `${pageHero({ hero: heroes[p.hero], title: p.h1, kicker: p.kicker, intro: esc(p.intro) })}
<section class="section"><div class="wrap two-col">
<div><h2>Four steps to your first show</h2><ol class="steps">
<li><h3>Choose an event</h3><p>Check <a href="/competitions/">Competitions</a> for announced shows. If no date is listed yet, you can still ask about the next championship.</p></li>
<li><h3>Check the divisions for that edition</h3><p>Divisions are set for each event and can change from year to year. Each event page lists them once they are announced.</p></li>
<li><h3>Ask the federation to confirm eligibility and entry</h3><p>The federation confirms which division suits you, what you need to enter and the deadline. Email <a href="mailto:${settings.email}">${settings.email}</a>.</p></li>
<li><h3>Follow the event’s check-in instructions</h3><p>Check-in times, venue and any requirements are published on the event page and sent by the federation.</p></li>
</ol></div>
<aside class="panel panel-gold" aria-labelledby="ask-h"><h2 id="ask-h" class="h-small">Start with one email</h2><p>We’ve written the first message for you. Edit it before sending.</p>
<blockquote class="prefill">${esc(ATHLETE_BODY.split('\n\n')[1])}</blockquote>
<p><a class="btn btn-navy btn-block" href="${esc(mailto('Athlete enquiry: competing at a BBBFF event', ATHLETE_BODY))}">Email the federation</a></p>
${settings.social.messenger.url ? `<p class="small">Prefer Messenger? ${ext(settings.social.messenger.url, 'Message the federation')}</p>` : ''}</aside>
</div></section>
<section class="section alt" aria-labelledby="faq-h"><div class="wrap narrow"><h2 id="faq-h">Questions first-time competitors ask</h2>
<div class="faq">
<details><summary>Which event should I aim for?</summary><p>The national championship, Mr. Belize, is the federation’s main show. Recent editions were held at the Bliss in Belize City. See <a href="/competitions/">Competitions</a> for the next announced date.</p></details>
<details><summary>Which divisions are offered?</summary><p>That depends on the edition. At <a href="/competitions/${latest.slug}/#results">${esc(latest.name)}</a> the divisions were: ${divisions.map(esc).join('; ')}. Ask the federation for the current list.</p></details>
<details><summary>Who decides if I’m eligible?</summary><p>The federation confirms eligibility and entry for each event using its own requirements. Email <a href="mailto:${settings.email}">${settings.email}</a> before you commit to a show.</p></details>
<details><summary>Do I need to be a member?</summary><p>Ask about membership in your first email to the federation.</p></details>
<details><summary>How is judging done?</summary><p>Athletes are placed within each division, and recent results list the judges’ points. See the <a href="/results/">Results</a> page for examples, and ask the federation about the judging criteria for your division.</p></details>
</div>
</div></section>`;
  page({ route: '/athlete-guide/', title: p.title, description: p.description, body, hero: heroes[p.hero] });
}

function articlesPage() {
  const p = pages.articles;
  const fed = fedArticles.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const body = `${pageHero({ hero: heroes[p.hero], title: p.h1, kicker: p.kicker, intro: esc(p.intro) })}
<section class="section" aria-labelledby="fed-h"><div class="wrap"><h2 id="fed-h">Federation articles</h2>
${fed.length ? `<div class="grid cards-3">${fed.map((a) => `<article class="card"><a class="card-media" href="/articles/${a.slug}/" tabindex="-1" aria-hidden="true">${thumb(a.hero)}</a><div class="card-body"><p class="label">${esc(a.issuer || settings.shortName)}${a.date ? ' · ' + fmtDate(a.date) : ''}</p><h3><a href="/articles/${a.slug}/">${esc(a.title)}</a></h3><p>${esc(a.summary)}</p></div></article>`).join('')}</div>`
    : `<div class="empty-state"><p>Federation articles will appear here as they become available.</p><p><a class="btn btn-ghost" href="/contact/">Contact the federation</a></p></div>`}
</div></section>
<section class="section alt" aria-labelledby="arch-h"><div class="wrap"><h2 id="arch-h">From the archive</h2><p class="muted">Summaries of published material about Belizean bodybuilding, with links to the original publishers.</p>
<div class="grid cards-2">${articles.archive.map((a) => {
    const s = sources[a.source];
    return `<article class="card reading-card" id="${a.id}"><div class="card-body"><p class="label">${esc(a.label)}</p><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p><p class="attribution">${esc(s.publisher)} · <time datetime="${s.date}">${fmtDate(s.date)}</time></p><p>${ext(s.url, esc(a.linkText), 'btn btn-ghost')}</p></div></article>`;
  }).join('')}</div></div></section>`;
  page({ route: '/articles/', title: p.title, description: p.description, body, hero: heroes[p.hero] });

  for (const a of fed) {
    const route = `/articles/${a.slug}/`;
    const hero = heroes[a.hero] || heroes['page-articles'];
    const b = `${pageHero({ hero, title: a.title, kicker: `<a href="/articles/">Articles</a>`, intro: esc(a.summary), crumbsHtml: crumbs([['Home', '/'], ['Articles', '/articles/'], [a.title, route]]) })}
<section class="section"><div class="wrap narrow prose">
<p class="meta-row">${a.issuer ? `<span>${esc(a.issuer)}</span>` : ''}${a.author ? `<span>By ${esc(a.author)}</span>` : ''}${a.date ? `<time datetime="${a.date}">${fmtDate(a.date)}</time>` : ''}${a.version ? `<span>${esc(a.version)}</span>` : ''}</p>
${(a.body || []).map((t) => (t.startsWith('## ') ? `<h2>${esc(t.slice(3))}</h2>` : `<p>${esc(t)}</p>`)).join('')}
${a.download ? `<p><a class="btn btn-navy" href="${esc(a.download.file)}" download>Download ${esc(a.download.label || a.title)} (${esc(a.download.type)}, ${esc(a.download.size)}${a.download.version ? ', ' + esc(a.download.version) : ''})</a></p>` : ''}
${a.event && eventById[a.event] ? `<p>Related edition: <a href="/competitions/${a.event}/">${esc(eventById[a.event].name)}</a></p>` : ''}
${shareBar(route, a.title)}
<p><a class="text-link" href="/articles/">← Back to Articles</a></p></div></section>`;
    page({ route, title: a.title, description: a.summary, body: b, hero, type: 'article' });
  }
}

function whatsNewPages() {
  const p = pages['whats-new'];
  const body = `${pageHero({ hero: heroes[p.hero], title: p.h1, kicker: p.kicker, intro: esc(p.intro) })}
<section class="section"><div class="wrap">
${updates.length ? `<ul class="news-list" aria-label="Federation updates, newest first">${updates.map((u) => `<li>${updateCard(u)}</li>`).join('')}</ul>` : '<div class="empty-state"><p>Federation updates will appear here.</p></div>'}
<p class="muted small">Dates are publication dates. Historical features also show the year they look back on. For competition dates and placings, see <a href="/competitions/">Competitions</a> and <a href="/results/">Results</a>.</p>
</div></section>`;
  page({ route: '/whats-new/', title: p.title, seoTitle: p.seoTitle, description: p.description, body, hero: heroes[p.hero], ogKicker: 'Federation updates',
    jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: p.title, description: p.description, ...(BASE ? { url: abs('/whats-new/') } : {}) } });

  for (const u of updates) {
    const route = `/whats-new/${u.slug}/`;
    const ev = eventById[u.event];
    const rel = u.related || {};
    const relVideos = (rel.videos || []).map((id) => videos.find((v) => v.slug === id)).filter(Boolean);
    const relAlbums = (rel.albums || []).map((id) => albums.find((a) => a.slug === id)).filter(Boolean);
    const relArticles = (rel.articles || []).map((id) => fedArticles.find((a) => a.slug === id)).filter(Boolean);
    const relLinks = [
      ev ? `<li>Edition: <a href="/competitions/${ev.slug}/">${esc(ev.name)}</a> · <a href="/competitions/${ev.slug}/#results">results</a></li>` : '',
      ...relVideos.map((v) => `<li>Video: <a href="/videos/${v.slug}/">${esc(v.title)}</a></li>`),
      ...relAlbums.map((a) => `<li>Photos: <a href="/gallery/${a.slug}/">${esc(a.title)}</a></li>`),
      ...relArticles.map((a) => `<li>Publication: <a href="/articles/${a.slug}/">${esc(a.title)}</a></li>`)
    ].filter(Boolean);
    const src = (u.sources || []).map((id) => sources[id]).filter(Boolean);
    const firstUrl = src.find((x) => x.url);
    const hero = heroes[u.hero] || heroes[p.hero];
    const b = `${pageHero({ hero, title: u.title, kicker: `<a href="/whats-new/">What’s New</a> · ${esc(u.category)}`, intro: esc(u.excerpt), crumbsHtml: crumbs([['Home', '/'], ['What’s New', '/whats-new/'], [u.title, route]]) })}
<article class="section"><div class="wrap narrow prose">
<p class="meta-row"><span>Published <time datetime="${u.publishedOn}">${fmtDate(u.publishedOn)}</time></span>${u.revisedOn ? `<span>Updated <time datetime="${u.revisedOn}">${fmtDate(u.revisedOn)}</time></span>` : ''}${u.dateValue ? `<span>${esc(u.dateLabel)} · <time datetime="${u.dateValue}">${fmtDate(u.dateValue)}</time></span>` : ''}</p>
${(u.corrections || []).map((c) => `<p class="notice-banner"><strong>Correction ${fmtDate(c.date)}:</strong> ${esc(c.text)}</p>`).join('')}
${u.body.map((t) => `<p>${rich(t)}</p>`).join('')}
<p class="next-step"><a class="btn btn-navy" href="${u.nextStep.href}">${esc(u.nextStep.label)}</a></p>
<p class="attribution">Source: ${firstUrl ? ext(firstUrl.url, esc(u.sourceCredit)) : esc(u.sourceCredit)}${u.sourceNote ? ' ' + esc(u.sourceNote) : ''}</p>
${relLinks.length ? `<div class="panel related-edition"><p class="label">Related</p><ul class="plain">${relLinks.join('')}</ul></div>` : ''}
${sourcesBlock(u.sources)}
${shareBar(route, u.title)}
<p><a class="text-link" href="/whats-new/">← What’s New with BBBF</a></p></div></article>`;
    const img = isPhoto(hero) ? hero.share || hero.desktop : `/assets/og/whats-new--${u.slug}.jpg`;
    page({ route, title: u.title, description: u.excerpt, body: b, hero, ogKicker: u.category, type: 'article',
      jsonLd: { '@context': 'https://schema.org', '@type': u.category === 'Federation notice' ? 'NewsArticle' : 'Article', headline: u.title, description: u.excerpt,
        image: [abs(img)], datePublished: u.publishedOn, dateModified: u.revisedOn || u.publishedOn,
        author: { '@type': 'Organization', name: settings.siteName }, publisher: { '@type': 'Organization', name: settings.siteName, logo: { '@type': 'ImageObject', url: abs('/assets/brand/icon-512.png') } },
        ...(BASE ? { mainEntityOfPage: abs(route) } : {}) } });
  }
}

function archiveFilmCard() {
  const f = archives.feature;
  return `<article class="card">
<a class="card-media video-thumb" href="/archives/#${f.id}" tabindex="-1" aria-hidden="true"><img src="${esc(f.posterWebp || f.poster)}" alt="" loading="lazy" decoding="async" width="640" height="360"><span class="play-badge"><svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span></a>
<div class="card-body"><p class="label">Archives · ${esc(f.duration)}</p><h3><a href="/archives/#${f.id}">${esc(f.title)}</a></h3><p class="meta">Mr. Belize 1989. Watch the film in the Archives.</p></div></article>`;
}

function archivesPage() {
  const p = pages.archives;
  const f = archives.feature;
  const fb = f.attributionUrl ? ext(f.attributionUrl, esc(f.attribution)) : esc(f.attribution);
  const greats = archives.greats.map((g) => {
    const srcs = g.sources.map(([id, label]) => sources[id] && sources[id].url ? `<li>${ext(sources[id].url, esc(label))}</li>` : '').join('');
    const portrait = g.portrait && g.portrait.image
      ? `<img src="${esc(g.portrait.image)}" alt="${esc(g.portrait.alt || g.name)}" loading="lazy" decoding="async" width="240" height="300">${g.portrait.credit ? `<span class="portrait-credit">Photo: ${esc(g.portrait.credit)}</span>` : ''}`
      : `<span class="portrait-initials" aria-hidden="true">${esc(g.initials)}</span>`;
    return `<article class="great" id="${g.id}" aria-labelledby="${g.id}-h">
<div class="great-portrait">${portrait}</div>
<div class="great-body"><h3 id="${g.id}-h">${esc(g.name)}</h3><p>${esc(g.bio)}</p>${NOTES && g.flag ? `<p class="flag">Check: ${esc(g.flag)}</p>` : ''}
${srcs ? `<details class="great-sources"><summary>Sources</summary><ul>${srcs}</ul></details>` : ''}</div></article>`;
  }).join('');
  const body = `<section class="archive-hero" aria-labelledby="archives-h1"><div class="wrap">
${crumbs([['Home', '/'], ['Archives', '/archives/']])}
<h1 id="archives-h1">${esc(p.h1)}</h1>
<p class="lede">${esc(p.intro)}</p>
<article class="film" id="${f.id}" aria-labelledby="${f.id}-h">
<div class="film-player">
<video controls playsinline preload="none" poster="${esc(f.poster)}" width="${f.width}" height="${f.height}" aria-label="${esc(f.alt)}"><source src="${esc(f.video)}" type="video/mp4"><a href="${esc(f.video)}">Download the film (MP4)</a></video>
<p class="film-note">${esc(f.duration)} · ${esc(f.audioNote)}</p>
</div>
<div class="film-text">
<h2 id="${f.id}-h">${esc(f.title)}</h2>
<div class="film-caption">${f.caption.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
<p class="film-attribution">${fb}</p>
${shareBar('/archives/', f.title)}
</div>
</article>
</div></section>
<section class="section" aria-labelledby="greats-h"><div class="wrap">
<h2 id="greats-h">More Belizean greats</h2>
<div class="greats">${greats}</div>
</div></section>`;
  page({ route: '/archives/', title: p.title, seoTitle: p.seoTitle, description: p.description, body, hero: heroes['page-archives'] || heroes['home-5'], ogKicker: 'Archives',
    jsonLd: { '@context': 'https://schema.org', '@type': 'VideoObject', name: f.title, description: f.caption[0], thumbnailUrl: [abs(f.poster)], contentUrl: abs(f.video), duration: 'PT2M5S', ...(f.date ? { uploadDate: f.date } : {}) } });
}

function galleryPages() {
  const p = pages.gallery;
  const vids = videos.slice().sort((a, b) => b.date.localeCompare(a.date));
  const clips = sortedAlbums.flatMap((a) => a.photos.filter((x) => x.type === 'video').map((x) => ({ ...x, album: a })));
  const clipCard = (c) => `<article class="card">
<a class="card-media video-thumb" href="/gallery/${c.album.slug}/#${c.id}" tabindex="-1" aria-hidden="true"><img src="${esc(c.thumb)}" alt="" loading="lazy" decoding="async" width="640" height="360" style="object-position:50% 30%"><span class="play-badge"><svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span></a>
<div class="card-body"><p class="label">Competition clip · ${esc(c.duration || '')}</p><h3><a href="/gallery/${c.album.slug}/#${c.id}">${esc(c.album.title)}: ${esc(c.caption.replace(/^Video \([^)]*\): /, '').split('.')[0])}</a></h3><p class="meta">In the ${esc(c.album.title)} album</p></div></article>`;
  const latest = latestCompetitionAlbum;
  const body = `${pageHero({ hero: heroes[p.hero], title: p.h1, kicker: p.kicker, intro: esc(p.intro) })}
<section class="section" aria-labelledby="latest-album-h"><div class="wrap feature-album">
<a class="feature-album-media" href="/gallery/${latest.slug}/" tabindex="-1" aria-hidden="true">${thumb(latest.hero)}</a>
<div><p class="kicker">Newest competition</p><h2 id="latest-album-h"><a href="/gallery/${latest.slug}/">${esc(latest.title)}</a></h2><p class="meta">${[latest.year, countMedia(latest)].filter(Boolean).map(esc).join(' · ')}</p><p>${esc(latest.summary)}</p><p><a class="btn btn-navy" href="/gallery/${latest.slug}/">Open the album</a></p></div>
</div></section>
<section class="section alt" aria-labelledby="albums-h"><div class="wrap"><h2 id="albums-h">Albums</h2><div class="grid cards-3">${sortedAlbums.map(albumCard).join('')}</div></div></section>
<section class="section" id="video" aria-labelledby="video-h" tabindex="-1"><div class="wrap"><h2 id="video-h">Video</h2>
<div class="grid cards-3">${archiveFilmCard()}${clips.map(clipCard).join('')}${vids.map(videoCard).join('')}</div>
<p class="muted small">Competition clips play on this site. Broadcast reports and interviews are coverage from their publishers, not federation statements.</p>
<div class="empty-state contributor"><p><strong>Help build the archive.</strong> If you have photographs, video, prints or programmes from past championships, send them with the year, division and photographer if known.</p><p><a class="btn btn-ghost" href="${esc(mailto('Archive submission: photos or video'))}">Contribute photos or video</a></p></div></div></section>`;
  page({ route: '/gallery/', title: p.title, description: p.description, body, hero: heroes[p.hero] });

  for (const a of albums) {
    const route = `/gallery/${a.slug}/`;
    const ev = eventById[a.event];
    const grid = a.photos
      .map((ph, i) => {
        if (ph.type === 'video') {
          return `<li><a class="thumb thumb-video" id="${ph.id}" href="${esc(ph.video)}" data-index="${i}" data-type="video" data-poster="${esc(ph.poster)}" data-caption="${esc(ph.caption)}" data-credit="${esc(ph.credit)}" data-alt="${esc(ph.alt)}"><img src="${esc(ph.thumb)}" alt="${esc(ph.alt)}" loading="lazy" decoding="async" width="400" height="400"><span class="play-badge"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span><span class="thumb-chip thumb-dur">${esc(ph.duration || 'Video')}</span></a></li>`;
        }
        const src = isPhoto(ph) ? ph.display : `/assets/art/${ph.id}.svg`;
        const th = isPhoto(ph) ? ph.thumb : src;
        return `<li><a class="thumb" id="${ph.id}" href="${esc(src)}" data-index="${i}" data-caption="${esc(ph.caption)}" data-credit="${esc(ph.credit)}" data-alt="${esc(ph.alt || ph.caption)}"><img src="${esc(th)}" alt="${esc(ph.alt || ph.caption)}" loading="lazy" decoding="async" width="400" height="400">${!isPhoto(ph) ? '<span class="thumb-chip">Preview</span>' : ''}</a></li>`;
      })
      .join('');
    const hasVideo = a.photos.some((x) => x.type === 'video');
    const b = `${pageHero({ hero: heroes[a.hero], title: a.title, kicker: `<a href="/gallery/">Photos &amp; Video</a>${a.year ? ' · ' + esc(a.year) : ''}`, intro: '', crumbsHtml: crumbs([['Home', '/'], ['Photos & Video', '/gallery/'], [a.title, route]]) })}
<section class="section"><div class="wrap">
<div class="narrow-left"><p class="big">${esc(a.intro)}</p><p class="meta">${countMedia(a)}</p>${ev ? `<p>Edition: <a href="/competitions/${ev.slug}/">${esc(ev.name)}</a> · <a href="/competitions/${ev.slug}/#results">results</a></p>` : ''}</div>
<ul class="thumb-grid${a.photos.length === 1 ? ' single' : ''}" data-gallery aria-label="${esc(a.title)}: ${hasVideo ? 'photos and video' : 'photographs'}">${grid}</ul>
<p class="muted small">Select a ${hasVideo ? 'photo or video' : 'photograph'} to see it in full with its caption and credit. Each item has its own link for sharing.${hasVideo ? ' Videos start only when you press play.' : ''}</p>
${shareBar(route, a.title)}
<p><a class="text-link" href="/gallery/">← All photos and video</a></p>
</div></section>
<div class="viewer" data-viewer role="dialog" aria-modal="true" aria-label="${hasVideo ? 'Photo and video viewer' : 'Photo viewer'}" hidden>
<div class="viewer-stage"><img class="viewer-img" alt="">${hasVideo ? '<video class="viewer-video" controls playsinline preload="none" hidden></video>' : ''}<div class="viewer-cap"><p class="viewer-caption"></p><p class="viewer-credit"></p><p class="viewer-count" aria-live="polite"></p></div></div>
<button type="button" class="viewer-btn viewer-close" data-close aria-label="Close viewer"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4"/></svg></button>
<button type="button" class="viewer-btn viewer-prev" data-vprev aria-label="Previous item"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></button>
<button type="button" class="viewer-btn viewer-next" data-vnext aria-label="Next item"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></button>
</div>`;
    page({ route, title: `${a.title} · Photos & Video`, description: a.summary, body: b, hero: heroes[a.hero], ogKicker: hasVideo ? 'Photos and video' : 'Photo album' });
  }

  // Watch pages for broadcaster videos keep their permanent addresses under /videos/<slug>/.
  for (const v of vids) {
    const route = `/videos/${v.slug}/`;
    const ev = eventById[v.event];
    const poster = heroes[v.poster];
    const player = v.youtubeId
      ? `<div class="player" data-player data-yt="${esc(v.youtubeId)}" data-title="${esc(v.title)}">${picture(poster, { eager: true, cls: 'player-poster' })}<button type="button" class="player-play" data-play aria-label="Play video: ${esc(v.title)} (loads YouTube)"><svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg><span>Play</span></button><p class="player-note">Plays from YouTube after you press play.</p></div>`
      : `<div class="player"><a class="player-link" href="${esc(v.watchUrl)}" rel="noopener" target="_blank">${picture(poster, { eager: true, cls: 'player-poster' })}<span class="player-play"><svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg><span>Watch at publisher</span></span><span class="visually-hidden"> (opens ${esc(v.publisher)} in a new tab)</span></a></div>`;
    const b = `<section class="watch"><div class="wrap">${crumbs([['Home', '/'], ['Photos & Video', '/gallery/'], [v.title, route]])}
<div class="watch-grid"><div>${player}${provChip(poster)}</div>
<div class="watch-info"><p class="label">${esc(v.label)}</p><h1>${esc(v.title)}</h1>
<p class="meta-row"><span>${esc(v.publisher)}</span><time datetime="${v.date}">${fmtDate(v.date)}</time>${v.duration ? `<span>${esc(v.duration)}</span>` : ''}</p>
<p>${esc(v.summary)}</p>
<p>${ext(v.watchUrl, esc(v.watchLabel), 'btn btn-navy')}</p>
${v.captions ? `<p class="small">Captions: ${esc(v.captions)}</p>` : ''}
${ev ? `<div class="panel related-edition"><p class="label">Related edition</p><p><a href="/competitions/${ev.slug}/">${esc(ev.name)}</a> · <a href="/competitions/${ev.slug}/#results">results</a></p></div>` : ''}
<p class="muted small">Coverage by ${esc(v.publisher)}. Rights remain with the publisher.</p>
${flagsBlock(v.flag ? [v.flag] : [])}
${shareBar(route, v.title)}
<p><a class="text-link" href="/gallery/#video">← All photos and video</a></p></div></div></div></section>
${ev ? relatedBlock(ev.id, { exclude: route }) : ''}`;
    page({ route, title: v.title, description: v.summary, body: b, hero: poster, ogKicker: v.label, type: 'video.other' });
  }
}

function contactPage() {
  const p = pages.contact;
  const topics = [
    ['Competing', 'Athlete enquiry: competing at a BBBFF event', 'Divisions, eligibility and entry.', ATHLETE_BODY],
    ['Media', 'Media enquiry', 'Interviews, results confirmation and accreditation.', ''],
    ['Partnerships', 'Partnership enquiry', 'Sponsorship and community partnerships.', ''],
    ['Historical material', 'Archive submission', 'Photographs, programmes and results from past shows.', '']
  ];
  const body = `${pageHero({ hero: heroes[p.hero], title: p.h1, kicker: p.kicker, intro: esc(p.intro) })}
<section class="section"><div class="wrap two-col">
<div><h2>Email the federation</h2><p class="contact-email"><a class="email-link big-email" href="mailto:${settings.email}">${settings.email}</a></p><p>${esc(settings.location)}</p>
<p class="muted small">This site doesn’t send forms. Each link below opens your email app with the subject filled in.</p>
<ul class="topic-list">${topics.map(([t, subj, d, bodyText]) => `<li><a class="topic" href="${esc(mailto(subj, bodyText))}"><span class="topic-t">${t}</span><span class="topic-d">${d}</span></a></li>`).join('')}</ul></div>
<aside class="panel"><h2 class="h-small">Follow the federation</h2>${socialLinks('social stacked') || '<p>Social profiles will be listed here once confirmed.</p>'}
<p class="small muted">${esc(settings.facebookPageName)} on Facebook.</p>
<h2 class="h-small">Share this site</h2><p class="small">Every edition, article, story, album and video has its own link. Use the Share buttons on those pages to send them on Facebook or WhatsApp, or copy the link.</p></aside>
</div></section>`;
  page({ route: '/contact/', title: p.title, description: p.description, body, hero: heroes[p.hero] });
}

function notFound() {
  const hero = heroes['page-404'];
  const body = `${pageHero({ hero, title: 'Page not found', kicker: 'Error 404', intro: 'This page may have moved. Try one of these instead.' })}
<section class="section"><div class="wrap"><ul class="link-tiles">${ALL_PAGES.map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></div></section>`;
  page({ route: '/404.html', title: 'Page not found', description: 'Page not found.', body, hero });
}

// ---------- extra files ----------
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, f.name), d = path.join(dst, f.name);
    if (f.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}
function extras() {
  const robots = settings.preview ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n${BASE ? `Sitemap: ${BASE}/sitemap.xml\n` : ''}`;
  fs.writeFileSync(path.join(OUT, 'robots.txt'), robots);
  if (BASE) {
    const urls = routes.filter((r) => !r.route.endsWith('.html')).map((r) => `  <url><loc>${esc(abs(r.route))}</loc></url>`).join('\n');
    fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  }
  // /news/ was replaced by /whats-new/: permanent redirects for the hub and the earlier preview story addresses.
  fs.writeFileSync(path.join(OUT, '_redirects'), [
    '/news/edwin-cruz-obando-wins-mr-belize-2026/  /whats-new/edwin-cruz-obando-mr-belize-2026/  301',
    '/news/randy-hyde-back-to-back-mr-belize-titles/  /whats-new/randy-hyde-open-your-eyes/  301',
    '/news/*  /whats-new/  301',
    '/news  /whats-new/  301',
    '/videos/  /gallery/#video  301',
    '/videos  /gallery/#video  301', ''].join('\n'));
  const csp = "default-src 'self'; img-src 'self' data: https://i.ytimg.com; style-src 'self' 'unsafe-inline'; script-src 'self' 'sha256-HASH'; frame-src https://www.youtube-nocookie.com; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'";
  const inline = "document.documentElement.classList.add('js')";
  const hash = sha256(inline);
  fs.writeFileSync(path.join(OUT, '_headers'), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: ${csp.replace('sha256-HASH', 'sha256-' + hash)}
${settings.preview ? '  X-Robots-Tag: noindex, nofollow\n' : ''}
/assets/*
  Cache-Control: public, max-age=604800
`);
}
import crypto from 'node:crypto';
function sha256(s) { return crypto.createHash('sha256').update(s).digest('base64'); }

// ---------- run ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
copyDir(path.join(ROOT, 'assets'), path.join(OUT, 'assets'));
home();
federationPage();
competitionsPage();
events.forEach(eventPage);
resultsPage();
athleteGuide();
articlesPage();
whatsNewPages();
galleryPages();
archivesPage();
contactPage();
notFound();
extras();
fs.mkdirSync(path.join(ROOT, '.cache'), { recursive: true });
fs.writeFileSync(path.join(ROOT, '.cache/routes.json'), JSON.stringify(routes, null, 1));
console.log(`build: ${routes.length} pages → ${path.relative(ROOT, OUT) || '.'} (${settings.preview ? 'preview, noindex' : 'production'}${BASE ? ', ' + BASE : ', relative URLs'})`);
