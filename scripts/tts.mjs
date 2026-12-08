// Text-to-speech adapters shared by voice.mjs and voice-samples.mjs. A film's `voice` picks one:
//
//   { engine: 'say', voice: 'Daniel', rate: 185 }            macOS built-in voices. Drafts only (see voice.md).
//   { engine: 'voicestudio', profile: 'My voice', seed: 7 }   VoiceStudio saved voice, through its CLI
//   { engine: 'voicestudio', model: 'mlx-audio', preset: 'bf_emma', speed: 1 }   (Kokoro)
//   { engine: 'voicestudio', model: 'omnivoice', instruct: 'female, middle-aged, british accent', seed: 7 }
//                                                            VoiceStudio engine preset or voice design, through its local API
//   { engine: 'command', command: ['piper', '--model', 'voice.onnx', '--output_file', '{out}'], input: 'stdin' }
//                                                            any local CLI that writes a WAV; {text} and {out} are filled in,
//                                                            and input: 'stdin' sends the text on standard input
//   { engine: 'http', url: 'http://127.0.0.1:5000/tts', fields: { text: '{text}', voice: 'x' } }
//                                                            any local server that takes a multipart form and returns a WAV
//
// Optional on any voice: check: 'voicestudio' | { command: ['whisper-cli', '{file}'] } (a speech-to-text command
// that prints the words; its last line is used). With a check, each sentence is compared with what was heard.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const VS_BIN = process.env.VOICESTUDIO || path.join(process.env.HOME || '', '.local/bin/voicestudio');
const VS_URL = process.env.VOICESTUDIO_URL || 'http://127.0.0.1:3900';
const fill = (s, vars) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

// Writes `text` spoken by `voice` to the WAV file `out`. seed is used by engines that take one.
export async function synth(voice, text, out, seed = voice.seed) {
  const e = voice.engine;
  if (e === 'say') {
    if (process.platform !== 'darwin') throw new Error('engine "say" needs macOS. Pick another engine in the film\'s voice.');
    execFileSync('say', [...(voice.voice ? ['-v', voice.voice] : []), ...(voice.rate ? ['-r', String(voice.rate)] : []), '-o', out, '--file-format=WAVE', '--data-format=LEI16@24000', text]);
    return;
  }
  if (e === 'voicestudio' && voice.profile) {
    const extra = [].concat(voice.speed ? ['--speed', String(voice.speed)] : [], seed != null ? ['--seed', String(seed)] : []);
    execFileSync(VS_BIN, ['speak', '--voice', voice.profile, '--language', voice.language || 'English', ...extra, '-o', out, '--overwrite', text], { stdio: ['ignore', 'ignore', 'inherit'] });
    return;
  }
  if (e === 'voicestudio') {
    const form = new FormData();
    form.set('text', text); form.set('language', voice.language || 'English'); form.set('engine', voice.model || 'kittentts');
    if (voice.preset) form.set('preset_voice', voice.preset);
    if (voice.instruct) form.set('instruct', voice.instruct);
    if (seed != null) form.set('seed', String(seed));
    if (voice.speed) form.set('speed', String(voice.speed));
    const res = await fetch(VS_URL + '/generate', { method: 'POST', body: form });
    if (!res.ok) throw new Error(`VoiceStudio ${res.status}: ${(await res.text()).slice(0, 300)}`);
    fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    return;
  }
  if (e === 'command') {
    const vars = { text, out, seed: seed ?? '' }, [bin, ...args] = voice.command.map(a => fill(a, vars));
    execFileSync(bin, args, { input: voice.input === 'stdin' ? text : undefined, stdio: [voice.input === 'stdin' ? 'pipe' : 'ignore', 'ignore', 'inherit'] });
    if (!fs.existsSync(out)) throw new Error(`The command did not write ${out}. Check that it uses {out} for its output file.`);
    return;
  }
  if (e === 'http') {
    const form = new FormData(), vars = { text, seed: seed ?? '' };
    Object.entries(voice.fields || { text: '{text}' }).forEach(([k, v]) => form.set(k, fill(v, vars)));
    const res = await fetch(voice.url, { method: 'POST', body: form });
    if (!res.ok) throw new Error(`${voice.url} said ${res.status}: ${(await res.text()).slice(0, 300)}`);
    fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    return;
  }
  throw new Error(`Unknown voice engine "${e}". Use say, voicestudio, command or http.`);
}

// Engines that give a different take for a different seed, so a weak sentence is worth voicing again.
export const reseeds = voice => voice.engine === 'voicestudio' || (voice.engine === 'command' && voice.command.some(a => a.includes('{seed}')));

