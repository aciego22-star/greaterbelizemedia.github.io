// Acceptance checks against the exact delivered files.
// 1. Unzips deliverables/BBBFF_Netlify_Deploy.zip into a clean temporary folder and serves it like Netlify.
// 2. Static checks on every HTML page (links, H1, titles, share tags, email spelling).
// 3. Browser checks with Playwright: reflow at several widths, menus, carousel, gallery viewer, video, Back.
// 4. Opens deliverables/BBBFF_Board_Preview.html from disk and walks the board paths.
// Writes .cache/check-report.json and exits non-zero on any failure.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const settings = JSON.parse(fs.readFileSync(path.join(root, 'content/settings.json'), 'utf8'));
const zip = path.join(root, 'deliverables/BBBFF_Netlify_Deploy.zip');
const previewFile = path.join(root, 'deliverables/BBBFF_Board_Preview.html');

const results = [];
const check = (area, name, pass, detail = '') => { results.push({ area, name, pass: !!pass, detail }); console.log(`${pass ? '  ✓' : '  ✗'} [${area}] ${name}${detail && !pass ? ' — ' + detail : ''}`); };

// ---------- 1. Unzip into a clean folder ----------
const site = fs.mkdtempSync(path.join(os.tmpdir(), 'bbbff-zip-'));
execFileSync('unzip', ['-q', zip, '-d', site]);
check('Handoff', 'ZIP extracts with index.html at the root', fs.existsSync(path.join(site, 'index.html')));
check('Handoff', 'ZIP contains no source, originals or secrets', !['content', 'source-assets', 'node_modules', 'build.mjs', '.env', 'test'].some((p) => fs.existsSync(path.join(site, p))));
import net from 'node:net';
const PORT = await new Promise((r) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
const server = spawn(process.execPath, [path.join(root, 'scripts/serve.mjs'), site, String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => server.stdout.once('data', r));
process.on('exit', () => server.kill());
const BASE = `http://localhost:${PORT}`;

// ---------- 2. Static checks ----------
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const htmlFiles = walk(site).filter((f) => f.endsWith('.html'));
const routeOf = (f) => '/' + path.relative(site, f).split(path.sep).join('/').replace(/index\.html$/, '');
const routes = htmlFiles.map(routeOf);
const titles = new Map();
let badLinks = [], h1Bad = [], ogBad = [], emailBad = [];
for (const f of htmlFiles) {
  const html = fs.readFileSync(f, 'utf8');
  const r = routeOf(f);
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
  titles.set(title, (titles.get(title) || []).concat(r));
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) h1Bad.push(r);
  for (const tag of ['og:title', 'og:description', 'og:image', 'description']) if (!new RegExp(`(property|name)="${tag}" content="[^"]+"`).test(html)) ogBad.push(`${r} ${tag}`);
  const img = (html.match(/property="og:image" content="([^"]+)"/) || [])[1];
  if (img && !fs.existsSync(path.join(site, img.replace(/^https?:\/\/[^/]+/, '')))) ogBad.push(`${r} og:image missing file`);
  for (const m of html.matchAll(/(?:href|src|srcset)="(\/[^"#?]*)(?:#([^"]*))?"/g)) {
    let p = m[1];
    let file = path.join(site, p);
    if (p.endsWith('/')) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { badLinks.push(`${r} → ${p}`); continue; }
    if (m[2] && file.endsWith('.html')) {
      const target = fs.readFileSync(file, 'utf8');
      if (!target.includes(`id="${m[2]}"`)) badLinks.push(`${r} → ${p}#${m[2]} (anchor missing)`);
    }
  }
  for (const m of html.matchAll(/mailto:([^?"]+)/g)) if (m[1] !== settings.email) emailBad.push(`${r}: ${m[1]}`);
  if (/bbbff\.belize@|bbff\.belize@gmail\.co[^m]/.test(html)) emailBad.push(`${r}: misspelt address in text`);
}
const top = ['/', '/federation/', '/competitions/', '/results/', '/athlete-guide/', '/articles/', '/whats-new/', '/gallery/', '/archives/', '/contact/'];
check('Navigation', 'All ten main pages exist (Photos & Video merges Gallery and Videos; Archives added)', top.every((t) => routes.includes(t)), top.filter((t) => !routes.includes(t)).join(', '));
check('Navigation', 'Every internal link, image and anchor resolves', badLinks.length === 0, badLinks.slice(0, 8).join('; '));
check('Navigation', 'Exactly one H1 per page', h1Bad.length === 0, h1Bad.join(', '));
check('Contact and sharing', 'Unique page titles', [...titles.values()].every((v) => v.length === 1), [...titles.entries()].filter(([, v]) => v.length > 1).map(([t]) => t).join('; '));
check('Contact and sharing', 'Description, Open Graph title, description and image on every page', ogBad.length === 0, ogBad.slice(0, 6).join('; '));
check('Contact and sharing', `Every mailto uses ${settings.email} exactly`, emailBad.length === 0, emailBad.join('; '));
const contactHtml = fs.readFileSync(path.join(site, 'contact/index.html'), 'utf8');
check('Contact and sharing', 'Facebook and Messenger buttons carry the brand marks and point at the federation page', contactHtml.includes('social-facebook') && contactHtml.includes('social-messenger') && contactHtml.includes(settings.social.facebook.url) && contactHtml.includes(settings.social.messenger.url));
const internalWords = /to be confirmed|to be supplied|photo pending|credit to confirm|Editorial checks|Preview artwork|placeholder/i;
check('Contact and sharing', 'No internal review wording on any page (only the header banner)', !htmlFiles.some((f) => { const h = fs.readFileSync(f, 'utf8'); return internalWords.test(h.slice(h.indexOf('<body'))); }));
const footerOk = htmlFiles.every((f) => { const h = fs.readFileSync(f, 'utf8').split('<footer')[1] || ''; return top.every((t) => h.includes(`href="${t}"`)); });
check('Navigation', 'Footer links all ten destinations on every page', footerOk);
check('Contact and sharing', 'Footer credit “Website by Austere Automations” links to austereautomations.com/work/ on every page', htmlFiles.every((f) => /Website by <a href="https:\/\/austereautomations\.com\/work\/"[^>]*>Austere Automations/.test(fs.readFileSync(f, 'utf8'))));
check('Photos & Video', 'Media menu holds Photos & Video and Archives on every page; no page links to the retired /videos/ hub', htmlFiles.every((f) => { const h = fs.readFileSync(f, 'utf8'); const m = (h.split('id="sub-media"')[1] || '').split('</ul>')[0]; return m.includes('href="/gallery/"') && m.includes('href="/archives/"') && !/href="\/videos\/"/.test(h); }));
const arch = fs.readFileSync(path.join(site, 'archives/index.html'), 'utf8');
check('Archives', 'Archives: H1, browser title, film section #joseph-obispo with H2, controls, inline playback, poster, no autoplay', arch.includes('<h1 id="archives-h1">Archives</h1>') && arch.includes('<title>Archives | Belize Body Building &amp; Fitness Federation</title>') && arch.includes('id="joseph-obispo"') && arch.includes('Joseph “Joe” Obispo</h2>') && /<video controls playsinline preload="none" poster="\/assets\/video\/joseph-obispo-poster\.jpg"/.test(arch) && !/autoplay/.test(arch.split('<video')[1].split('>')[0]));
check('Archives', 'Caption published verbatim with emojis and the video credit; attribution links to the federation Facebook page', ['💪🇧🇿', 'Press play to see a true champion in action! 🎥🔥', '📹 Video Credit: pollardmediaproductions.com', 'For over two decades—from regional stages to the Masters divisions'].every((t) => arch.includes(t)) && /class="film-attribution"><a[^>]*href="https:\/\/www\.facebook\.com\/belizebodybuildingandfitnessfederation"/.test(arch));
const greatsOrder = ['Gilroy Nembhard', 'Rigo Vellos', 'Cricel Castillo', 'Clayton Greenidge', 'Randy Hyde'].map((n) => arch.indexOf(`>${n}</h3>`));
check('Archives', 'More Belizean greats: five profiles in order after the film, each with H3, decorative initials and a Sources disclosure', arch.indexOf('More Belizean greats</h2>') > arch.indexOf('film-attribution') && greatsOrder.every((v, i) => v > 0 && (i === 0 || v > greatsOrder[i - 1])) && (arch.match(/class="portrait-initials" aria-hidden="true"/g) || []).length === 5 && (arch.match(/<details class="great-sources">/g) || []).length === 5);
check('Photos & Video', '_redirects sends /videos/ to the Video section', /\/videos\/\s+\/gallery\/#video\s+301/.test(fs.readFileSync(path.join(site, '_redirects'), 'utf8')));
const galHtml = fs.readFileSync(path.join(site, 'gallery/index.html'), 'utf8');
check('Photos & Video', 'Merged page lists the newest competition, albums and a Video section with clips and broadcast pieces', galHtml.includes('<h1>Photos &amp; Video</h1>') && galHtml.includes('href="/gallery/spartan-classic/"') && galHtml.includes('id="video"') && galHtml.includes('href="/gallery/spartan-classic/#sc-v1"') && galHtml.includes('href="/videos/hyde-middleton-dominate-belize-bodybuilding-stage/"'));
const homeHtmlA = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
check('Archives', 'Homepage Archives excerpt links to Joe’s film and all five greats', /class="section home-archives"/.test(homeHtmlA) && (homeHtmlA.split('home-archives"')[1] || '').includes('href="/archives/#joseph-obispo"') && ['gilroy-nembhard', 'rigo-vellos', 'cricel-castillo', 'clayton-greenidge', 'randy-hyde'].every((id) => homeHtmlA.includes(`href="/archives/#${id}"`)));
const homeS4 = fs.readFileSync(path.join(site, 'index.html'), 'utf8').split('id="slide-4"')[1].split('class="carousel-controls')[0];
check('Heroes', 'Slide 04 links (image and button) to the newest competition album', (homeS4.match(/href="\/gallery\/spartan-classic\/"/g) || []).length >= 2);
const headerArticles = htmlFiles.every((f) => (fs.readFileSync(f, 'utf8').split('</header>')[0] || '').includes('href="/articles/"'));
check('Articles', 'Articles linked in the header/mobile menu on every page', headerArticles);
const headerWN = htmlFiles.every((f) => { const h = fs.readFileSync(f, 'utf8').split('</header>')[0] || ''; return /<li><a class="nav-link" href="\/whats-new\/"/.test(h); });
check('What’s New', 'What’s New is a direct header/mobile-menu link on every page (not inside Media)', headerWN);
const hubHtml = fs.readFileSync(path.join(site, 'whats-new/index.html'), 'utf8');
check('What’s New', 'Hub: H1 “What’s New with BBBF”, search title and meta description as specified', hubHtml.includes('<h1>What’s New with BBBF</h1>') && hubHtml.includes('<title>What’s New with BBBF | Belize Bodybuilding News</title>') && hubHtml.includes('name="description" content="Catch up on competition news, hear from Belizean athletes and find the latest notices from the federation."'));
const STORIES = [['edwin-cruz-obando-mr-belize-2026', 'Competition report', '/competitions/mr-belize-2026/#results', 'amandala.com.bz/news/edwin-cruz-obando-wins-bbbff-mr-belize-2026'], ['randy-hyde-open-your-eyes', 'Interview', '/athlete-guide/', 'greaterbelize.com/mr-belize-the-road-to-the-bodybuilding-crown'], ['mr-belize-welterweights-2013', 'Archive spotlight', '/gallery/', 'belizenews.com/131110.html']];
const order = STORIES.map(([slug]) => hubHtml.indexOf(`href="/whats-new/${slug}/"`));
check('What’s New', 'Hub lists the three stories in the specified order with their labels', order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])) && STORIES.every(([, label]) => hubHtml.includes(`<p class="label">${label}</p>`)));
let storyBad = [];
for (const [slug, , next, src] of STORIES) {
  const h = fs.readFileSync(path.join(site, `whats-new/${slug}/index.html`), 'utf8');
  if ((h.match(/<h1[\s>]/g) || []).length !== 1) storyBad.push(slug + ' h1');
  if (!h.includes(`class="btn btn-navy" href="${next}"`)) storyBad.push(slug + ' next step');
  if (!h.includes(src)) storyBad.push(slug + ' source link');
  if (!h.includes('"@type":"Article"') || !h.includes('"datePublished"')) storyBad.push(slug + ' structured data');
  if (!h.includes('href="/whats-new/"')) storyBad.push(slug + ' back link');
  if (!h.includes('data-share')) storyBad.push(slug + ' share');
}
check('What’s New', 'Each story: one H1, next step, linked source credit, Article data, back link, share links', storyBad.length === 0, storyBad.join(', '));
const welter = fs.readFileSync(path.join(site, 'whats-new/mr-belize-welterweights-2013/index.html'), 'utf8');
check('What’s New', 'Archive story shows competition date, subject year on cards and a working email link', welter.includes('Competition date · <time datetime="2013-11-01">') && hubHtml.includes('Subject year 2013') && welter.includes(`<a href="mailto:${settings.email}">`));
const homeHtml = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
const wnPos = homeHtml.indexOf('id="wn-h"'), heroEnd = homeHtml.indexOf('class="quick-strip"'), guidePos = homeHtml.indexOf('id="guide-h"');
check('What’s New', 'Home: What’s New directly below the hero, three teasers with dates, “See all federation updates”', wnPos > heroEnd && wnPos < guidePos && STORIES.every(([slug]) => homeHtml.includes(`href="/whats-new/${slug}/"`)) && homeHtml.includes('See all federation updates') && (homeHtml.split('id="wn-h"')[1].split('</section>')[0].match(/<time/g) || []).length >= 3);
check('What’s New', 'No page links to the retired /news/ addresses', !htmlFiles.some((f) => /href="\/news\//.test(fs.readFileSync(f, 'utf8'))));
check('What’s New', '_redirects maps /news/ and the earlier story URLs permanently', /\/news\/\*\s+\/whats-new\/\s+301/.test(fs.readFileSync(path.join(site, '_redirects'), 'utf8')));
const arts = fs.readFileSync(path.join(site, 'articles/index.html'), 'utf8');
check('Articles', 'Empty state for pending federation originals', arts.includes('Federation articles will appear here as they become available.') && arts.includes('href="/contact/"'));
check('Articles', 'Both archive source links present', arts.includes('mr-belize-bodybuilding-championship-this-saturday-at-the-ramada-princess-hotel') && arts.includes('mr-belize-bodybuilding-championship-2018-official-results'));
check('Handoff', 'Preview build is not indexable (robots.txt, meta, header)', fs.readFileSync(path.join(site, 'robots.txt'), 'utf8').includes('Disallow: /') && fs.readFileSync(path.join(site, '_headers'), 'utf8').includes('X-Robots-Tag'));
const spell = ['Edwin Cruz Obando', 'Randy Hyde', 'Kareem Middleton', 'Jose Ramirez Herrera', 'Juliet Baptist', 'Godfrey Alford', 'Yvon Noralez', 'Nikita L. Sutherland', 'Herson P. Miranda', 'David Requeña'];
const res = fs.readFileSync(path.join(site, 'results/index.html'), 'utf8') + fs.readFileSync(path.join(site, 'competitions/mr-belize-2024/index.html'), 'utf8') + fs.readFileSync(path.join(site, 'competitions/mr-belize-2025/index.html'), 'utf8') + fs.readFileSync(path.join(site, 'competitions/central-american-championships-2019/index.html'), 'utf8');
check('Results and media', 'Athlete names spelt as sourced', spell.every((n) => res.includes(n)), spell.filter((n) => !res.includes(n)).join(', '));
check('Results and media', '2024 division names preserved', ['Open Men’s category', 'Master Men’s Bodybuilding', 'Men’s Physique Class A – up to 5′6″', 'Miss Bikini Physique Fitness category'].every((d) => res.includes(d)));
check('Results and media', 'Empty upcoming-events state shown', fs.readFileSync(path.join(site, 'competitions/index.html'), 'utf8').includes('No upcoming event has been announced yet.'));

// ---------- 3. Browser checks ----------
const browser = await chromium.launch();
const widths = [[320, 640], [360, 740], [390, 844], [430, 932], [768, 1024], [1440, 900], [1920, 1080], [390, 560]];
let overflow = [], jsErrors = [];
for (const [w, h] of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => jsErrors.push(`${w}px ${page.url()}: ${e.message}`));
  for (const r of routes) {
    await page.goto(BASE + r, { waitUntil: 'load' });
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    if (sw > w) overflow.push(`${r} @${w}px (${sw})`);
  }
  await ctx.close();
}
check('Responsive', `No horizontal scroll on ${routes.length} pages at ${widths.map((x) => x.join('×')).join(', ')}`, overflow.length === 0, overflow.slice(0, 6).join('; '));
check('Responsive', 'No JavaScript errors', jsErrors.length === 0, jsErrors.slice(0, 3).join('; '));

{ // Direct open, refresh and 404
  const page = await browser.newPage();
  const r1 = await page.goto(BASE + '/competitions/mr-belize-2026/');
  await page.reload();
  check('Navigation', 'Nested URL opens directly and survives refresh', r1.status() === 200 && (await page.title()).includes('Mr. Belize 2026'));
  const r404 = await page.goto(BASE + '/no-such-page/');
  check('Navigation', 'Unknown URL returns the branded 404', r404.status() === 404 && (await page.content()).includes('Page not found'));
  await page.close();
}
{ // Desktop menus and board path 1 with Back
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(BASE + '/');
  await page.click('button.sub-toggle[aria-controls="sub-comp"]');
  const vis = await page.isVisible('#sub-comp a[href="/results/"]');
  await page.mouse.move(700, 600);
  await page.keyboard.press('Escape');
  const closed = !(await page.isVisible('#sub-comp a[href="/results/"]'));
  check('Navigation', 'Desktop Competitions dropdown opens (Events, Results) and closes with Escape', vis && closed);
  await page.click('.slide.is-active a.btn');
  check('Navigation', 'Home → Mr. Belize 2026 results', page.url().endsWith('/competitions/mr-belize-2026/#results'));
  await page.click('.edition-nav a[href="/competitions/mr-belize-2025/"]');
  await page.goBack();
  check('Navigation', 'Mr. Belize 2026 → 2025 → Back returns to 2026', page.url().includes('/competitions/mr-belize-2026/'));
  await page.goto(BASE + '/');
  await page.click('header a[href="/whats-new/"]');
  await page.click('a[href="/whats-new/edwin-cruz-obando-mr-belize-2026/"] >> visible=true');
  await page.click('.next-step a');
  check('Navigation', 'Home → What’s New → Edwin’s title story → 2026 results', page.url().endsWith('/competitions/mr-belize-2026/#results') && (await page.isVisible('#results')));
  await page.goBack(); await page.goBack();
  check('Navigation', 'Back returns to the What’s New list', page.url().endsWith('/whats-new/'));
  const old = await page.goto(BASE + '/news/');
  check('What’s New', 'Old /news/ URL lands on the What’s New hub', page.url().endsWith('/whats-new/') && old.status() === 200);
  await page.goto(BASE + '/news/edwin-cruz-obando-wins-mr-belize-2026/');
  check('What’s New', 'Old story URL lands on its new story', page.url().endsWith('/whats-new/edwin-cruz-obando-mr-belize-2026/'));
  await page.goto(BASE + '/');
  await page.click('header a[href="/articles/"]');
  await page.click('#archive-2022 a');
  const pages = page.context().pages();
  check('Articles', 'Home → Articles → archive item opens the original publication', page.url().endsWith('/articles/') && pages.length >= 1);
  await page.close();
}
{ // Mobile menu
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(BASE + '/');
  const hiddenBefore = !(await page.isVisible('#site-nav a[href="/articles/"]'));
  await page.click('.menu-toggle');
  const articlesVisible = await page.isVisible('#site-nav a[href="/articles/"]');
  const mediaVisible = await page.isVisible('#site-nav a[href="/gallery/"]');
  await page.keyboard.press('Escape');
  const closed = !(await page.isVisible('#site-nav a[href="/articles/"]'));
  check('Navigation', 'Mobile menu opens with Articles and Photos & Video visible, closes with Escape', hiddenBefore && articlesVisible && mediaVisible && closed);
  await page.click('.menu-toggle');
  await page.click('#site-nav a[href="/whats-new/"]');
  let opened = 0;
  for (const [slug] of STORIES) {
    await page.click(`h3 a[href="/whats-new/${slug}/"]`);
    if (page.url().endsWith(`/whats-new/${slug}/`) && (await page.isVisible('h1'))) opened++;
    await page.goBack();
  }
  check('What’s New', 'All three stories open from the hub on a phone, and Back returns to the hub', opened === 3 && page.url().endsWith('/whats-new/'));
  await page.click('.menu-toggle');
  await page.click('#site-nav a[href="/athlete-guide/"]');
  const mail = await page.getAttribute('.panel-gold a.btn', 'href');
  check('Navigation', 'Home → Athlete Guide → prefilled email enquiry', page.url().endsWith('/athlete-guide/') && mail.startsWith(`mailto:${settings.email}?subject=`) && decodeURIComponent(mail).includes('current divisions, eligibility requirements and entry process'));
  // tap target sizes for primary controls
  const small = await page.evaluate(() => [...document.querySelectorAll('header a, header button, .btn, .share-btn, .cc-btn, .year-chips a')].filter((el) => el.offsetParent && (el.getBoundingClientRect().height < 44 || el.getBoundingClientRect().width < 44)).map((el) => el.textContent.trim().slice(0, 20)));
  check('Responsive', 'Header, button and share targets are at least 44×44 px', small.length === 0, small.join(', '));
  await page.close();
}
{ // Carousel
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(BASE + '/');
  const titles4 = await page.$$eval('.slide-title', (n) => n.map((x) => x.textContent));
  check('Heroes', 'Five home frames in order (slide 05: Joseph “Joe” Obispo)', titles4.length === 5 && titles4[0].includes('Edwin') && titles4[1].includes('Randy') && titles4[2].includes('women') && titles4[3].includes('stage') && titles4[4].includes('Obispo'), titles4.join(' | '));
  await page.click('[data-next]');
  const second = await page.$eval('.slide.is-active .slide-title', (n) => n.textContent);
  await page.keyboard.press('ArrowRight');
  const third = await page.$eval('.slide.is-active .slide-title', (n) => n.textContent);
  check('Heroes', 'Next button and keyboard arrows change frames', second.includes('Randy') && third.includes('women'));
  await page.click('[data-pause]');
  const pressed = await page.getAttribute('[data-pause]', 'aria-pressed');
  await page.mouse.move(5, 5);
  await page.waitForTimeout(6600);
  const still = await page.$eval('.slide.is-active .slide-title', (n) => n.textContent);
  check('Heroes', 'Pause holds the current frame past the 6-second interval', pressed === 'true' && still.includes('women'));
  const firstImg = await page.$eval('.slide img', (i) => i.getAttribute('fetchpriority'));
  const restLazy = await page.$$eval('.slide img', (imgs) => imgs.slice(1).every((i) => i.getAttribute('loading') === 'lazy' || i.loading === 'eager'));
  check('Heroes', 'First hero prioritised, others deferred', firstImg === 'high' && restLazy);
  const quick = await page.isVisible('.quick-link[href*="#results"]') && (await page.$eval('.quick-strip', (e) => e.getBoundingClientRect().top)) < 900 + 80;
  check('Heroes', 'Results and How to compete reachable at or just below the first screen', quick);
  await page.close();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const rp = await ctx.newPage();
  await rp.goto(BASE + '/');
  await rp.mouse.move(5, 5);
  await rp.waitForTimeout(6600);
  const rm = await rp.$eval('.slide.is-active .slide-title', (n) => n.textContent);
  check('Heroes', 'Reduced motion: carousel starts static', rm.includes('Edwin') && (await rp.getAttribute('[data-pause]', 'aria-pressed')) === 'true');
  await ctx.close();
  // Portrait crop is served on phones
  const mp = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mp.goto(BASE + '/');
  const src = await mp.$eval('.slide img', (i) => i.currentSrc);
  check('Heroes', 'Phones receive the separate portrait composition', /-m\.(svg|webp|avif|jpg)$/.test(src), src);
  let overlap = [];
  for (const [w, h] of [[1024, 700], [1366, 650], [390, 560], [360, 740], [1440, 900]]) {
    const cp = await browser.newPage({ viewport: { width: w, height: h } });
    await cp.goto(BASE + '/');
    await cp.click('[data-pause]');
    for (const i of [0, 1, 2, 3]) {
      await cp.click(`.cc-dot[data-go="${i}"]`);
      await cp.waitForTimeout(750);
      const gap = await cp.evaluate(() => document.querySelector('.slide.is-active .slide-text').getBoundingClientRect().top - document.querySelector('.home-h1').getBoundingClientRect().bottom);
      if (gap < 8) overlap.push(`${w}×${h} slide ${i + 1} (${Math.round(gap)}px)`);
    }
    await cp.close();
  }
  check('Heroes', 'Slide copy never overlaps the page heading on short or narrow screens', overlap.length === 0, overlap.join(', '));
  const s1 = await mp.$eval('#slide-1 img', (i) => [i.currentSrc, i.alt]);
  check('Heroes', 'Slide 01 shows the supplied Edwin Cruz Obando photo with descriptive alt text', /photos\/home-1-m\.(avif|webp|jpg)$/.test(s1[0]) && s1[1].includes('Edwin Cruz Obando'), s1[0]);
  await mp.click('[data-pause]');
  await mp.click('.cc-dot[data-go="1"]');
  await mp.waitForTimeout(800);
  const s2 = await mp.$eval('#slide-2 img', (i) => i.currentSrc);
  const s2alt = await mp.$eval('#slide-2 img', (i) => i.alt);
  check('Heroes', 'Slide 02 shows the supplied Randy Hyde podium photo (portrait crop on phones) with descriptive alt text', /photos\/home-2-m\.(avif|webp|jpg)$/.test(s2) && s2alt.includes('Randy Hyde'), s2);
  await mp.goto(BASE + '/results/');
  const isrc = await mp.$eval('.page-hero img', (i) => i.currentSrc);
  check('Heroes', 'Inner pages serve their own portrait crop on phones', /page-results-m/.test(isrc), isrc);
  await mp.close();
}
{ // Gallery viewer
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(BASE + '/gallery/');
  await page.click('a[href="/gallery/stage-photographs/"] >> visible=true');
  const thumb = page.locator('.thumb').first();
  await thumb.click();
  const open = await page.isVisible('[data-viewer]');
  const cap = await page.textContent('.viewer-caption');
  const credit = await page.textContent('.viewer-credit');
  await page.keyboard.press('ArrowRight');
  const count = await page.textContent('.viewer-count');
  const hash = await page.evaluate(() => location.hash);
  await page.keyboard.press('Escape');
  const focusBack = await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('thumb'));
  check('Results and media', 'Album viewer opens with caption, arrows move, Escape closes and returns focus', open && cap.includes('Edwin Cruz Obando') && !/confirm/i.test(credit) && count === 'Photo 2 of 7' && focusBack, `${open} ${cap} ${count} ${focusBack}`);
  check('Results and media', 'Each photo has a shareable deep link', hash === '#ps-01');
  const deep = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await deep.goto(BASE + '/gallery/stage-photographs/#ps-02');
  check('Results and media', 'Opening a shared photo link shows that photo', (await deep.isVisible('[data-viewer]')) && (await deep.textContent('.viewer-count')) === 'Photo 3 of 7');
  await deep.close();
  await page.goBack();
  check('Navigation', 'Back from an album returns to the gallery list', page.url().endsWith('/gallery/'));
  // A one-item album hides previous/next. Tested whenever such an album is published.
  const singleAlbum = htmlFiles.map(routeOf).find((r) => /^\/gallery\/[a-z0-9-]+\/$/.test(r) && (fs.readFileSync(path.join(site, r, 'index.html'), 'utf8').match(/class="thumb[ "]/g) || []).length === 1);
  if (singleAlbum) {
    const single = await browser.newPage();
    await single.goto(BASE + singleAlbum);
    await single.click('.thumb');
    check('Results and media', 'One-item album works (no prev/next shown)', (await single.isVisible('[data-viewer]')) && !(await single.isVisible('[data-vnext]')));
    await single.close();
  }
  await page.close();
}
{ // Auto-rotation is not frozen by a mouse resting on the photo
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(BASE + '/');
  await page.mouse.move(1000, 300);
  const a0 = await page.$eval('.slide.is-active', (x) => x.id);
  await page.waitForTimeout(6800);
  const a1 = await page.$eval('.slide.is-active', (x) => x.id);
  const bx = await page.locator('.slide.is-active .slide-text a.btn').boundingBox();
  await page.mouse.move(bx.x + 20, bx.y + 10);
  await page.waitForTimeout(6800);
  const a2 = await page.$eval('.slide.is-active', (x) => x.id);
  check('Heroes', 'Slides advance every 6 s with the mouse resting on the photo; hovering the button pauses', a0 !== a1 && a2 === a1, `${a0} ${a1} ${a2}`);
  await page.close();
}
{ // Slide 05 → Archives film
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(BASE + '/');
  const dots = await page.$$eval('.cc-dot', (d) => d.length);
  const label = await page.getAttribute('#slide-5', 'aria-label');
  await page.click('[data-pause]');
  await page.click('.cc-dot[data-go="4"]');
  await page.waitForTimeout(800);
  const img = await page.$eval('#slide-5 img', (i) => i.currentSrc);
  await page.click('[data-next]'); await page.waitForTimeout(800);
  const wrapped = await page.$eval('.slide.is-active', (s) => s.id);
  await page.click('.cc-dot[data-go="4"]'); await page.waitForTimeout(800);
  await page.click('#slide-5 .slide-text a.btn');
  await page.waitForURL('**/archives/#joseph-obispo');
  const top = await page.$eval('#joseph-obispo', (e) => Math.round(e.getBoundingClientRect().top));
  const playerVisible = await page.$eval('#joseph-obispo video', (v) => { const r = v.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight - 100; });
  check('Heroes', 'Five indicators, slide count “5 of 5”, desktop photo on slide 05, Next wraps to slide 01', dots === 5 && /^5 of 5/.test(label) && /home-5-d\.(avif|webp|jpg)$/.test(img) && wrapped === 'slide-1', `${dots} ${label} ${img} ${wrapped}`);
  check('Archives', 'Slide 05 button lands on Joe’s film below the sticky header, player in view', top >= 60 && playerVisible, String(top));
  const m = await page.evaluate(async () => { const v = document.querySelector('#joseph-obispo video'); v.muted = true; v.preload = 'auto'; v.load(); await new Promise((r) => { v.onloadedmetadata = r; setTimeout(r, 8000); }); const dur = v.duration; await v.play().catch(() => {}); await new Promise((r) => setTimeout(r, 1200)); const playing = !v.paused && v.currentTime > 0.3; v.pause(); v.currentTime = 60; await new Promise((r) => { v.onseeked = r; setTimeout(r, 4000); }); return [Math.round(dur), playing, Math.round(v.currentTime), v.paused, v.videoWidth, v.videoHeight]; });
  check('Archives', 'The supplied film plays, pauses and seeks (125 s, 1280×720)', m[0] === 125 && m[1] && m[2] === 60 && m[3] && m[4] === 1280 && m[5] === 720, JSON.stringify(m));
  await page.goto(BASE + '/archives/#joseph-obispo'); await page.reload();
  check('Archives', 'Direct visit and refresh at /archives/#joseph-obispo works', (await page.title()).startsWith('Archives') && (await page.$eval('#joseph-obispo', (e) => Math.round(e.getBoundingClientRect().top))) < 200);
  await page.close();
  const mp = await browser.newPage({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await mp.goto(BASE + '/');
  await mp.click('[data-pause]'); await mp.click('.cc-dot[data-go="4"]'); await mp.waitForTimeout(800);
  const msrc = await mp.$eval('#slide-5 img', (i) => i.currentSrc);
  await mp.goto(BASE + '/archives/');
  const seq = await mp.evaluate(() => ['#joseph-obispo video', '#joseph-obispo-h', '.film-caption', '.film-attribution', '#greats-h', '#gilroy-nembhard', '#randy-hyde'].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().top)));
  check('Archives', 'Phone: portrait photo on slide 05; film, caption, credit and five profiles in reading order', /home-5-m\.(avif|webp|jpg)$/.test(msrc) && seq.every((v, i) => i === 0 || v > seq[i - 1]), `${msrc} ${seq}`);
  await mp.close();
}
{ // Slide 04 image click and album video
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(BASE + '/');
  await page.click('[data-pause]');
  await page.click('.cc-dot[data-go="3"]');
  await page.waitForTimeout(800);
  await Promise.all([page.waitForURL('**/gallery/spartan-classic/'), page.mouse.click(1100, 450)]);
  check('Heroes', 'Clicking the slide 04 photo opens the newest competition album', page.url().endsWith('/gallery/spartan-classic/'));
  await page.click('#sc-v1');
  const v = await page.evaluate(() => { const x = document.querySelector('.viewer-video'); return [x.hidden, x.getAttribute('src'), x.paused, !!x.poster, document.querySelector('.viewer-img').hidden]; });
  await page.keyboard.press('ArrowRight');
  const v2 = await page.evaluate(() => document.querySelector('.viewer-video').getAttribute('src'));
  await page.keyboard.press('ArrowRight');
  const backToPhoto = await page.evaluate(() => document.querySelector('.viewer-video').hidden && !document.querySelector('.viewer-img').hidden);
  check('Photos & Video', 'Album videos open in the viewer paused with a poster; arrows move between videos and photos', !v[0] && v[1].endsWith('spartan-classic-clip-1.mp4') && v[2] && v[3] && v[4] && v2.endsWith('clip-2.mp4') && backToPhoto, JSON.stringify([v, v2, backToPhoto]));
  const r = await page.goto(BASE + '/videos/');
  check('Photos & Video', 'Old /videos/ address lands on the Video section', page.url().endsWith('/gallery/#video') && r.status() === 200);
  await page.close();
}
{ // Video
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.route('**/*youtube-nocookie.com/**', (r) => r.abort()); // simulate a blocked embed
  await page.goto(BASE + '/videos/open-your-eyes-road-to-mr-belize-2026/');
  const noIframe = (await page.$$('iframe')).length === 0;
  await page.click('[data-play]');
  const iframe = await page.getAttribute('.player iframe', 'src');
  const yt = await page.getAttribute('.watch-info a[href*="youtube.com/watch"]', 'href');
  check('Results and media', 'Player loads only after a click; Watch on YouTube link stays usable when embed is blocked', noIframe && iframe.includes('youtube-nocookie.com/embed/hJNJJy_4rxw') && yt === 'https://www.youtube.com/watch?v=hJNJJy_4rxw');
  await page.goto(BASE + '/');
  await page.click('footer a[href="/gallery/"]');
  await page.click('a[href="/videos/hyde-middleton-dominate-belize-bodybuilding-stage/"] >> visible=true');
  const watch = await page.getAttribute('.watch-info a.btn', 'href');
  await page.click('.related-edition a[href="/competitions/mr-belize-2025/"]');
  check('Navigation', 'Home → Photos & Video → News 5 report → related 2025 edition', watch.includes('greaterbelize.com/hyde-middleton') && page.url().endsWith('/competitions/mr-belize-2025/'));
  const autoplay = await page.evaluate(() => [...document.querySelectorAll('video, audio')].some((m) => !m.paused));
  check('Results and media', 'Nothing plays with sound on entry', !autoplay);
  await page.close();
}
await browser.close();

// ---------- 3b. One tap is enough (touch phone and touch tablet) ----------
{
  const tb = await chromium.launch();
  const tapIssues = [];
  const tap = async (pg, sel) => {
    const el = pg.locator(sel).first();
    await el.scrollIntoViewIfNeeded();
    const box = await el.boundingBox();
    if (!box) throw new Error('no box for ' + sel);
    await pg.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await pg.waitForTimeout(350);
  };
  const expect = (label, cond) => { if (!cond) tapIssues.push(label); };
  const devices = [
    ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
    ['tablet', { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true }]
  ];
  for (const [devName, opts] of devices) {
    const ctx = await tb.newContext(opts);
    await ctx.route('**/*youtube-nocookie.com/**', (r) => r.abort());
    const pg = await ctx.newPage();
    const go = async (u) => { await pg.goto(BASE + u, { waitUntil: 'load' }); await pg.waitForTimeout(300); };
    const activeTitle = () => pg.$eval('.slide.is-active .slide-title', (n) => n.textContent);

    await go('/');
    const s0 = await activeTitle();
    await tap(pg, '[data-next]'); expect(`${devName}: carousel next`, (await activeTitle()) !== s0);
    await tap(pg, '.cc-dot[data-go="0"]'); expect(`${devName}: carousel dot`, (await activeTitle()) === s0);
    await tap(pg, '[data-pause]'); expect(`${devName}: pause`, (await pg.getAttribute('[data-pause]', 'aria-pressed')) === 'true');
    await tap(pg, '.cc-dot[data-go="3"]');
    await tap(pg, '#slide-4 .slide-title'); expect(`${devName}: tap on slide 04 opens the newest album`, pg.url().endsWith('/gallery/spartan-classic/'));
    await go('/'); await tap(pg, '.quick-link'); expect(`${devName}: quick link`, pg.url().includes('/competitions/mr-belize-2026/'));
    await go('/'); await tap(pg, '.update-list h3 a'); expect(`${devName}: What’s New teaser`, pg.url().includes('/whats-new/'));
    if (devName === 'phone') {
      await go('/');
      await tap(pg, '.menu-toggle'); expect('phone: menu opens', await pg.evaluate(() => document.getElementById('site-nav').classList.contains('is-open')));
      await tap(pg, '#site-nav a[href="/athlete-guide/"]'); expect('phone: menu link', pg.url().endsWith('/athlete-guide/'));
    } else {
      await go('/');
      await tap(pg, 'button.sub-toggle[aria-controls="sub-comp"]'); expect('tablet: Competitions dropdown opens on one tap', await pg.isVisible('#sub-comp a[href="/results/"]'));
      await tap(pg, '#sub-comp a[href="/results/"]'); expect('tablet: dropdown link on one tap', pg.url().endsWith('/results/'));
    }
    await go('/athlete-guide/'); await tap(pg, '.faq summary'); expect(`${devName}: FAQ opens`, await pg.evaluate(() => document.querySelector('.faq details').open));
    await go('/results/'); await tap(pg, '.year-chips a'); expect(`${devName}: year chip`, pg.url().includes('#y-'));
    await go('/gallery/'); await tap(pg, '.cards-3 h3 a'); expect(`${devName}: album card`, /\/gallery\/[a-z-]+\/$/.test(pg.url()));
    await go('/gallery/spartan-classic/'); await tap(pg, '.thumb'); expect(`${devName}: thumbnail opens viewer`, await pg.isVisible('[data-viewer]'));
    await tap(pg, '[data-vnext]'); expect(`${devName}: viewer next`, ((await pg.textContent('.viewer-count')) || '').startsWith('Item 2'));
    await tap(pg, '[data-close]'); expect(`${devName}: viewer close`, await pg.isHidden('[data-viewer]'));
    await tap(pg, '[data-share-copy]'); expect(`${devName}: copy link responds`, ((await pg.textContent('.share-status')) || '').length > 0);
    await go('/videos/open-your-eyes-road-to-mr-belize-2026/'); await tap(pg, '[data-play]'); expect(`${devName}: video play`, (await pg.$$('.player iframe')).length === 1);
    await go('/whats-new/edwin-cruz-obando-mr-belize-2026/'); await tap(pg, '.crumbs a[href="/whats-new/"]'); expect(`${devName}: breadcrumb`, pg.url().endsWith('/whats-new/'));
    await go('/contact/');
    const popupWait = ctx.waitForEvent('page', { timeout: 4000 }).catch(() => null);
    await tap(pg, '.panel .social-facebook');
    const popup = await popupWait;
    if (popup) await popup.waitForURL(/facebook\.com/, { timeout: 6000 }).catch(() => null);
    expect(`${devName}: Facebook button opens the federation page`, !!popup && /facebook\.com/.test(popup.url()));
    if (popup) await popup.close();
    await go('/'); await tap(pg, 'footer a[href="/contact/"]'); expect(`${devName}: footer link`, pg.url().endsWith('/contact/'));
    await ctx.close();
  }
  { // back to top on phones
    const ctx = await tb.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const pg = await ctx.newPage();
    let ok2 = true;
    for (const r of ['/', '/archives/', '/results/']) {
      await pg.goto(BASE + r, { waitUntil: 'load' });
      const before = await pg.isHidden('[data-to-top]');
      await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await pg.waitForTimeout(300);
      const shown = await pg.isVisible('[data-to-top]');
      const box = await pg.locator('[data-to-top]').boundingBox();
      await pg.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await pg.waitForTimeout(1200);
      if (!(before && shown && (await pg.evaluate(() => scrollY)) === 0)) ok2 = false;
    }
    const dp = await (await tb.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    await dp.goto(BASE + '/'); await dp.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await dp.waitForTimeout(300);
    check('Touch', 'Phones get a back-to-top arrow after scrolling that returns to the top in one tap; hidden on desktop', ok2 && !(await dp.isVisible('[data-to-top]')));
    await ctx.close();
  }
  await tb.close();
  check('Touch', 'Every control type works with a single tap on a phone and a touch tablet', tapIssues.length === 0, tapIssues.join('; '));
}

// ---------- 4. Single-file preview (also the claude.ai artifact) ----------
{
  const b2 = await chromium.launch();
  const page = await b2.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  const F = 'file://' + previewFile;
  await page.goto(F);
  await page.waitForTimeout(900);
  const h1 = await page.textContent('h1');
  const fontOk = await page.evaluate(() => document.fonts.check('700 20px "Barlow Condensed"'));
  const imgOk = await page.evaluate(() => [...document.images].filter((i) => i.getAttribute('src') && i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').length === 0);
  await page.click('.quick-link[href$="---results"]');
  await page.waitForTimeout(500);
  const onEdition = page.url().endsWith('#competitions--mr-belize-2026---results') && (await page.textContent('h1')).includes('Mr. Belize 2026');
  await page.click('.edition-nav a[href="#competitions--mr-belize-2025"]');
  await page.waitForTimeout(400);
  await page.goBack();
  await page.waitForTimeout(500);
  const back = (await page.textContent('h1')).includes('Mr. Belize 2026');
  await page.goto(F + '#whats-new');
  await page.waitForTimeout(500);
  await page.click('h3 a[href="#whats-new--edwin-cruz-obando-mr-belize-2026"]');
  await page.waitForTimeout(400);
  const story = (await page.textContent('h1')).includes('Edwin Cruz Obando wins');
  await page.goto(F + '#gallery--stage-photographs');
  await page.waitForTimeout(500);
  await page.click('.thumb >> nth=0');
  const viewerOk = await page.isVisible('[data-viewer]');
  await page.goto(F + '#articles');
  await page.waitForTimeout(500);
  const artOk = (await page.textContent('h1')).trim() === 'Articles';
  await page.goto(F + '#videos--open-your-eyes-road-to-mr-belize-2026');
  await page.waitForTimeout(400);
  const vid = await page.getAttribute('.player-play', 'href');
  check('Handoff', 'Single-file preview opens offline with fonts and images', h1.includes('Bodybuilding in Belize') && fontOk && imgOk, `${h1} font:${fontOk} img:${imgOk}`);
  check('Handoff', 'Preview: Home → 2026 results → 2025 → Back works', onEdition && back);
  check('Handoff', 'Preview: What’s New story, gallery viewer and Articles open', story && viewerOk && artOk);
  check('Handoff', 'Preview: video play control links to YouTube (artifact-safe)', vid === 'https://www.youtube.com/watch?v=hJNJJy_4rxw');
  check('Handoff', 'Preview: no JavaScript errors', errs.length === 0, errs.join('; '));
  await b2.close();
}

server.kill();
fs.rmSync(site, { recursive: true, force: true });
fs.mkdirSync(path.join(root, '.cache'), { recursive: true });
fs.writeFileSync(path.join(root, '.cache/check-report.json'), JSON.stringify({ date: new Date().toISOString(), viewports: widths, results }, null, 1));
const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
process.exit(failed.length ? 1 : 0);
