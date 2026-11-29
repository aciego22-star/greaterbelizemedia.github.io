// Writes deliverables/HANDOFF.md from the content records and the last check report:
// missing assets by route, link status, editorial checks, tested viewports.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const media = read('content/media.json');
const events = read('content/events.json');
const sources = read('content/sources.json');
const settings = read('content/settings.json');
const fed = read('content/federation.json');
const videos = read('content/videos.json');
const reportPath = path.join(root, '.cache/check-report.json');
const report = fs.existsSync(reportPath) ? read('.cache/check-report.json') : null;

const L = [];
L.push('# BBBFF website: handoff notes', '');
L.push(`Generated ${new Date().toISOString().slice(0, 10)} from the content records. Regenerate with \`node scripts/handoff.mjs\`.`, '');
L.push('## Deliverables', '');
L.push('* `deliverables/BBBFF_Board_Preview.html`: single offline file built from the same pages and assets as the deploy. Open it in any browser; navigation uses `#/route/`, so Back works and pages can be bookmarked. External video and social links need internet.');
L.push('* `deliverables/BBBFF_Netlify_Deploy.zip`: static site, `index.html` at the root, `_headers` included, preview mode (noindex). Ready for Netlify Drop once extracted.');
L.push('* Source: `bbbff/` in this repository. Build with `npm run release` (see README).', '');

L.push('## Missing photographs by route', '');
L.push('Every slot below currently shows labelled preview artwork ("Preview artwork · photo pending"). Each is replaced on its own (README: *Replace preview art*).', '');
L.push('| Route | Slot | Photograph to request |', '|---|---|---|');
for (const h of media.heroes.filter((h) => h.status !== 'approved')) L.push(`| \`${h.route}\` | ${h.id} | ${h.request} |`);
for (const a of media.albums) for (const p of a.photos.filter((p) => p.status !== 'approved')) L.push(`| \`/gallery/${a.slug}/\` | ${p.id} | ${p.caption.replace(/ · Photograph pending.*/, '')} |`);
L.push('', 'Also needed: approved executive photographs for `/federation/`, and a high-resolution vector or PNG master of the logo (the supplied PNG was used, with proportions kept).', '');

L.push('## Links and their status', '');
L.push('| Source | URL | Status |', '|---|---|---|');
for (const s of sources) L.push(`| ${s.publisher}: ${s.title} | ${s.url || '(not supplied)'} | ${/^\d{4}-/.test(s.checked) ? 'Opened and read ' + s.checked : s.checked} |`);
L.push(`| Facebook page | ${settings.social.facebook.url} | ${settings.social.facebook.verification} |`);
L.push(`| Messenger | ${settings.social.messenger.url} | ${settings.social.messenger.verification} |`);
for (const v of videos) L.push(`| Video: ${v.title} | ${v.watchUrl} | ${v.flag || 'Linked from the publisher'} |`);
L.push(`| Email | mailto:${settings.email} | As printed on the Facebook page; checked on every page by the test suite |`, '');

L.push('## Editorial checks for the federation', '');
for (const e of events) {
  const items = [...(e.flags || []), ...e.divisions.flatMap((d) => d.results.filter((r) => r.flag).map((r) => `${d.name}: ${r.athlete}. ${r.flag}`))];
  if (items.length) { L.push(`**${e.name}**`, ''); items.forEach((i) => L.push(`* ${i}`)); L.push(''); }
}
L.push('**Federation page**', '');
fed.people.forEach((p) => L.push(`* ${p.name} (${p.role}): ${p.flag}`));
fed.timeline.filter((t) => t.flag).forEach((t) => L.push(`* ${t.year} ${t.title}: ${t.flag}`));
L.push('* Request the board-approved current roster and titles before publishing a board directory.');
L.push('* Request signed results sheets so results can move from “Press-reported” to “Board-confirmed”.');
L.push('* Request approved federation articles and the authenticated constitution / Articles of Association. Until then, Articles shows the empty-state sentence and the two attributed archive cards.');
L.push('* Request current athlete entry instructions, membership and judging guidance for the Athlete Guide.');
L.push('* No upcoming event is announced, so Competitions shows the empty state and points to Mr. Belize 2026 and the email.', '');

L.push('## Source conflicts noted during the build', '');
L.push('* The pre-event interview says “45th” Mr. Belize; the Amandala results report does not mention an edition number.');
L.push('* Amandala (2025) names the organiser “Belize Bodybuilding and Body Fitness Federation”; the Facebook page uses “Belize Body Building & Fitness Federation”.');
L.push('* “George Myvett” (Greater Belize Media, 2026) vs “George Myvette” (Channel 5, 2022).');
L.push('* 2026 Junior Men’s Physique runner-up printed as “Heron Miranda”; a “Herson Miranda” appears in 2018 and 2019 reports.');
L.push('* “Erin Walford” (2025) vs “Erinn Walford” (2018).');
L.push('* The 2021 move to the Marion Jones Sporting Complex could not be found online; a source link is needed before launch.');
L.push('* The IFBB pages (2019 Central American championships, 2022 election) did not load for automated checking; their facts come from search summaries. Confirm the 2019 date (summary says 19 May) and venue.', '');

if (report) {
  const passed = report.results.filter((r) => r.pass).length;
  L.push('## Test record', '');
  L.push(`Last run ${report.date.slice(0, 16).replace('T', ' ')} UTC: **${passed}/${report.results.length} checks passed** against the extracted ZIP and the preview file.`, '');
  L.push(`Viewports: ${report.viewports.map((v) => v.join('×')).join(', ')} (every page checked for horizontal scroll at each).`, '');
  const by = {};
  report.results.forEach((r) => (by[r.area] = by[r.area] || []).push(r));
  for (const [area, rs] of Object.entries(by)) { L.push(`**${area}**`, ''); rs.forEach((r) => L.push(`* ${r.pass ? '✓' : '✗'} ${r.name}${r.pass ? '' : ' (' + r.detail + ')'}`)); L.push(''); }
  L.push('Not covered by automated tests: real-device swipe feel, screen-reader announcement wording, contrast on the final photographs (recheck each once photos replace the preview art), Facebook/WhatsApp share previews (need the public domain; use Facebook’s Sharing Debugger after launch).', '');
}
fs.mkdirSync(path.join(root, 'deliverables'), { recursive: true });
fs.writeFileSync(path.join(root, 'deliverables/HANDOFF.md'), L.join('\n'));
console.log('handoff: wrote deliverables/HANDOFF.md');
