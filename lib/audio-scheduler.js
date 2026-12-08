// Plays a score a little at a time. SOUND.live builds every event of a score at once, which for a ten-minute film
// means thousands of oscillators in one go: the browser falls behind and the sound crackles. This collects the score
// once, then hands SOUND.live only the next couple of seconds, every quarter of a second, and drops finished windows.
(function () {
const HORIZON = 2.0, TICK = 250, TAIL = 5; // seconds ahead, ms between top-ups, seconds a window lives after it ends

function collect(scoreFn) {
  const ev = [];
  scoreFn({ play: (name, o = {}) => ev.push(Object.assign({ name }, o)), custom: (fn, o = {}) => ev.push(Object.assign({ fn }, o)), bed: () => {} });
  return ev.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
}

// scoreFn: as for SOUND.live, with times in film seconds. now(): the film time right now. opts.tap: a recorder input.
// opts.rate: playback speed; the score is played on a clock that runs that much faster, so its tempo follows the film.
// Returns stop().
function start(scoreFn, filmNow, opts = {}) {
  const r = opts.rate || 1, now = () => filmNow() / r, live = [];
  const ev = collect(scoreFn).map(e => Object.assign({}, e, { t: (e.t ?? 0) / r }));
  let i = 0, until = now();
  while (i < ev.length && (ev[i].t ?? 0) < until - 0.01) i++; // skip what is already past
  const top = () => {
    const t = now(), to = t + HORIZON, batch = [];
    while (i < ev.length && (ev[i].t ?? 0) < to) batch.push(ev[i++]);
    if (batch.length) {
      const stop = SOUND.live(k => batch.forEach(e => (e.fn ? k.custom(e.fn, e) : k.play(e.name, e))), t, { tap: opts.tap });
      live.push({ stop, end: to + TAIL });
    }
    until = to;
    for (let k = live.length - 1; k >= 0; k--) if (live[k].end < t) { live[k].stop(); live.splice(k, 1); }
  };
  top();
  const timer = setInterval(top, TICK);
  return () => { clearInterval(timer); live.forEach(w => w.stop()); live.length = 0; };
}

// A voice bus with headroom: gain, then a gentle limiter, so voice plus music never clips.
function voiceBus(ctx, dest, gain = 0.7) {
  const g = ctx.createGain(); g.gain.value = gain;
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.15;
  g.connect(lim); lim.connect(dest);
  return { input: g, out: lim, disconnect() { g.disconnect(); lim.disconnect(); } };
}

window.AUDIO_SCHED = { start, voiceBus };
})();
