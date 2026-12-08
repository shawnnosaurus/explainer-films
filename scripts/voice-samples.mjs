#!/usr/bin/env node
// Voices one passage with several candidate voices and writes a page to compare them by ear.
// Usage: node scripts/voice-samples.mjs voice-samples/<set>.json
// The JSON: { "brief": "who the film is for and how it should sound", "text": "a passage from the film",
//   "candidates": [{ "name": "uk-male-calm", "voice": { ...as in a film... }, "note": "why this one" }] }
// Writes voice-samples/<set>/<name>.wav and voice-samples/<set>/index.html (open it through the local server).
// Each sample is checked with speech-to-text (the voice's own check, or VoiceStudio's when it is running; "check": "none"
// in the JSON turns this off), and the page shows what was heard and how closely it matches the passage.
// A candidate that fails (engine not installed, model not downloaded) is listed with its error, and the rest still run.
import fs from 'node:fs';
import path from 'node:path';
import { synth, label, wavSeconds, checker, similar } from './tts.mjs';

const file = process.argv[2];
if (!file) { console.error('Usage: node scripts/voice-samples.mjs voice-samples/<set>.json'); process.exit(1); }
const set = JSON.parse(fs.readFileSync(file, 'utf8')), dir = path.join(path.dirname(file), path.basename(file, '.json'));
fs.mkdirSync(dir, { recursive: true });
const check = v => { if (set.check === 'none') return null; try { return checker(v) || checker({ engine: 'voicestudio' }); } catch { return null; } };
const snippet = v => `voice: ${JSON.stringify(v).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'").replace(/,/g, ', ')},`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rows = [];
for (const c of set.candidates) {
  const out = path.join(dir, `${c.name}.wav`);
  process.stdout.write(`${c.name} `);
  try {
    await synth(c.voice, set.text, out); const s = wavSeconds(out), row = { c, ok: true, s };
    const hear = check(c.voice);
    if (hear) try { row.heard = hear(out); row.score = similar(set.text, row.heard); } catch { /* no speech-to-text: show the sample without it */ }
    console.log(`${s.toFixed(1)} s${row.score != null ? `, heard ${Math.round(row.score * 100)}%` : ''}`); rows.push(row);
  }
  catch (e) { console.log('failed: ' + e.message.split('\n')[0]); rows.push({ c, ok: false, err: e.message.split('\n')[0] }); }
}
const card = ({ c, ok, s, err, heard, score }, i) => {
  return `<article class="c">
  <header><span class="num">${i + 1}</span><h2>${esc(c.name)}</h2></header>
  <div class="m"><code>${esc(label(c.voice))}</code>${ok ? ` · ${s.toFixed(1)} s` : ''}</div>
  ${c.note ? `<p>${esc(c.note)}</p>` : ''}
  ${ok ? `<audio controls preload="none" src="${esc(c.name)}.wav"></audio>
  ${heard != null ? `<div class="h"><span class="sc ${score >= 0.9 ? 'ok' : score >= 0.8 ? 'draft' : 'no'}">${Math.round(score * 100)}% match</span> Heard: <q>${esc(heard)}</q></div>` : ''}
  <div class="use"><button data-v="${esc(snippet(c.voice))}">Use this voice</button><code>${esc(snippet(c.voice))}</code></div>` : `<div class="err">Not voiced: ${esc(err)}</div>`}
</article>`;
};
const html = `<!doctype html><html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Voice samples: ${esc(path.basename(dir))}</title>
<link rel="icon" href="../../favicon.ico" sizes="any">
<style>
body{font:15px/1.55 system-ui,sans-serif;max-width:980px;margin:32px auto;padding:0 18px;background:#14161b;color:#eef1f5}
h1{margin:0 0 4px;font-size:26px}.lead{color:#a3acb9;margin:0 0 20px}
.brief,.text{background:#1b1f27;border:1px solid #333a46;border-radius:10px;padding:12px 16px;margin:10px 0}
.k{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#a78bfa;font-weight:700;margin-bottom:2px}
.c{background:#1f232b;border:1px solid #333a46;border-radius:10px;padding:14px 16px;margin:14px 0}
.c header{display:flex;align-items:center;gap:10px}.c h2{font-size:17px;margin:0;flex:1}
.num{width:26px;height:26px;border-radius:50%;background:#5b3fd1;display:grid;place-items:center;font-weight:700;font-size:13px}
.sc{font-size:12px;font-weight:700;border-radius:99px;padding:2px 10px}.ok{background:#14532d;color:#86efac}.draft{background:#4a3a12;color:#fcd34d}.no{background:#4c1d1d;color:#fca5a5}
.m{color:#a3acb9;font-size:13px;margin:6px 0}.c p{margin:6px 0}code{color:#ffb37a;font-size:12.5px}audio{width:100%;margin:8px 0 4px}
.h{color:#cdd3dc;font-size:13.5px;margin:4px 0}.h .sc{margin-right:6px}q{color:#eef1f5}
.use{display:flex;align-items:center;gap:10px;margin-top:8px;flex-wrap:wrap}
button{background:#ff8a3d;color:#1a1208;border:0;border-radius:6px;padding:6px 12px;font-weight:700;cursor:pointer}button.done{background:#86efac}
.err{color:#f87171}footer{color:#7d8694;font-size:13px;margin:26px 0}
</style>
<h1>Voice samples</h1>
<p class="lead">The same passage in each candidate voice. Listen, tell the agent which you like and why, and it narrows down from there. "Use this voice" copies the setting for the film's script.</p>
${set.brief ? `<div class="brief"><div class="k">Voice brief</div>${esc(set.brief)}</div>` : ''}
<div class="text"><div class="k">Passage</div>${esc(set.text)}</div>
${rows.map(card).join('\n')}
<footer>Made by scripts/voice-samples.mjs from ${esc(path.basename(file))}. The match is speech-to-text against the passage: a low score points at a stutter, a dropped word or a garbled name.</footer>
<script>document.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; navigator.clipboard.writeText(b.dataset.v).then(() => { b.textContent = 'Copied'; b.classList.add('done'); setTimeout(() => { b.textContent = 'Use this voice'; b.classList.remove('done'); }, 1600); }); });</script>
</html>
`;
fs.writeFileSync(path.join(dir, 'index.html'), html);
console.log(`Wrote ${path.join(dir, 'index.html')}`);