// The speech-to-text check for this voice, or null. VoiceStudio voices are checked with VoiceStudio by default.
export function checker(voice) {
  const c = voice.check ?? (voice.engine === 'voicestudio' ? 'voicestudio' : null);
  if (!c || c === 'none') return null;
  if (c === 'voicestudio') return f => execFileSync(VS_BIN, ['transcribe', f], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n').pop();
  return f => { const [bin, ...args] = c.command.map(a => fill(a, { file: f })); return execFileSync(bin, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n').pop(); };
}

// A short readable name for the voice, stored in the manifest and shown in the player.
export const label = v => [v.engine, v.profile || v.model, v.preset || v.voice || v.instruct || (v.command && path.basename(v.command[0])) || v.url, v.seed != null ? '#' + v.seed : '', v.speed ? '@' + v.speed : v.rate ? '@' + v.rate : ''].filter(Boolean).join(':').replace(/:([#@])/g, '$1');

// ---------- WAV ----------
export const wavParts = f => {
  const b = fs.readFileSync(f); let off = 12, fmt = null, data = null;
  if (b.toString('ascii', 0, 4) !== 'RIFF') throw new Error(`${f} is not a WAV file. The engine must write WAV.`);
  while (off + 8 <= b.length) { const tag = b.toString('ascii', off, off + 4), size = b.readUInt32LE(off + 4); if (tag === 'fmt ') fmt = b.subarray(off + 8, off + 8 + size); if (tag === 'data') data = b.subarray(off + 8, off + 8 + Math.min(size, b.length - off - 8)); off += 8 + size + (size % 2); }
  if (!fmt || !data) throw new Error(`${f}: no fmt or data chunk`);
  return { fmt, data, rate: fmt.readUInt32LE(4), block: fmt.readUInt16LE(12), bits: fmt.readUInt16LE(14) };
};
export const wavSeconds = f => { const p = wavParts(f); return p.data.length / (p.rate * p.block); };
export const writeWav = (fmt, data, out) => {
  const head = Buffer.alloc(12 + 8 + fmt.length + 8); head.write('RIFF', 0); head.writeUInt32LE(4 + 8 + fmt.length + 8 + data.length, 4); head.write('WAVE', 8);
  head.write('fmt ', 12); head.writeUInt32LE(fmt.length, 16); fmt.copy(head, 20); head.write('data', 20 + fmt.length); head.writeUInt32LE(data.length, 24 + fmt.length);
  fs.writeFileSync(out, Buffer.concat([head, data]));
};
// Joins WAV files of the same format with `gap` seconds of silence between them.
export const wavJoin = (files, out, gap) => {
  const parts = files.map(wavParts), { fmt, rate, block } = parts[0], silence = Buffer.alloc(Math.round(rate * gap) * block);
  if (parts.some(p => p.rate !== rate || p.block !== block)) throw new Error('The takes have different sample formats, so they cannot be joined.');
  writeWav(fmt, Buffer.concat(parts.flatMap((p, i) => (i ? [silence, p.data] : [p.data]))), out);
};
// Cuts everything before the first pause between `from` and 4.5 s. Some cloned voices start by repeating the end of
// their reference clip; the caller keeps the cut only if it matches the text better. 16-bit PCM only.
export const trimLead = (f, to, from = 0.6) => {
  const { fmt, data, rate, block, bits } = wavParts(f); if (bits !== 16) return false;
  const win = Math.round(rate * 0.02), n = Math.floor(data.length / block / win);
  const loud = i => { let m = 0; for (let k = i * win; k < (i + 1) * win; k++) m = Math.max(m, Math.abs(data.readInt16LE(k * block))); return m; };
  for (let i = Math.round(from / 0.02), run = 0; i < Math.min(n, 225); i++) { run = loud(i) < 500 ? run + 1 : 0; if (run >= 9) { writeWav(fmt, data.subarray((i - 2) * win * block), to); return true; } }
  return false;
};

// ---------- comparing words ----------
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const spell = n => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ONES[n % 10] : '')); // "7" and "seven" match
const norm = s => s.toLowerCase().replace(/\b(\d{1,2})\b/g, (m, d) => spell(+d)).replace(/[^a-z0-9]/g, '');
const lev = (a, b) => { let prev = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[b.length]; };
// 1 when the heard words match the text exactly (ignoring case, punctuation and small numbers written as words).
export const similar = (a, b) => { a = norm(a); b = norm(b); return a.length ? 1 - lev(a, b) / Math.max(a.length, b.length) : 1; };
