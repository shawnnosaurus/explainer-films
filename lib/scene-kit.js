// Helpers shared by every film scene. Load after vendor/atlas/kit/stage.js (window.K) and lib/panels.js.
// Scene files read them as: const { frame, studio, std, tag, cueAt, amount, camTo, pop } = FILM.kit;
(function () {
const FILM = (window.FILM = window.FILM || { scenes: {} });
const P = window.PANELS;
const F = 'DM Sans', FM = 'JetBrains Mono';
const ease = p => p * p * (3 - 2 * p);
const into = (bt, d = 1.2) => ease(K.clamp(bt / d)); // progress into a beat's change, over its first d seconds
const lerp3 = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);

// Aims the camera so that `look` sits left of centre: the diagram panel covers the right of the frame.
// shift 0 centres it; 0.2 (the default) puts it at about a third of the width.
const frame = (cam, pos, look, shift = 0.2) => {
  const d = Math.hypot(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]), off = shift * d * 0.954;
  cam.position.set(pos[0] + off, pos[1], pos[2]); cam.lookAt(look[0] + off, look[1], look[2]);
};

// Background, fog, lights (K.lights preset) and an optional floor. Returns the lights.
const studio = (S, o) => {
  const T = S.THREE, sc = S.scene;
  sc.background = new T.Color(o.bg); sc.fog = new T.Fog(o.bg, o.fogNear ?? 22, o.fogFar ?? 60);
  const L = K.lights(S, o.preset || 'studio', { size: o.size || 9, target: o.target || [0, 0, 0] });
  if (o.floor !== false) { const fl = new T.Mesh(new T.PlaneGeometry(120, 120), new T.MeshStandardMaterial({ color: o.floor || o.bg, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl); }
  return L;
};
const std = (T, c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o));
const shadow = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
// Breaks text into lines of about n characters, at spaces.
const lines = (text, n = 28) => { const out = []; let l = ''; for (const w of String(text).split(' ')) { if (l && (l + ' ' + w).length > n) { out.push(l); l = w; } else l = l ? l + ' ' + w : w; } if (l) out.push(l); return out.join('\n'); };
// A pill label that stays readable: K.label with the film's font. Text over 40 characters wraps onto lines.
const tag = (text, o = {}) => K.label(!/\n/.test(text) && String(text).length > 40 ? lines(text, 30) : text, Object.assign({ font: F, weight: 700, px: 56, color: '#1e1b18', bg: '#ffffff', radius: 'pill', pad: 0.4, height: 0.26, lit: true }, o));

// ---------- cues ----------
// The previous and current beat's `show` cue, and the blend between them over the start of the beat.
// first: this beat starts a new cue (the cue changed, or it is the chapter's first beat).
const cueAt = (s, d = 1.2) => {
  const chb = s.chapter.beats;
  return { prev: s.b > 0 ? chb[s.b - 1].show : s.beat.show, cur: s.beat.show, u: into(s.bt, d), first: s.b === 0 || chb[s.b - 1].show !== s.beat.show };
};
// How much a cue (a value, a list of values or a test function) applies now, blended from the previous beat.
const amount = (c, test) => { const t = x => (typeof test === 'function' ? test(x) : [].concat(test).includes(x)) ? 1 : 0; return t(c.prev) * (1 - c.u) + t(c.cur) * c.u; };
// poses: { cueName: [cameraPos, lookAt], _: default }. Glides from the previous cue's pose to the current one, then holds.
const camTo = (S, poses, c) => { const a = poses[c.prev] || poses._, b = poses[c.cur] || poses._; frame(S.camera, lerp3(a[0], b[0], c.u), lerp3(a[1], b[1], c.u)); };

// ---------- objects ----------
const fade = (g, k) => { g.visible = k > 0.01; g.traverse(m => { if (!m.material) return; [].concat(m.material).forEach(mt => { if (mt.userData.o0 == null) mt.userData.o0 = mt.opacity; mt.transparent = true; mt.opacity = mt.userData.o0 * k; }); }); };
const pop = (g, k) => { g.visible = k > 0.01; g.scale.setScalar(Math.max(0.001, k)); };
const rod = (T, a, b, r = 0.03, colour = '#2a2420') => {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), m = new T.Mesh(new T.CylinderGeometry(r, r, A.distanceTo(B), 10), std(T, colour));
  m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m;
};
// A slab with a drawn face: draw(g, w, h) paints the front in canvas pixels. It is a text surface: the player fades
// it out rather than show it cut by the frame edge, the panel, the chip or the captions.
const slab = (T, w, h, draw, o = {}) => {
  const res = o.res || 220, tex = K.canvasTex(Math.round(w * res), Math.round(h * res), (g, r, cw, chh) => draw(g, cw, chh));
  const side = std(T, o.side || '#cfd6df'), face = o.basic ? new T.MeshBasicMaterial({ map: tex, toneMapped: false }) : new T.MeshStandardMaterial({ map: tex, roughness: o.rough ?? 0.6 });
  const m = new T.Mesh(new T.BoxGeometry(w, h, o.depth ?? 0.08), [side, side.clone(), side.clone(), side.clone(), face, side.clone()]); m.userData.textSurface = true; return m;
};
// A dark code card: monospaced, with // comments dimmed.
const codeDraw = (lines, o = {}) => (g, w, h) => {
  P.rr(g, 2, 2, w - 4, h - 4, 26, o.bg || '#1b2230');
  let top = 56;
  if (o.head) { P.rr(g, 2, 2, w - 4, 70, 26, o.accent || '#59c3ff'); g.fillStyle = o.accent || '#59c3ff'; g.fillRect(2, 40, w - 4, 32); P.txt(g, o.head, 30, 38, 32, '#0f141c', 700, 'left', FM); top = 120; }
  let px = o.px || 34; g.font = `500 ${px}px "${FM}"`; while (px > 18 && lines.some(l => g.measureText(l).width > w - 56)) g.font = `500 ${--px}px "${FM}"`;
  g.textBaseline = 'middle'; g.textAlign = 'left';
  lines.forEach((l, i) => { const c = l.indexOf('//'), a = c >= 0 ? l.slice(0, c) : l, b = c >= 0 ? l.slice(c) : ''; const y = top + i * px * 1.55;
    g.fillStyle = o.ink || '#d6deeb'; g.fillText(a, 28, y); if (b) { g.fillStyle = '#7f8ea3'; g.fillText(b, 28 + g.measureText(a).width, y); } });
};
const codeCard = (T, w, h, lines, o = {}) => slab(T, w, h, codeDraw(lines, o), { side: o.side || '#2a3344', depth: 0.1, basic: o.basic });
const sphere = (T, r, c, o = {}) => new T.Mesh(new T.SphereGeometry(r, 28, 18), std(T, c, Object.assign({ roughness: 0.35 }, o)));
const glowMat = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
// A point along a polyline at progress p (0 to 1).
const along = (pts, p) => { const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, p * n)), i = Math.floor(f), u = f - i; return lerp3(pts[i], pts[i + 1], u); };

FILM.kit = { F, FM, ease, into, lerp3, frame, studio, std, shadow, lines, tag, cueAt, amount, camTo, fade, pop, rod, slab, codeDraw, codeCard, sphere, glowMat, along };
})();
