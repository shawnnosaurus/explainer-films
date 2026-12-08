// Starter scenes that suit any topic: overview, board and stack. Copy one as the pattern for a new scene.
// Every frame depends only on the beat and the time into it (s), so seeking is exact.
(function () {
const FILM = window.FILM, { F, into, lerp3, frame, studio, std, shadow, lines, cueAt } = FILM.kit;

// ---------- overview: the film's title over a fan of tiles, one per part ----------
// Cues: 'title' (title only), 'parts' (tiles deal in one by one), 'all' (tiles shown), 'done' (each tile gets a tick).
// set: { bg } background colour.
FILM.scenes.overview = ({ S, film, parts }, ch) => {
  const T = S.THREE;
  studio(S, { bg: ch.set.bg || '#efe7dc', size: 12 });
  const title = new T.Mesh(K.textBlocks(film.title, { font: F, weight: 700, size: 1.3, depth: 0.3 }), std(T, '#2a2420', { roughness: 0.35 }));
  title.geometry.computeBoundingBox(); const tw = title.geometry.boundingBox.max.x - title.geometry.boundingBox.min.x;
  if (tw > 13) title.scale.setScalar(13 / tw); // long titles shrink to fit the frame
  title.position.set(0, 3.1, 0); S.scene.add(shadow(title));
  const n = parts.length, colours = ['#e8743b', '#2c6cb0', '#3f8f5a', '#23716e', '#7a55a8', '#c2453a', '#b7791f'];
  const tiles = parts.map((p, i) => {
    const g = new T.Group(), a = (i - (n - 1) / 2) * Math.min(n <= 5 ? 0.38 : 0.26, 1.75 / Math.max(n, 1)); // more parts sit closer
    g.add(new T.Mesh(new T.BoxGeometry(2.0, 1.3, 0.3), std(T, '#ffffff', { roughness: 0.4 })));
    const num = K.label(String(i + 1), { font: F, weight: 700, px: 90, color: '#ffffff', bg: colours[i % colours.length], radius: 'pill', pad: 0.3, height: 0.42, lit: true }); num.position.set(-0.62, 0.33, 0.16); g.add(num);
    const words = p.title.split(' '), half = Math.ceil(words.length / 2), text = words.length > 3 ? words.slice(0, half).join(' ') + '\n' + words.slice(half).join(' ') : p.title;
    const lab = K.label(text, { font: F, weight: 700, px: 46, color: '#1e1b18', height: 0.17, align: 'left', lit: true }); lab.position.set(-0.85 + lab.userData.w / 2, -0.25, 0.16); if (lab.userData.w > 1.75) lab.scale.setScalar(1.75 / lab.userData.w); g.add(lab);
    const tick = K.label('✓', { font: F, weight: 700, px: 80, color: '#ffffff', bg: '#2f9e5b', radius: 'pill', pad: 0.25, height: 0.34, lit: true }); tick.position.set(0.7, 0.45, 0.2); g.add(tick);
    g.position.set(Math.sin(a) * 9, 0.9, 9 - Math.cos(a) * 9 - 0.5); g.rotation.y = -a; S.scene.add(shadow(g));
    return { g, tick, base: g.position.y };
  });
  const sc = n > 7 ? 7 / n : n <= 5 ? 1.45 : 1; // few parts: bigger tiles
  return {
    update(s) {
      const cue = s.beat.show;
      frame(S.camera, [0, 3.6, 21 - Math.min(s.ct, 20) * 0.08], [0, 1.9, 0], 0);
      tiles.forEach((t, i) => {
        const shown = cue === 'title' ? 0 : cue === 'parts' ? K.prog(s.bt, 0.4 + i * (s.len * 0.75 / n), 0.9 + i * (s.len * 0.75 / n), 'back') : 1;
        t.g.visible = shown > 0.001; t.g.scale.setScalar(Math.max(0.001, shown) * sc); t.g.position.y = t.base + 0.05 * Math.sin(s.rt * 1.3 + i);
        const tk = cue === 'done' ? (s.b === 0 ? K.prog(s.bt, 0.3 + i * 0.25, 0.6 + i * 0.25, 'back') : 1) : 0;
        t.tick.visible = tk > 0.001; t.tick.scale.setScalar(Math.max(0.001, tk));
      });
      title.rotation.y = 0.04 * Math.sin(s.rt * 0.4);
    },
  };
};

// ---------- board: a diagram of tiles and lines on a whiteboard, blueprint or chalkboard ----------
// set: { skin: 'white' | 'blueprint' | 'chalk', nodes: [{ id, label, x, y, w?, h?, colour?, dead? }], edges: [[idA, idB]] }
// The board is 13 x 8.7 units, centred on 0,0. A long label wraps, and its tile grows taller. Cue: { focus: [ids] } zooms to those tiles and dims the rest; no cue shows all.
FILM.scenes.board = ({ S }, ch) => {
  const T = S.THREE, set = ch.set, chalk = set.skin === 'chalk', bp = set.skin === 'blueprint' || chalk;
  const bg = chalk ? '#1b221f' : bp ? '#0d1b30' : '#e9e4dc';
  const C = chalk ? { surf: '#24443a', frame: '#6b4a2e', grid: 'rgba(255,255,255,0.05)', rule: 'rgba(240,236,220,0.35)', tile: '#2f5649', side: '#3d6b5c', ink: '#f3efe2', line: '#f3efe2' }
    : { surf: '#173a6b', frame: '#0f2a52', grid: 'rgba(255,255,255,0.12)', rule: 'rgba(255,255,255,0.6)', tile: '#1e4c8a', side: '#2a5f9e', ink: '#ffffff', line: '#ffffff' };
  studio(S, { bg, preset: chalk ? 'lamp' : bp ? 'night' : 'studio', floor: false, size: 10 });
  if (bp) S.scene.environmentIntensity = chalk ? 1.1 : 0.5;
  const boardTex = K.canvasTex(2048, 1365, (g, r, w, h) => {
    g.fillStyle = bp ? C.surf : '#fbfbf8'; g.fillRect(0, 0, w, h);
    if (chalk) for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(255,255,255,${0.015 + r() * 0.03})`; g.fillRect(r() * w, r() * h, 2 + r() * 40, 1 + r() * 3); } // chalk dust
    g.strokeStyle = bp ? C.grid : 'rgba(40,60,90,0.07)'; g.lineWidth = 2; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    if (bp) { g.strokeStyle = C.rule; g.lineWidth = 6; g.strokeRect(30, 30, w - 60, h - 60); }
  }, 5);
  const board = new T.Mesh(new T.BoxGeometry(13, 8.7, 0.2), [0, 1, 2, 3].map(() => std(T, bp ? C.frame : '#d9d4cc')).concat([std(T, '#ffffff', { map: boardTex, roughness: 0.8 }), std(T, '#999')]));
  board.position.set(0, 0, -0.15); board.receiveShadow = true; S.scene.add(board);
  const byId = {};
  // a tile's label wraps onto more lines before its font gets small, and the tile grows taller when it must
  const mc = document.createElement('canvas').getContext('2d');
  const fit = (label, cw, chh) => { for (let px = 46; px >= 30; px -= 2) { const ls = window.PANELS.wrap(mc, label, cw - 48, px, 700, F); if (ls.length * px * 1.18 <= chh - 36) return { px, ls }; } return null; };
  const tiles = (set.nodes || []).map(nd => {
    const w = nd.w || 2.2; let h = nd.h || 0.95, lay; while (!(lay = fit(nd.label, Math.round(w * 200), Math.round(h * 200))) && h < 3) h += 0.1;
    if (!lay) lay = { px: 30, ls: window.PANELS.wrap(mc, nd.label, w * 200 - 48, 30, 700, F) }; nd.h = h;
    const g = new T.Group(); g.position.set(nd.x, nd.y, 0.1); g.userData.textSurface = true; S.scene.add(g);
    const tex = K.canvasTex(Math.round(w * 200), Math.round(h * 200), (c, r, cw, chh) => {
      c.fillStyle = bp ? C.tile : nd.colour || '#ffffff'; c.beginPath(); c.roundRect(4, 4, cw - 8, chh - 8, 26); c.fill();
      c.strokeStyle = bp ? C.ink : 'rgba(0,0,0,0.25)'; c.lineWidth = bp ? 6 : 3; c.stroke();
      const { px, ls } = lay; c.font = `700 ${px}px "${F}"`;
      c.fillStyle = bp ? C.ink : '#1e1b18'; c.textAlign = 'center'; c.textBaseline = 'middle'; ls.forEach((l, k) => c.fillText(l, cw / 2, chh / 2 + 2 + (k - (ls.length - 1) / 2) * px * 1.18));
      if (nd.dead) { c.strokeStyle = '#ff6b5b'; c.lineWidth = 8; c.beginPath(); c.moveTo(30, chh / 2); c.lineTo(cw - 30, chh / 2); c.stroke(); }
    }, 11);
    const slab = new T.Mesh(new T.BoxGeometry(w, h, 0.14), [0, 1, 2, 3].map(() => std(T, bp ? C.side : '#cfcac2')).concat([new T.MeshStandardMaterial({ map: tex, roughness: 0.6, transparent: true }), std(T, '#888')]));
    g.add(slab); const t = { nd, g, slab }; byId[nd.id] = t; return t;
  });
  const lines = (set.edges || []).map(([a, b]) => {
    if (!byId[a] || !byId[b]) throw new Error(`board edge ${a} - ${b}: no node with that id`);
    const A = byId[a].nd, B = byId[b].nd, len = Math.hypot(B.x - A.x, B.y - A.y);
    const m = new T.Mesh(new T.BoxGeometry(len, 0.05, 0.03), new T.MeshBasicMaterial({ color: bp ? C.line : '#2a2420', transparent: true, opacity: 0.6 }));
    m.position.set((A.x + B.x) / 2, (A.y + B.y) / 2, 0.02); m.rotation.z = Math.atan2(B.y - A.y, B.x - A.x); S.scene.add(m); return { m, a, b };
  });
  const focusOf = cue => (cue && cue.focus) || [];
  const centre = ids => { if (!ids.length) return [0, 0, 25]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; ids.forEach(id => { const n = byId[id].nd, w = (n.w || 2.2) / 2; x0 = Math.min(x0, n.x - w); x1 = Math.max(x1, n.x + w); const hh = (n.h || 0.95) / 2 + 0.12; y0 = Math.min(y0, n.y - hh); y1 = Math.max(y1, n.y + hh); }); const span = Math.max(x1 - x0, (y1 - y0) * 1.6, 3.5); return [(x0 + x1) / 2, (y0 + y1) / 2, Math.min(25, span * 1.95 + 1.5)]; };
  return {
    update(s) {
      const c = cueAt(s), f0 = focusOf(c.prev), f1 = focusOf(c.cur), u = c.u, cam = lerp3(centre(f0), centre(f1), u);
      tiles.forEach(t => { const on = ids => !ids.length || ids.includes(t.nd.id) ? 1 : 0; const k = on(f0) * (1 - u) + on(f1) * u;
        t.g.position.z = 0.1 + 0.3 * k * (f1.length ? 1 : 0); t.slab.material.forEach(m => { m.transparent = true; m.opacity = 0.25 + 0.75 * k; }); });
      lines.forEach(l => { const on = ids => !ids.length || (ids.includes(l.a) && ids.includes(l.b)) ? 1 : 0; l.m.material.opacity = 0.15 + 0.5 * (on(f0) * (1 - u) + on(f1) * u); });
      const sway = 0.15 * Math.sin(s.ct * 0.15);
      frame(S.camera, [cam[0] + 0.8 + sway, cam[1] - 0.8, cam[2]], [cam[0], cam[1], 0]);
    },
  };
};

// ---------- stack: glass layers on a plinth at night, with a glowing packet that travels between them ----------
// set: { layers: ['top layer', ..., 'bottom layer'] }
// Cue: { at: layerIndex } parks the packet on a layer (-1 above the stack); { sweep: [from, to] } moves it across the beat.
FILM.scenes.stack = ({ S }, ch) => {
  const T = S.THREE, layers = ch.set.layers || [], n = layers.length, GAP = 0.62;
  studio(S, { bg: '#0b1220', preset: 'night', floor: '#0e1626', fogNear: 18, fogFar: 40 });
  S.scene.environmentIntensity = 0.6;
  const plinth = new T.Mesh(new T.BoxGeometry(5.2, 0.6, 3.8), std(T, '#1a2333', { metalness: 0.6, roughness: 0.35 })); plinth.position.y = 0.3; S.scene.add(shadow(plinth));
  // a taller stack is seen from further away, so its labels grow; the fog keeps its look at the longer distance
  const zoom = Math.pow(Math.max(1, (n * GAP + 2) / (6 * GAP + 2)), 0.85), lh = 0.2 * Math.min(zoom, 1.2);
  S.scene.fog.near *= zoom * zoom; S.scene.fog.far *= zoom * zoom;
  const sheets = layers.map((name, i) => {
    const y = 1.2 + (n - 1 - i) * GAP, g = new T.Group(); g.position.y = y; S.scene.add(g);
    const glass = new T.Mesh(new T.BoxGeometry(4.4, 0.05, 3.0), new T.MeshStandardMaterial({ color: '#7fd6ff', transparent: true, opacity: 0.12, roughness: 0.1, metalness: 0.2, depthWrite: false })); g.add(glass);
    const edge = new T.LineSegments(new T.EdgesGeometry(glass.geometry), new T.LineBasicMaterial({ color: '#6fe3ff', transparent: true, opacity: 0.55 })); g.add(edge);
    const lab = K.label(zoom > 1 ? name : lines(name, 32), { font: F, weight: 700, px: 52, color: '#cfe9ff', height: lh, align: 'right' }); lab.position.set(-2.4 - lab.userData.w / 2, 0.02, 1.5); g.add(lab);
    return { g, glass, edge, lab, y };
  });
  const packet = new T.Mesh(new T.SphereGeometry(0.16, 24, 16), new T.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false })); S.scene.add(packet);
  packet.add(new T.PointLight('#ffb347', 6, 5, 1.5));
  const top = 1.2 + n * GAP + 0.4;
  const where = (cue, bt, len) => { if (!cue || (cue.at == null && !cue.sweep)) return top; if (cue.sweep) { const [a, b] = cue.sweep, p = K.prog(bt, 0.3, len - 0.5, 'inOut'); return 1.2 + (n - 1 - (a + (b - a) * p)) * GAP + 0.18; } return cue.at < 0 ? top : 1.2 + (n - 1 - cue.at) * GAP + 0.18; };
  const active = (cue, bt, len) => { if (!cue) return -1; if (cue.sweep) { const [a, b] = cue.sweep; return Math.round(a + (b - a) * K.prog(bt, 0.3, len - 0.5, 'inOut')); } return cue.at ?? -1; };
  return {
    update(s) {
      const chb = s.chapter.beats, prev = s.b > 0 ? chb[s.b - 1].show : null, cur = s.beat.show, u = into(s.bt, 0.9);
      const yPrev = where(prev, 99, 99), yCur = where(cur, s.bt, s.len), y = cur && cur.sweep ? yCur : yPrev + (yCur - yPrev) * u;
      packet.position.set(0, y + 0.04 * Math.sin(s.rt * 4), 0.2);
      const act = active(cur, s.bt, s.len);
      sheets.forEach((sh, i) => { const on = i === act ? 1 : 0; sh.glass.material.opacity = 0.1 + 0.25 * on; sh.edge.material.color.set(on ? '#ffd27a' : '#6fe3ff'); sh.edge.material.opacity = 0.45 + 0.5 * on; sh.lab.material.color.set(on ? '#ffd27a' : '#cfe9ff'); sh.g.position.x = on * 0.25; });
      // taller stacks: the camera backs off and looks at the middle (six layers or fewer frame as before)
      const k = zoom, ly = Math.max(3.6, 1.2 + n * GAP / 2 + 0.54);
      frame(S.camera, [-0.6 + 7.1 * k, ly + (3.4 + Math.sin(s.ct * 0.1) * 0.2) * k, 15.5 * k], [-0.6, ly, 0]);
    },
  };
};
})();
