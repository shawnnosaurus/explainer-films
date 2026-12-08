#!/usr/bin/env node
// Downloads Google Fonts into fonts/ so films and exports make no font requests at play time.
// Usage: node scripts/fetch-fonts.mjs "DM Sans:wght@500;700" "JetBrains Mono:wght@500" ...
//        node scripts/fetch-fonts.mjs --film <id>     (every font the film lists in `fonts`)
// Writes fonts/<family>-<weight>-<subset>.woff2 and updates fonts/fonts.json. Only the latin and latin-ext subsets
// are kept. Google Fonts are under the SIL Open Font Licence (or Apache 2.0); check each family's licence page.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), dir = path.join(root, 'fonts');
let specs = process.argv.slice(2);
if (specs[0] === '--film') {
  const id = specs[1], ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'films', `${id}.js`), 'utf8'), ctx);
  specs = ctx.window.FILMS[id].fonts || ['DM Sans:wght@500;700', 'JetBrains Mono:wght@500'];
}
if (!specs.length) { console.error('Usage: node scripts/fetch-fonts.mjs "Family:wght@500;700" ... | --film <id>'); process.exit(1); }
fs.mkdirSync(dir, { recursive: true });
const jsonPath = path.join(dir, 'fonts.json');
const map = fs.existsSync(jsonPath) ? JSON.parse(fs.readFileSync(jsonPath, 'utf8')) : {};
// A desktop browser user agent, so the CSS lists woff2 files.
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
for (const spec of specs) {
  const fam = spec.split(':')[0];
  const url = 'https://fonts.googleapis.com/css2?family=' + spec.replace(/ /g, '+') + '&display=block';
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) { console.error(`${fam}: Google Fonts said ${res.status}. Check the family name and weights.`); process.exitCode = 1; continue; }
  const css = await res.text(), faces = [];
  for (const m of css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*{([^}]*)}/g)) {
    const [, subset, body] = m; if (!['latin', 'latin-ext'].includes(subset)) continue;
    const weight = (body.match(/font-weight:\s*([^;]+);/) || [])[1].trim(), style = (body.match(/font-style:\s*([^;]+);/) || [])[1].trim();
    const src = (body.match(/url\(([^)]+)\)/) || [])[1], range = (body.match(/unicode-range:\s*([^;]+);/) || [])[1];
    const file = `${fam.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${weight}${style === 'italic' ? 'i' : ''}-${subset}.woff2`;
    fs.writeFileSync(path.join(dir, file), Buffer.from(await (await fetch(src)).arrayBuffer()));
    faces.push({ weight, style, file, unicodeRange: range && range.trim() });
  }
  const keep = (map[fam] || []).filter(f => !faces.some(n => n.file === f.file));
  map[fam] = keep.concat(faces);
  console.log(`${fam}: ${faces.length} files`);
}
fs.writeFileSync(jsonPath, JSON.stringify(map, null, 2) + '\n');
