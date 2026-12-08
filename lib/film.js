// Runs an explainer film: a list of chapters, each its own three.js scene, played as one timeline of beats.
// A beat is one spoken line; its length comes from the voiceover (or an estimate from its words without one).
// Over the scene sits a flat overlay: chapter chip, diagram panel, captions, part title cards and a progress bar.
// Text in the scene is either fully readable or not shown: see guardText below.
//
// Scene contract: FILM.scenes[name] = (ctx, chapter) => ({ scene?, camera?, update(s), post? })
//   ctx = { T, S, film, chapter, part, parts, topics }   S = { THREE, scene, camera, renderer, own, W, H }
//   s   = { b (beat index in chapter), beat, topic, bt (seconds into beat), len, ct (seconds into chapter),
//           rt (film time), chapter (the chapter object from the script), player }
// update(s) must set the whole picture from s alone: no state carried between calls, no Math.random, no clocks.
// post: an atlas post shader ({ fragment, uniforms?, normals? }) the chapter is drawn through; a chapter's `art` replaces it.
(function () {
const FILM = (window.FILM = window.FILM || { scenes: {} });
const W = 1920, H = 1080, F = 'DM Sans';
const LEAD = 0.45, TAIL = 0.75, OPENER = 1.6; // seconds around each line; extra time for a part's title card

// Seconds a beat lasts without a voice: an estimate from its words.
const estimate = say => Math.max(3.5, say.split(/\s+/).length / 2.6 + 1.2);
// A part is a numbered chapter: it has a title, gets a title card and a chapter button "1. Title".
const isPart = ch => !!ch.title;

// Flattens chapters into beats with real start times. voice: { durations: [seconds per line] } or null.
FILM.timeline = (film, voice) => {
  const beats = []; let t = 0, i = 0;
  film.chapters.forEach((ch, c) => {
    ch.start = t;
    ch.beats.forEach((b, k) => {
      const opener = k === 0 && isPart(ch);
      const spoken = voice ? voice.durations[i] : null;
      const lead = LEAD + (opener ? OPENER : 0);
      const len = spoken != null ? Math.max(3.2, lead + spoken + TAIL) : estimate(b.say) + (opener ? OPENER : 0);
      beats.push(Object.assign({ c, k, start: t, len, lead, i, opener }, b));
      t += len; i++;
    });
    ch.end = t;
  });
  return { beats, duration: t };
};
FILM.isPart = isPart;
FILM.parts = film => film.chapters.filter(isPart);

FILM.run = async (canvas, film, opts = {}) => {
  const T = window.THREE;
  await K.loadFonts(film.fonts || ['DM Sans:wght@500;700', 'JetBrains Mono:wght@500']);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const owned = [], own = x => (owned.push(x), x);
  const parts = FILM.parts(film), unit = film.unit || 'Part';

  // ---------- chapters ----------
  const chapters = film.chapters.map((ch, ci) => {
    const part = isPart(ch) ? parts.indexOf(ch) : null;
    const topics = ch.topics || [];
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, W / H, 0.1, 500);
    const S = { THREE: T, scene, camera, renderer, own, W, H };
    const make = FILM.scenes[ch.scene];
    if (!make) throw new Error(`Chapter ${ci + 1}: unknown scene "${ch.scene}". Is its file loaded in player.html?`);
    ch.set = ch.set || {};
    const built = make({ T, S, film, chapter: ch, part, parts, topics }, ch);
    const out = { ch, part, topics, scene: built.scene || scene, camera: built.camera || camera, update: built.update || (() => {}) };
    // an art style from the atlas, or the scene's own post shader (a scene rebuilt from an atlas style that has one)
    if (ch.art || built.post) out.art = FILM.artPass(renderer, out, ch.art || { id: ch.scene, post: built.post, labels: built.labels }, own);
    return out;
  });
  let tl = FILM.timeline(film, opts.voice || null);

  // ---------- overlay ----------
  const hud = new T.Scene(), ortho = new T.OrthographicCamera(0, W, H, 0, -10, 10);
  const plane = (w, h, x, y, z = 0) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    m.position.set(x + w / 2, H - y - h / 2, z); hud.add(m);
    const g = c.getContext('2d');
    return { m, g, w, h, key: null, draw(key, fn) { if (key === this.key) return; this.key = key; g.clearRect(0, 0, w, h); fn(g, w, h); tex.needsUpdate = true; } };
  };
  const solid = (colour, z) => { const m = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0, depthTest: false, toneMapped: false })); m.position.set(W / 2, H / 2, z); hud.add(m); return m; };
  const chip = plane(1100, 84, 40, 30, 1), panel = plane(760, 700, W - 800, 150, 2), caption = plane(1500, 300, 210, H - 350, 3); // tall enough for five lines; the box grows up from the bottom
  const card = plane(W, H, 0, 0, 5), fade = solid('#0b0d12', 6), bar = plane(W, 14, 0, H - 14, 4);
  const accent = film.accent || '#e8743b';
  const head = solid(accent, 4.5); head.scale.set(0.004, 14 / H, 1); head.position.y = 7; head.material.opacity = 1;
  const P = window.PANELS, { rr, txt, wrap } = P;
  const chapterLabel = c => c.part != null ? `${unit} ${c.part + 1} of ${parts.length}  ·  ${c.ch.title}` : c.ch.label || film.title;
  const drawBar = () => bar.draw('bar:' + tl.duration.toFixed(2), (g, w, h) => { film.chapters.forEach((ch, i) => { const x0 = ch.start / tl.duration * w, x1 = ch.end / tl.duration * w; g.fillStyle = i % 2 ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.18)'; g.fillRect(x0 + 1, 3, x1 - x0 - 2, h - 6); }); });

  let showCaptions = opts.captions !== false;
  // ---- text is never shown partly covered ----
  // Each frame, a 3D label fades out as it slides under the diagram panel, the chapter chip, the captions or the frame
  // edge, goes behind a solid object, or collides with a nearer label. It is then either readable or gone. Labels are
  // the K.label meshes (userData.text). Depends only on the frame, so seeking stays exact.
  const hudRects = { chipW: 0, capH: 0 };
  const ray = new T.Raycaster(), V = new T.Vector3(), camPos = new T.Vector3(), clamp01 = x => Math.max(0, Math.min(1, x));
  const shownInScene = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const isOpaque = o => { const ms = Array.isArray(o.material) ? o.material : [o.material]; return ms.some(m => m && m.visible !== false && (!m.transparent || m.opacity > 0.6)); };
  const textOf = sc => sc.userData.textGuard || (sc.userData.textGuard = (() => { const labels = [], others = [], surfaces = []; sc.traverse(o => { if (o.userData.textSurface) surfaces.push(o); if (!o.isMesh) return; (o.userData.text != null && o.userData.w ? labels : others).push(o); }); return { labels, others, surfaces }; })());
  const box3 = new T.Box3();
  const inter = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const guardText = (sc, cam, panelOn) => {
    if (window.FILM_TEXT_GUARD === false) return []; // for checks: see the frame without the guard
    const { labels, others, surfaces } = textOf(sc); if (!labels.length && !surfaces.length) return [];
    sc.updateMatrixWorld(); cam.updateMatrixWorld(); cam.getWorldPosition(camPos);
    const covers = [];
    if (panelOn > 0.01) covers.push({ x0: W - 780, x1: W - 60, y0: 164, y1: 820, k: panelOn });
    if (hudRects.chipW) covers.push({ x0: 44, x1: 44 + hudRects.chipW, y0: 36, y1: 108, k: 1 });
    if (hudRects.capH && caption.m.material.opacity > 0.01) covers.push({ x0: 210, x1: 1710, y0: H - 50 - hudRects.capH, y1: H - 50, k: caption.m.material.opacity });
    const live = [];
    for (const o of labels) {
      if (!shownInScene(o)) continue;
      const s = o.getWorldScale(V); if (Math.min(Math.abs(s.x), Math.abs(s.y)) < 0.05) continue;
      const pd = o.userData.pad || 0, w = o.userData.w / 2 - pd, h = o.userData.h / 2 - pd; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, behind = false;
      for (const [a, b] of [[-w, -h], [w, -h], [w, h], [-w, h]]) { V.set(a, b, 0).applyMatrix4(o.matrixWorld).project(cam); if (V.z > 1 || V.z < -1) behind = true; const x = (V.x + 1) / 2 * W, y = (1 - V.y) / 2 * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (behind) continue; const r = { x0, x1, y0, y1 }, area = Math.max(1, (x1 - x0) * (y1 - y0));
      let vis = 1, why = '';
      vis *= clamp01(1 - (1 - inter(r, { x0: 0, x1: W, y0: 0, y1: H }) / area) * 30); if (vis < 0.5) why = 'edge'; // cut by the frame edge
      for (const c of covers) vis *= clamp01(1 - inter(r, c) / area * 10 * c.k); if (vis < 0.5 && !why) why = 'hud'; // under the HUD
      o.getWorldPosition(V); live.push({ o, r, area, vis, why, d: V.distanceTo(camPos) });
    }
    // behind a solid object: sample the label and cast back towards the camera
    const solids = others.filter(m => shownInScene(m) && isOpaque(m));
    for (const l of live) { if (l.vis <= 0) continue; const w = l.o.userData.w / 2, h = l.o.userData.h / 2; let hid = 0;
      for (const a of [-w * 0.7, 0, w * 0.7]) for (const b of [-h * 0.4, 0, h * 0.4]) { V.set(a, b, 0).applyMatrix4(l.o.matrixWorld); const dir = V.clone().sub(camPos), d = dir.length(); ray.set(camPos, dir.normalize()); ray.far = d - 0.03; if (ray.intersectObjects(solids, false).length) hid++; }
      l.vis *= clamp01(1 - Math.max(0, hid - 1) * 0.6); if (l.vis < 0.5 && !l.why) l.why = 'behind'; }
    // two labels colliding: the nearer one stays
    live.sort((a, b) => a.d - b.d); const kept = [];
    for (const l of live) { if (l.vis <= 0) continue; let worst = 0; for (const k of kept) worst = Math.max(worst, inter(l.r, k.r) / Math.min(l.area, k.area)); l.vis *= clamp01(1 - (worst - 0.06) * 8); if (l.vis < 0.5 && !l.why) l.why = 'overlap'; if (l.vis > 0.5) kept.push(l); }
    // apply for this render only
    FILM.textCovers = covers; labels.forEach(o => { o.userData.vis = -1; }); live.forEach(l => { l.o.userData.vis = l.vis; l.o.userData.why = l.why; l.o.userData.rect = l.r; }); // for checks
    // text surfaces (cards, tiles, screens): fade the whole thing when the frame edge or the HUD would cut it
    const fadeMat = new Map(), want = (m, v) => fadeMat.set(m, Math.min(v, fadeMat.has(m) ? fadeMat.get(m) : 1));
    for (const o of surfaces) {
      if (!shownInScene(o)) { o.userData.vis = 0; continue; }
      box3.setFromObject(o); if (box3.isEmpty()) continue; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, behind = false;
      for (let k = 0; k < 8; k++) { V.set(k & 1 ? box3.max.x : box3.min.x, k & 2 ? box3.max.y : box3.min.y, k & 4 ? box3.max.z : box3.min.z).project(cam); if (V.z > 1 || V.z < -1) behind = true; const x = (V.x + 1) / 2 * W, y = (1 - V.y) / 2 * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const r = { x0, x1, y0, y1 }, area = Math.max(1, (x1 - x0) * (y1 - y0)); let vis = behind ? 1 : clamp01(1 - (1 - inter(r, { x0: 0, x1: W, y0: 0, y1: H }) / area) * 30);
      const edge = vis; if (!behind) for (const c of covers) vis *= clamp01(1 - inter(r, c) / area * 10 * c.k);
      o.userData.vis = vis; o.userData.why = edge < 0.5 ? 'edge' : vis < 0.5 ? 'hud' : ''; o.userData.rect = r;
      if (vis < 0.999) o.traverse(m => { if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => want(x, vis)); });
    }
    for (const l of live) if (l.vis < 0.999) (Array.isArray(l.o.material) ? l.o.material : [l.o.material]).forEach(m => want(m, l.vis));
    // a material compiled as opaque ignores opacity (three.js OPAQUE define): switch it to transparent once, and leave it so
    const undo = []; fadeMat.forEach((v, m) => { undo.push([m, m.opacity]); if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity *= v; });
    return undo;
  };

  const setOverlay = (beat, bt) => {
    const c = chapters[beat.c], chb = c.ch.beats, theme = c.ch.hud || 'light';
    chip.draw('chip:' + beat.c, (g, w, h) => { const label = chapterLabel(c); let px = 30; g.font = `700 ${px}px "${F}"`; while (px > 18 && g.measureText(label).width + 56 > w - 20) g.font = `700 ${--px}px "${F}"`; const tw = Math.min(w - 20, g.measureText(label).width + 56); hudRects.chipW = tw; rr(g, 4, 6, tw, h - 12, (h - 12) / 2, theme === 'dark' ? 'rgba(20,26,36,0.82)' : 'rgba(255,255,255,0.88)'); txt(g, label, 32, h / 2, px, theme === 'dark' ? '#e8edf5' : '#1e1b18', 700); });
    // the diagram panel for this beat, or the last one before it in the chapter
    let spec = null, owner = -1; for (let k = beat.k; k >= 0 && !spec; k--) if (chb[k].panel) { spec = chb[k].panel; owner = k; }
    const ob = owner >= 0 ? chb[owner] : null;
    const topicTitle = ob && ob.topic != null ? c.topics[ob.topic] : null;
    if (spec) panel.draw('panel:' + beat.c + ':' + owner, g => P.draw(g, panel.w, panel.h, spec, { title: topicTitle, kicker: ob.topic != null && c.topics.length > 1 ? `Topic ${ob.topic + 1} of ${c.topics.length}` : null }, theme));
    const since = owner >= 0 ? tl.beats.find(b => b.c === beat.c && b.k === owner) : null;
    const ps = since ? K.prog(S.t - since.start - (since.opener ? since.lead - LEAD : 0), 0, 0.6, 'out') : 0;
    panel.m.visible = !!spec; panel.m.material.opacity = ps; panel.m.position.x = W - 800 + panel.w / 2 + (1 - ps) * 60;
    caption.draw('cap:' + beat.i + ':' + showCaptions, (g, w, h) => { hudRects.capH = 0; if (!showCaptions) return; const ls = wrap(g, beat.say, w - 80, 30, 500); const bh = ls.length * 40 + 28; hudRects.capH = bh; rr(g, 0, h - bh, w, bh, 18, 'rgba(10,12,16,0.72)'); ls.forEach((l, k) => txt(g, l, w / 2, h - bh + 34 + k * 40, 30, '#ffffff', 500, 'center')); });
    caption.m.material.opacity = K.prog(bt, 0.05, 0.3);
    // a part's title card, over its first beat's lead-in
    const cardA = beat.opener ? Math.min(K.prog(bt, 0, 0.35), 1 - K.prog(bt, beat.lead - 0.5, beat.lead - 0.05)) : 0;
    card.m.visible = cardA > 0.001; card.m.material.opacity = cardA;
    if (beat.opener) card.draw('card:' + beat.c, (g, w, h) => { g.fillStyle = 'rgba(12,14,20,0.9)'; g.fillRect(0, 0, w, h); const tls = wrap(g, c.ch.title, 1600, 84, 700), dy = (tls.length - 1) * 96; txt(g, `${unit.toUpperCase()} ${c.part + 1} OF ${parts.length}`, w / 2, h / 2 - 110 - dy / 2, 34, accent, 700, 'center'); tls.forEach((l, k) => txt(g, l, w / 2, h / 2 - 20 - dy / 2 + k * 96, 84, '#ffffff', 700, 'center')); wrap(g, c.ch.desc || '', 1300, 34, 500).forEach((l, k) => txt(g, l, w / 2, h / 2 + 80 + dy / 2 + k * 48, 34, '#c9d1dc', 500, 'center')); });
  };

  const S = {
    renderer, chapters, film, get duration() { return tl.duration; }, get beats() { return tl.beats; }, t: 0,
    setVoice(v) { tl = FILM.timeline(film, v); bar.key = null; drawBar(); },
    setCaptions(on) { showCaptions = on; },
    beatAt(t) { let lo = 0, hi = tl.beats.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (tl.beats[mid].start <= t) lo = mid; else hi = mid - 1; } return tl.beats[lo]; },
    seek(t) {
      t = Math.max(0, Math.min(t, tl.duration - 1e-3)); S.t = t;
      const beat = S.beatAt(t), c = chapters[beat.c], bt = t - beat.start, chStart = film.chapters[beat.c].start;
      const s = { b: beat.k, beat, topic: beat.topic, bt, len: beat.len, ct: t - chStart, rt: t, chapter: c.ch, player: S };
      c.update(s);
      setOverlay(beat, bt);
      // fade through dark at each chapter change
      let f = 0; film.chapters.forEach((ch, i) => { if (i) f = Math.max(f, 1 - Math.abs(t - ch.start) / 0.45); });
      fade.material.opacity = Math.max(0, f); fade.visible = f > 0.001;
      head.position.x = t / tl.duration * W;
      const undo = guardText(c.scene, c.camera, panel.m.visible ? panel.m.material.opacity : 0);
      renderer.setRenderTarget(null); renderer.autoClear = true;
      if (c.art) c.art.render(s); else renderer.render(c.scene, c.camera);
      undo.forEach(([m, o]) => { m.opacity = o; });
      renderer.autoClear = false; renderer.clearDepth(); renderer.render(hud, ortho); renderer.autoClear = true;
    },
    dispose() { owned.forEach(x => x.dispose && x.dispose()); renderer.dispose(); },
  };
  drawBar();
  return S;
};
})();
