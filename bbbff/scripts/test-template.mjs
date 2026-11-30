// Publishing-flow test. Builds into throwaway folders (never dist/):
//  1. a federation article + a draft article  → Articles card, detail page, links; draft excluded
//  2. a What's New update + a draft update    → reaches Home and What's New, one canonical URL, stays out of Articles
//  3. the same update with a corrected title  → both cards (Home and What's New) show the correction
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '.cache/template-test');
const fails = [];
const ok = (cond, msg) => { if (!cond) fails.push(msg); else console.log('  ✓ ' + msg); };
const build = (extra, env = {}) => execFileSync(process.execPath, ['build.mjs', '--out', out, ...extra], { cwd: root, stdio: 'pipe', env: { ...process.env, ...env } });
const read = (p) => fs.readFileSync(path.join(out, p), 'utf8');

// 1. Federation article
build(['--extra-articles', 'test/fixtures/sample-article.json']);
const list = read('articles/index.html');
ok(list.includes('href="/articles/template-test-federation-notice/"'), 'Articles page lists the new article card');
ok(!list.includes('Federation articles will appear here'), 'Empty-state sentence is replaced once an article exists');
const detail = read('articles/template-test-federation-notice/index.html');
ok((detail.match(/<h1/g) || []).length === 1 && detail.includes('Template test: federation notice'), 'Article detail page has one H1 with the exact title');
ok(detail.includes('<h2>Section 1</h2>'), 'Section headings preserved');
ok(detail.includes('href="/articles/"'), 'Article links back to Articles');
ok(detail.includes('Download test file (PNG, 1 KB, v1)'), 'Download shows file type, size and version');
ok(!fs.existsSync(path.join(out, 'articles/template-test-draft')) && !list.includes('template-test-draft'), 'Draft article excluded');

// 2. What's New update (production mode to check canonical URLs)
const env = { SITE_URL: 'https://bbbff.test' };
build(['--production', '--extra-updates', 'test/fixtures/sample-updates.json'], env);
const slug = 'template-test-federation-notice-update';
const homeHtml = read('index.html'), hub = read('whats-new/index.html');
ok(homeHtml.includes(`href="/whats-new/${slug}/"`) && homeHtml.includes('Template test: venue change notice'), 'Published update reaches the homepage What’s New list');
ok(hub.includes(`href="/whats-new/${slug}/"`), 'Published update is listed on What’s New');
ok(hub.indexOf(slug) < hub.indexOf('edwin-cruz-obando-mr-belize-2026'), 'Newest update is listed first');
const story = read(`whats-new/${slug}/index.html`);
const canon = story.match(/<link rel="canonical" href="([^"]+)">/g) || [];
ok(canon.length === 1 && canon[0].includes(`https://bbbff.test/whats-new/${slug}/`), 'Story has exactly one canonical URL');
ok(read('sitemap.xml').split(`/whats-new/${slug}/`).length === 2, 'Story appears once in the sitemap');
ok(story.includes('"@type":"NewsArticle"') && story.includes('"datePublished":"2026-12-01"'), 'Federation notice carries NewsArticle structured data with its publication date');
ok(story.includes('Event date · <time datetime="2027-03-20">'), 'Upcoming event notice shows the event date as well as the publication date');
ok(story.includes('<a href="mailto:bbff.belize@gmail.com">') && story.includes('<a href="/athlete-guide/">Athlete Guide</a>'), 'Inline email and page links render');
ok(!read('articles/index.html').includes(slug), 'Update stays out of Articles');
ok(!fs.existsSync(path.join(out, 'whats-new/template-test-draft-update')) && !hub.includes('template-test-draft-update'), 'Draft update excluded');

// 3. Correct one field and rebuild
const fixed = JSON.parse(fs.readFileSync(path.join(root, 'test/fixtures/sample-updates.json'), 'utf8'));
fixed[0].title = 'Template test: venue change notice (corrected)';
fixed[0].revisedOn = '2026-12-03';
const tmpFix = path.join(root, '.cache/sample-updates-corrected.json');
fs.writeFileSync(tmpFix, JSON.stringify(fixed));
build(['--production', '--extra-updates', tmpFix], env);
ok(read('index.html').includes('venue change notice (corrected)') && read('whats-new/index.html').includes('venue change notice (corrected)'), 'Corrected title reaches both the Home and What’s New cards');
ok(read(`whats-new/${slug}/index.html`).includes('Updated <time datetime="2026-12-03">'), 'Story shows its revision date');

fs.rmSync(out, { recursive: true, force: true });
fs.rmSync(tmpFix, { force: true });
const dist = path.join(root, 'dist');
ok(!fs.existsSync(dist) || !fs.readdirSync(path.join(dist, 'whats-new')).some((f) => f.startsWith('template-test')) && !fs.readdirSync(path.join(dist, 'articles')).some((f) => f.startsWith('template-test')), 'Release build (dist/) contains no test records');
if (fails.length) { console.error('Template test FAILED:\n - ' + fails.join('\n - ')); process.exit(1); }
console.log('Publishing-flow test passed.');
