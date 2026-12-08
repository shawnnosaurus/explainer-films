// Background music for the explainer films, made only from oscillators (no noise, so no hiss).
// Each chapter is its own section: its own key and four-chord progression, its own instruments and a short melody
// drawn from a seed, so ten minutes never settle into one loop. Inside a chapter the parts come in a few bars at a
// time and drop out for a breath every so often. At each chapter change the section fades out, and a slow pad in the
// next key swells across the cut so the two join instead of stopping dead.
(function () {
const BPM = 96, BEAT = 60 / BPM, BAR = BEAT * 4;
const FADE_IN = 3.5, FADE_OUT = 5.0, SWELL = 2.4; // seconds
const mtof = m => 440 * 2 ** ((m - 69) / 12);
let LIMIT = Infinity; // audio-clock time no note may ring past (the end of its chapter), set around each event

function tone(ctx, out, { type = 'sine', f, when, a = 0.006, d = 0.6, peak, lp = null, detune = 0 }) {
  if (peak <= 0.00011) return;
  if (when + a + d > LIMIT) { d = Math.max(0.08, LIMIT - when - a); if (a > d) a = d / 2; }
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(peak, when + a); g.gain.exponentialRampToValueAtTime(0.0001, when + a + d);
  let n = o; if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
  n.connect(g); g.connect(out); o.start(when); o.stop(when + a + d + 0.05);
}

// Chords as midi notes around middle C; the first note is the root, dropped for the bass.
const CH = {
  Fmaj7: [53, 57, 60, 64], Dm9: [50, 57, 60, 64], Bbmaj7: [46, 57, 62, 65], Csus: [48, 55, 60, 65],
  Dmaj7: [50, 57, 61, 66], Bm7: [47, 57, 62, 66], Gmaj7: [43, 59, 62, 66], A: [45, 57, 61, 64],
  Ebmaj7: [51, 55, 58, 62], Cm7: [48, 55, 58, 63], Abmaj7: [44, 56, 60, 63], Bb: [46, 58, 62, 65],
  Em9: [52, 59, 62, 66], Cmaj7: [48, 55, 59, 64], D: [50, 57, 62, 66],
  Am9: [45, 59, 60, 64], G: [43, 59, 62, 67], Gm9: [43, 57, 62, 65], F: [41, 57, 60, 65],
  Am7: [45, 55, 60, 64], Fmaj9: [41, 57, 60, 64, 67], C: [48, 55, 60, 64],
};
// One section per chapter, in order; a film with more chapters wraps round.
const SECTIONS = [
  { prog: ['Fmaj7', 'Dm9', 'Bbmaj7', 'Csus'], scale: [65, 67, 69, 72, 74], tex: 'pad' },
  { prog: ['Dmaj7', 'Bm7', 'Gmaj7', 'A'], scale: [62, 64, 66, 69, 71], tex: 'keys' },
  { prog: ['Ebmaj7', 'Cm7', 'Abmaj7', 'Bb'], scale: [63, 65, 67, 70, 72], tex: 'pluck' },
  { prog: ['Gmaj7', 'Em9', 'Cmaj7', 'D'], scale: [67, 69, 71, 74, 76], tex: 'walk' },
  { prog: ['Am9', 'Fmaj7', 'Cmaj7', 'G'], scale: [64, 67, 69, 72, 76], tex: 'keys' },
  { prog: ['Bbmaj7', 'Gm9', 'Ebmaj7', 'F'], scale: [65, 67, 70, 72, 74], tex: 'pluck' },
  { prog: ['Cmaj7', 'Am7', 'Fmaj9', 'G'], scale: [67, 69, 72, 74, 76], tex: 'pad' },
  { prog: ['Dm9', 'Bbmaj7', 'Fmaj7', 'Csus'], scale: [62, 65, 67, 69, 72], tex: 'walk' },
];

// small seeded random, so the music is the same on every play
const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// k: the score builder (see AUDIO_SCHED / SOUND.live). chapters: [{ start, end }] in film seconds. level: overall gain.
window.FILM_MUSIC = (k, chapters, level = 0.6) => {
  const last = chapters.length - 1;
  chapters.forEach((chap, ci) => {
    // every note of this chapter stops ringing just after the chapter ends
    const stopAt = ci === last ? Infinity : chap.end + 0.15;
    const play = (t, gain, fn) => { if (gain > 0.0005) k.custom((ctx, out, when, g) => { LIMIT = when + (stopAt - t); try { fn(ctx, out, when, g); } finally { LIMIT = Infinity; } }, { t, gain, music: true }); };
    const outro = ci === last && ci > 0;
    const sec = outro ? { prog: ['Fmaj9'], scale: [65, 69, 72, 76, 79], tex: 'pad' } : SECTIONS[ci % SECTIONS.length];
    const { start, end } = chap, len = end - start, r = rng(1000 + ci * 77);
    // fade in at the start, out before the end (the last chapter rings on)
    const env = t => Math.max(0, Math.min(1, (t - start) / FADE_IN, outro ? 1 : (end - t) / FADE_OUT));
    // a four-bar melody for this chapter: a note on some eighths, from the section's scale
    const motif = Array.from({ length: 32 }, (_, e) => (r() < (e % 4 === 0 ? 0.55 : 0.18) ? sec.scale[Math.floor(r() * sec.scale.length)] : null));
    const bars = Math.ceil(len / BAR);
    for (let b = 0; b < bars; b++) {
      const t0 = start + b * BAR; if (t0 >= end - 0.2) break;
      const chord = CH[sec.prog[b % sec.prog.length]], bass = chord[0] - 12;
      // arrangement: bars 0-1 pad only, then rhythm, then melody; every 12th bar on is a breath with the rhythm out
      const rhythm = b >= 2 && !(b % 12 >= 9) && !outro, melody = b >= 4 && b % 12 < 8 && !outro;
      const at = t => level * env(t);
      // pad: a slow chord each bar, slightly detuned pairs for warmth
      chord.slice(1).forEach(m => play(t0, at(t0) * 0.55, (ctx, out, when, g) => { tone(ctx, out, { f: mtof(m), when, a: 0.9, d: BAR * 1.1, peak: g * 0.035, detune: -4 }); tone(ctx, out, { f: mtof(m), when, a: 0.9, d: BAR * 1.1, peak: g * 0.035, detune: 4 }); }));
      // bass on beat one (and beat three in the walking section)
      play(t0, at(t0), (ctx, out, when, g) => tone(ctx, out, { type: 'triangle', f: mtof(bass), when, a: 0.02, d: BEAT * 1.8, peak: g * 0.28, lp: 300 }));
      if (sec.tex === 'walk' && rhythm) [1, 2, 3].forEach(q => { const m = bass + [0, 4, 7, 9, 7][q + (b % 2)]; play(t0 + q * BEAT, at(t0 + q * BEAT), (ctx, out, when, g) => tone(ctx, out, { type: 'triangle', f: mtof(m), when, a: 0.02, d: BEAT * 0.8, peak: g * 0.2, lp: 320 })); });
      if (rhythm) {
        if (sec.tex === 'keys') [0, 2].forEach(q => chord.slice(1).forEach(m => play(t0 + q * BEAT, at(t0 + q * BEAT), (ctx, out, when, g) => { tone(ctx, out, { f: mtof(m + 12), when, d: 1.0, peak: g * 0.06 }); tone(ctx, out, { f: mtof(m + 24), when, d: 0.35, peak: g * 0.012 }); })));
        if (sec.tex === 'pluck') for (let e = 0; e < 8; e++) { const m = chord[1 + ((e * 2 + (b % 2)) % (chord.length - 1))] + 12; const t = t0 + e * BEAT / 2; play(t, at(t), (ctx, out, when, g) => tone(ctx, out, { type: 'triangle', f: mtof(m), when, d: 0.28, peak: g * (e % 2 ? 0.03 : 0.045), lp: 2400 })); }
        if (sec.tex === 'walk' || sec.tex === 'pad') [1, 3].forEach(q => { const t = t0 + q * BEAT + BEAT / 2; chord.slice(2).forEach(m => play(t, at(t), (ctx, out, when, g) => tone(ctx, out, { f: mtof(m + 12), when, d: 0.4, peak: g * 0.03 }))); });
      }
      if (melody) for (let e = 0; e < 8; e++) { const m = motif[(b % 4) * 8 + e]; if (m == null) continue; const t = t0 + e * BEAT / 2;
        play(t, at(t), (ctx, out, when, g) => { tone(ctx, out, { f: mtof(m + 12), when, d: 0.7, peak: g * 0.05 }); tone(ctx, out, { f: mtof(m + 12) * 3, when, d: 0.12, peak: g * 0.006 }); }); }
    }
    // the swell into this chapter: its first chord fades up across the cut while the last section fades out
    if (ci > 0) { const first = CH[sec.prog[0]]; first.slice(1).forEach((m, i) => play(start - SWELL * 0.6 + i * 0.05, level * 0.8, (ctx, out, when, g) => tone(ctx, out, { f: mtof(m), when, a: SWELL, d: BAR * 1.2, peak: g * 0.04 }))); }
    // the ending: a held chord, a low bass and a rising sparkle
    if (outro) {
      play(start + 0.2, level, (ctx, out, when, g) => tone(ctx, out, { type: 'triangle', f: mtof(29), when, a: 0.05, d: 3.5, peak: g * 0.35, lp: 300 }));
      const tEnd = Math.max(start, end - 4.5);
      CH.Fmaj9.forEach((m, i) => play(tEnd + i * 0.03, level, (ctx, out, when, g) => tone(ctx, out, { f: mtof(m + 12), when, a: 0.4, d: 4.0, peak: g * 0.07 })));
      [65, 69, 72, 76, 79, 84].forEach((m, i) => play(tEnd + 0.5 + i * 0.09, level, (ctx, out, when, g) => tone(ctx, out, { f: mtof(m + 12), when, d: 0.9, peak: g * 0.045 })));
    }
  });
};
})();
