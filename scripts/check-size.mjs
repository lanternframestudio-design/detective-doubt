// First load = index.html, the entry chunk, everything it imports statically, and its CSS.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'));
const seen = new Set(['index.html']);
const visit = (key) => {
  const m = manifest[key];
  if (!m || seen.has(m.file)) return;
  seen.add(m.file);
  (m.css ?? []).forEach((c) => seen.add(c));
  (m.imports ?? []).forEach(visit);
};
visit('index.html');
let total = 0;
for (const f of seen) {
  const size = gzipSync(readFileSync('dist/' + f)).length;
  total += size;
  console.log(`${(size / 1024).toFixed(1).padStart(7)} KB  ${f}`);
}
console.log(`First load: ${(total / 1024).toFixed(1)} KB gzip (limit 250)`);
if (total > 250 * 1024) process.exit(1);
