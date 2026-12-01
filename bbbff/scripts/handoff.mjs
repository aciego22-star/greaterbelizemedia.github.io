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
const updates = read('content/whats-new.json');
const reportPath = path.join(root, '.cache/check-report.json');
const report = fs.existsSync(reportPath) ? read('.cache/check-report.json') : null;

const L = [];
L.push('# BBBFF website: handoff notes', '');
L.push(`Generated ${new Date().toISOString().slice(0, 10)} from the content records. Regenerate with \`node scripts/handoff.mjs\`.`, '');
L.push('## Deliverables', '');
L.push('* `deliverables/BBBFF_Board_Preview.html`: single offline file built from the same pages and assets as the deploy. Open it in any browser; navigation uses `#/route/`, so Back works and pages can be bookmarked. External video and social links need internet.');
L.push('* `deliverables/BBBFF_Netlify_Deploy.zip`: static site, `index.html` at the root, `_headers` included, preview mode (noindex). Ready for Netlify Drop once extracted.');
L.push('* Source: `bbbff/` in this repository. Build with `npm run release` (see README).', '');

L.push('## Photographs supplied on 30 November', '');
L.push('Identities below come from Austere on 30 November (Edwin Cruz Obando’s photo arrived separately). Everyone else is described only by bib number and pose until the federation confirms names. All are marked “Photo · credit to confirm” in the preview until photographer credit and usage approval arrive.', '');
L.push('| Route | Slot | Caption used | Original |', '|---|---|---|---|');
for (const h of media.heroes.filter((h) => h.status === 'supplied' || h.status === 'approved')) L.push(`| \`${h.route}\` | ${h.id} | ${h.caption || ''} | \`${h.original || ''}\` |`);
for (const a of media.albums) for (const p of a.photos.filter((p) => p.status === 'supplied' || p.status === 'approved')) L.push(`| \`/gallery/${a.slug}/\` | ${p.id} | ${p.caption} | \`${p.original || ''}\` |`);
L.push('', 'Notes on the supplied files:', '');
L.push('* The podium photo of Randy Hyde came as a portrait only. Its desktop frame shows the complete photo on a tonal backdrop (no pixels of the photo altered). Its edition is not yet known (Randy won in 2024 and 2025).');
L.push('* The supplied desktop versions of no. 30 and no. 56 contain visibly extended or smeared backgrounds at the sides; ask for the original landscape frames if they exist.');
L.push('* The purple-drape and no. 35 photos were supplied at 1672×941 / 941×1672 and are upscaled about 15% for the 1920 and 1080 slots.');
L.push('* Inner-page fit: no. 35 (Competitions), no. 56 backstage (Athlete Guide), purple drape (Photo Gallery) and no. 30 (album opener) are used because they are real Belizean stage photos, but the brief’s directions for those pages (wide auditorium view, rehearsal with a coach, archival prints) are still worth requesting.');
L.push('* Spartan Classic album: two photos and two phone videos (0:57 and 0:12, converted to MP4) were added on 30 November. The event date is not known, so the album sorts by the date it was added; set `eventDate` once confirmed. Slide 04 always follows the newest competition album.');
L.push('* Edwin Cruz Obando (no. 19, identified by Austere): home slide 01 and the album. The desktop frame trims plain curtain from both sides and sits on a tonal backdrop so the headline clears him and the trophy.');
for (const h of media.heroes.filter((h) => h.integrityFlag)) L.push(`* **Check before public use (${h.id}):** ${h.integrityFlag}`);
L.push('');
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

L.push('## What’s New stories', '');
for (const u of updates) L.push(`* \`/whats-new/${u.slug}/\`: ${u.title} (${u.category}). Source: ${u.sourceCredit}${u.sourceNote ? ' ' + u.sourceNote : ''}`);
L.push('', '* The Amandala 2026 report is by William Ysaguirre (byline confirmed 30 November). The page header also shows a site author field (“Jaden Flowers”); the story credits the article byline.');
L.push('* Interview story: every point was checked against Greater Belize Media’s write-up of the 14 September 2026 Open Your Eyes episode. One sentence was adjusted to match it: Daland Jones “spoke about the need for more physical activity among younger and older Belizeans alike” (the brief’s “making physical activity part of everyday life” is not in the source).');
L.push('* 2013 welterweights: The Guardian’s report is preserved in BelizeNews.com’s roundup for 1–10 November 2013 (https://www.belizenews.com/131110.html), in the Guardian section dated 8 November. All names in the brief match it. The federation’s Facebook post permalink is still to be confirmed; the photo of that lineup has not been supplied.');
L.push('* Publication dates: all three show 30 November 2026 (the build date). Change `publishedOn` if the live site goes up on another day.');
L.push('* Naming: the brief asks for “What’s New with BBBF” (three Bs) as the page title, while the federation abbreviation elsewhere is BBBFF. The site follows the brief; confirm which the board prefers.', '');
L.push('## Archives (added 1 December)', '');
L.push('* `/archives/` features the supplied Joseph Obispo film (2:05, 1280×720, published unaltered, streaming-optimised). Its audio is music only: automatic transcription and voice detection found no speech, so no captions file is needed. The page notes “music soundtrack and no narration”. The footage is left undated.');
L.push('* Poster: the film’s own title card (“The Great Joseph Obispo, Mr. Belize 1989”), at 1 second.');
L.push('* **Check before public use (home slide 05):** the two Obispo photographs have a crisp, modern finish and a different setting from the period film (same pink trunks and bib 30), which suggests they were generated or heavily retouched from the footage. Confirm they are an approved likeness, or use a still from the film instead.');
L.push('* Clayton Greenidge profile: the brief says he won the up-to-80 kg class at the 2021 Central American and Caribbean Championships. Breaking Belize News (14 Aug 2021) confirms masters gold but only says he was *due* to compete at 80 kg, and the IFBB results page blocks automated reading. That sentence was left out; restore it once the official result is confirmed.');
L.push('* Rigo Vellos: “started training at sixteen” matches The San Pedro Sun (“working out since the age of 16”); the brief said “lifting”. Both sources say he took the top prize/title in Mérida; “overall Revolution Cup title” follows News 5 (“top prize and title”).');
L.push('* Gilroy Nembhard: News 5 says “six athletes”; Ramirez second and Sutherland third are as reported. Cricel Castillo and Randy Hyde details match their sources word for word.');
L.push('* Portraits: each profile shows initials until a photo is added in `content/archives.json → greats[].portrait` (image, alt, credit are separate from the biography).');
L.push('* Preview sizes: the downloadable preview embeds all video (30 MB, works offline). The artifact keeps the videos as separate files beside the page.', '');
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
