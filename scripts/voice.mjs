#!/usr/bin/env node
// Voices a film, one clip per beat, with the engine in the film's `voice` (see scripts/tts.mjs).
// Usage: node scripts/voice.mjs <film-id> [--force | --redo-weak]
// Writes voice/<film-id>/NNN.wav and manifest.json. A line whose text and voice have not changed is kept.
// The voice reads each line through FILM_PRONOUNCE (in the film file); captions keep the normal spelling.
// With a speech-to-text check, each sentence is voiced on its own, compared with what was heard, voiced again
// with another seed while it does not match (engines that take a seed), and the best takes are joined.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { synth, reseeds, checker, label, wavSeconds, wavJoin, trimLead, similar } from './tts.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [id, flag] = process.argv.slice(2);
if (!id) { console.error('Usage: node scripts/voice.mjs <film-id> [--force | --redo-weak]'); process.exit(1); }
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'films', `${id}.js`), 'utf8'), ctx);
const film = ctx.window.FILMS[id], rules = ctx.window.FILM_PRONOUNCE || [];
if (!film.voice) { console.error(`films/${id}.js has no voice. Add one (see .claude/skills/explainer-film/voice.md).`); process.exit(1); }
const voice = film.voice, check = checker(voice), name = label(voice);
// Code names like UserService.Api or NotFoundException read better split into words.
const speakable = s => rules.reduce((t, [re, to]) => t.replace(re, to), s).replace(/(\w)\.(?=[A-Z])/g, '$1 ').replace(/([a-z])([A-Z])/g, '$1 $2');

const GOOD = 0.85, TRIES = reseeds(voice) ? 4 : 1, PAUSE = 0.22;
const sentencesOf = t => t.split(/(?<=[.!?:;])\s+/).reduce((out, p) => { const last = out[out.length - 1]; if (last && (p.split(' ').length < 4 || last.split(' ').length < 4)) out[out.length - 1] = last + ' ' + p; else out.push(p); return out; }, []);
const seedAt = a => (voice.seed ?? 7) + a * 13;

async function voiceLine(text, out) {
  if (!check) { await synth(voice, text, out); return null; } // no check: the whole line in one take
  const takes = []; let worst = 1;
  for (const [k, part] of sentencesOf(text).entries()) {
    let best = null;
    for (let a = 0; a < TRIES; a++) {
      const f = `${out}.s${k}.t${a}.wav`; await synth(voice, part, f, seedAt(a));
      const heard = check(f), score = similar(part, heard);
      if (!best || score > best.score) { if (best) fs.unlinkSync(best.f); best = { f, score, heard }; } else fs.unlinkSync(f);
      if (score >= GOOD) break;
      const cutF = `${f}.cut.wav`; // a stray syllable before the sentence: cut at the first pause and keep it if it reads better
      if (best.f === f && trimLead(f, cutF)) { const h2 = check(cutF), s2 = similar(part, h2); if (s2 > best.score) { fs.renameSync(cutF, f); best.score = s2; best.heard = h2; } else fs.unlinkSync(cutF); if (best.score >= GOOD) break; }
    }
    takes.push(best.f); worst = Math.min(worst, best.score);
    if (best.score < GOOD) console.log(`\n   weak ${best.score.toFixed(2)}: ${part}\n   heard: ${best.heard}`);
  }
  wavJoin(takes, out, PAUSE); takes.forEach(f => fs.unlinkSync(f));
  return +worst.toFixed(3);
}

const beats = film.chapters.flatMap(c => c.beats);
const outDir = path.join(root, 'voice', id); fs.mkdirSync(outDir, { recursive: true });
const manPath = path.join(outDir, 'manifest.json');
const old = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : { lines: [] };
const byHash = new Map(old.lines.map(l => [l.hash, l]));
const lines = [];
for (const [i, b] of beats.entries()) {
  const text = speakable(b.say), file = `${String(i).padStart(3, '0')}.wav`, full = path.join(outDir, file);
  const hash = crypto.createHash('sha1').update(name + '|' + (check ? 'checked' : 'plain') + '\n' + text).digest('hex').slice(0, 12);
  const prev = byHash.get(hash), redo = flag === '--redo-weak' && prev && (prev.score ?? 1) < GOOD;
  if (flag !== '--force' && !redo && prev && fs.existsSync(path.join(outDir, prev.file))) {
    if (prev.file !== file) fs.copyFileSync(path.join(outDir, prev.file), full);
    lines.push(Object.assign({}, prev, { file })); continue;
  }
  process.stdout.write(`${file} `);
  const score = await voiceLine(text, full), duration = +wavSeconds(full).toFixed(3);
  console.log(`${duration} s${score != null ? `, match ${score}` : ''}`);
  lines.push({ file, text, hash, duration, score });
}
// clips left over from a longer script
for (const f of fs.readdirSync(outDir)) if (/^\d{3}\.wav$/.test(f) && +f.slice(0, 3) >= lines.length) fs.unlinkSync(path.join(outDir, f));
fs.writeFileSync(manPath, JSON.stringify({ film: id, voice: name, lines }, null, 2) + '\n');
const weak = lines.filter(l => l.score != null && l.score < GOOD).length;
console.log(`Wrote voice/${id}/manifest.json: ${lines.length} lines, ${(lines.reduce((a, l) => a + l.duration, 0) / 60).toFixed(1)} min of speech${check ? `, ${weak} weak` : ', not checked (no speech-to-text check set)'}.`);
