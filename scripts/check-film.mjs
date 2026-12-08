#!/usr/bin/env node
// Checks a film script without a browser: scenes, parts, topics, panels, art styles, fonts and the voiceover.
// Usage: node scripts/check-film.mjs <film-id>     Exit code 1 when there are errors; warnings do not fail.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), id = process.argv[2];
if (!id) { console.error('Usage: node scripts/check-film.mjs <film-id>'); process.exit(1); }
const errors = [], warns = [], err = s => errors.push(s), warn = s => warns.push(s);
const ctx = { window: { FILM: { scenes: {} } }, console }; ctx.window.window = ctx.window; vm.createContext(ctx);
const run = f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
run('lib/scene-kit.js'); run('scenes/index.js');
for (const f of ctx.window.SCENE_FILES) { try { run('scenes/' + f); } catch (e) { err(`scenes/${f} does not load: ${e.message}`); } }
run(`films/${id}.js`);
const film = ctx.window.FILMS && ctx.window.FILMS[id], rules = ctx.window.FILM_PRONOUNCE || [];
if (!film) { console.error(`films/${id}.js does not set FILMS['${id}']`); process.exit(1); }
const scenes = Object.keys(ctx.window.FILM.scenes), PANELS = ['code', 'points', 'flow', 'compare', 'badges', 'stack'];

if (!film.title) err('film has no title');
if (!film.voice) warn('film has no voice: it plays with estimated timing until one is set and voiced');
let beats = 0, secs = 0;
film.chapters.forEach((ch, c) => {
  const at = `chapter ${c} (${ch.title || ch.label || ch.scene})`;
  if (!scenes.includes(ch.scene)) err(`${at}: scene "${ch.scene}" is not registered. Known: ${scenes.join(', ')}. Add its file to scenes/index.js.`);
  if (!ch.title && !ch.label) warn(`${at}: an unnumbered chapter with no label shows the film title in its chip`);
  if (ch.title && !ch.desc) warn(`${at}: a part with no desc has an empty line on its title card`);
  if (ch.art && !fs.existsSync(path.join(root, 'vendor/atlas/art', ch.art + '.js'))) err(`${at}: art style "${ch.art}" is not in vendor/atlas/art/`);
  if (!ch.beats || !ch.beats.length) { err(`${at}: no beats`); return; }
  ch.beats.forEach((b, k) => {
    const bt = `${at}, beat ${k}`; beats++;
    if (!b.say || !b.say.trim()) err(`${bt}: no say`);
    else { const words = b.say.split(/\s+/).length; secs += Math.max(3.5, words / 2.6 + 1.2); if (words > 48) warn(`${bt}: ${words} words; split it, the caption runs to four lines`); if (/[\u2013\u2014]/.test(b.say)) warn(`${bt}: dash character in the line; voices read it unevenly`); }
    if (b.topic != null && !(ch.topics && b.topic < ch.topics.length)) err(`${bt}: topic ${b.topic}, but the chapter has ${(ch.topics || []).length} topics`);
    if (b.panel && !PANELS.includes(b.panel.kind)) err(`${bt}: panel kind "${b.panel.kind}"; use ${PANELS.join(', ')}`);
    if (b.panel && ['points', 'flow', 'badges', 'stack', 'code'].includes(b.panel.kind) && !(b.panel.items || b.panel.lines)) err(`${bt}: a ${b.panel.kind} panel needs ${b.panel.kind === 'code' ? 'lines' : 'items'}`);
    if (b.panel && b.panel.kind === 'compare' && !(b.panel.left && b.panel.right)) err(`${bt}: a compare panel needs left and right`);
  });
});

// fonts
const local = fs.existsSync(path.join(root, 'fonts/fonts.json')) ? JSON.parse(fs.readFileSync(path.join(root, 'fonts/fonts.json'), 'utf8')) : {};
for (const spec of film.fonts || ['DM Sans:wght@500;700', 'JetBrains Mono:wght@500']) { const fam = spec.split(':')[0]; if (!local[fam]) warn(`font "${fam}" is not in fonts/, so it loads from Google Fonts. Run: node scripts/fetch-fonts.mjs --film ${id}`); }

// voiceover
const man = path.join(root, 'voice', id, 'manifest.json');
if (film.voice && fs.existsSync(man)) {
  const m = JSON.parse(fs.readFileSync(man, 'utf8')), all = film.chapters.flatMap(c => c.beats);
  if (m.lines.length !== beats) err(`voiceover has ${m.lines.length} lines, the film ${beats} beats. Run: node scripts/voice.mjs ${id}`);
  else {
    const speakable = s => rules.reduce((t, [re, to]) => t.replace(re, to), s).replace(/(\w)\.(?=[A-Z])/g, '$1 ').replace(/([a-z])([A-Z])/g, '$1 $2');
    const stale = all.filter((b, i) => m.lines[i].text !== speakable(b.say)).length;
    if (stale) err(`${stale} voiced lines no longer match the script. Run: node scripts/voice.mjs ${id}`);
    const weak = m.lines.filter(l => l.score != null && l.score < 0.85).length;
    if (weak) warn(`${weak} voiced lines scored below 0.85 on the speech-to-text check. Listen to them, or run: node scripts/voice.mjs ${id} --redo-weak`);
    secs = m.lines.reduce((a, l, i) => a + Math.max(3.2, 0.45 + (all[i] && film.chapters.find(c => c.beats[0] === all[i] && c.title) ? 1.6 : 0) + l.duration + 0.75), 0);
  }
} else if (film.voice) warn(`not voiced yet. Run: node scripts/voice.mjs ${id}`);

const parts = film.chapters.filter(c => c.title).length;
console.log(`${film.title}: ${film.chapters.length} chapters (${parts} parts), ${beats} beats, about ${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, '0')}`);
warns.forEach(w => console.log('  warning: ' + w));
errors.forEach(e => console.log('  ERROR: ' + e));
if (!errors.length) console.log(warns.length ? 'OK, with warnings.' : 'OK.');
process.exitCode = errors.length ? 1 : 0;
