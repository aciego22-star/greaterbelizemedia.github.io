// Content-template test: builds into a throwaway folder with one extra published article and one draft,
// then checks the card, detail page and links appear and the draft is excluded. Nothing is written to dist/.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '.cache/template-test');
execFileSync(process.execPath, ['build.mjs', '--out', out, '--extra-articles', 'test/fixtures/sample-article.json'], { cwd: root, stdio: 'pipe' });
const read = (p) => fs.readFileSync(path.join(out, p), 'utf8');
const fails = [];
const ok = (cond, msg) => { if (!cond) fails.push(msg); else console.log('  ✓ ' + msg); };

const list = read('articles/index.html');
ok(list.includes('href="/articles/template-test-federation-notice/"'), 'Articles page lists the new article card');
ok(!list.includes('Federation articles will appear here'), 'Empty-state sentence is replaced once an article exists');
ok(fs.existsSync(path.join(out, 'articles/template-test-federation-notice/index.html')), 'Detail page generated at /articles/<slug>/');
const detail = read('articles/template-test-federation-notice/index.html');
ok((detail.match(/<h1/g) || []).length === 1 && detail.includes('Template test: federation notice'), 'Detail page has one H1 with the exact title');
ok(detail.includes('<h2>Section 1</h2>'), 'Section headings preserved');
ok(detail.includes('href="/articles/"'), 'Detail page links back to Articles');
ok(detail.includes('Download test file (PNG, 1 KB, v1)'), 'Download shows file type, size and version');
ok(detail.includes('href="/competitions/mr-belize-2026/"'), 'Detail page links its related edition');
ok(!fs.existsSync(path.join(out, 'articles/template-test-draft')), 'Draft article excluded from the build');
ok(!list.includes('template-test-draft'), 'Draft article not listed');
fs.rmSync(out, { recursive: true, force: true });
const dist = path.join(root, 'dist/articles');
ok(!fs.existsSync(dist) || !fs.readdirSync(dist).some((f) => f.startsWith('template-test')), 'Release build (dist/) contains no test records');
if (fails.length) { console.error('Template test FAILED:\n - ' + fails.join('\n - ')); process.exit(1); }
console.log('Template test passed.');
