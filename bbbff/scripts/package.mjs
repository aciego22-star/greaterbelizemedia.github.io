// Packages dist/ as deliverables/BBBFF_Netlify_Deploy.zip with index.html at the archive root.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const zip = path.join(root, 'deliverables/BBBFF_Netlify_Deploy.zip');
if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error('Run the build first.'); process.exit(1); }
fs.mkdirSync(path.dirname(zip), { recursive: true });
fs.rmSync(zip, { force: true });
execFileSync('zip', ['-r', '-X', '-q', zip, '.', '-x', '.*', '-x', '*/.*'], { cwd: dist });
const listing = execFileSync('unzip', ['-Z1', zip]).toString().split('\n').filter(Boolean);
if (!listing.includes('index.html') || !listing.includes('_headers')) { console.error('ZIP is missing index.html or _headers at its root'); process.exit(1); }
console.log(`package: ${listing.length} entries → ${path.relative(root, zip)} (${(fs.statSync(zip).size / 1024 / 1024).toFixed(2)} MB)`);
