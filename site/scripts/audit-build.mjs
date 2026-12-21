// Audit the complete generated site for private material before any publication.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.join(process.cwd(), 'dist');
const forbiddenExt = /\.(heic|heif|sqlite3?|db|mpo|mov|mp4|txt|log|plist|ocr)$/i;
const patterns = [
  [/icloud\.com\/(photos|sharedalbum)|sharedstreams|ckdatabasews|icloud-content\.com|cvws\.icloud/i, 'Apple album or media URL'],
  [/min-lille-kogebog-private/i, 'private directory name'],
  [/\/Users\/[a-z0-9_-]+\//i, 'local file path'],
  [/IMG_\d{3,}|\.HEIC\b/i, 'source photo filename'],
  [/"(asset|master_id|sha256|album|capture|gps|latitude|longitude|original_name)"\s*:/i, 'private metadata key'],
  [/SYNTETISK TESTDATA|is_synthetic_fixture":\s*true/i, 'synthetic fixture content'],
  [/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, 'email address'],
];
const allowEmail = /@(fontsource|example)\./i;
let findings = 0, files = 0;
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    files++;
    const rel = path.relative(dist, p);
    if (forbiddenExt.test(e.name)) { findings++; console.error(`forbidden file type: ${rel}`); continue; }
    if (!/\.(html|js|json|css|xml|svg|webmanifest|txt)$/i.test(e.name)) continue;
    const text = fs.readFileSync(p, 'utf8');
    for (const [re, label] of patterns) {
      const m = text.match(re);
      if (m && !(label === 'email address' && allowEmail.test(m[0]))) { findings++; console.error(`${label}: ${rel}`); }
    }
  }
}
if (!fs.existsSync(dist)) { console.error('dist/ not found'); process.exit(2); }
walk(dist);
console.log(`audited ${files} files, ${findings} findings`);
process.exit(findings ? 1 : 0);
