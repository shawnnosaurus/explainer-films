// screens: app or web screens standing in clear glass blocks on an oak table, in a bright warm room.
// Adapted from the atlas style "Floating Screens" (vendor/atlas/styles/floating-screens.js) as the worked example of
// turning an atlas style into a film scene: the room, glass, light and manner of motion are kept; the bakery screens
// are replaced by cards drawn from the script, and the style's timeline is replaced by the beat's `show` cue.
//
// set: { cards: [{ head, kind, items, accent? }] }, one card per idea, left to right. Kinds:
//   lines: items are short text lines        code:  items are code lines (// comments dim)
//   tree:  items are [depth, label] rows      boxes: items are [x, y, w, h, label] in 0..1 card units
//   page:  a finished web page; items (optional) are its headline and paragraph lines
// Cue: a card index (the camera glides there, the card slides forward and a tap ripple marks it), 'all' (a wide
// shot of every card) or { card, tap: [x, y] } with the tap point in 0..1 card units.
(function () {
const FILM = window.FILM, { F, FM, lerp3, frame, std: stdT, cueAt } = FILM.kit, P = window.PANELS;

const PX_W = 600, PX_H = 1120, CW = 2.4, CH = CW * PX_H / PX_W, GAP = 3.6;
const DRAW = {
  lines(g, c) { let y = 250; c.items.forEach(s => { g.fillStyle = c.accent; g.beginPath(); g.arc(50, y, 9, 0, 7); g.fill(); P.wrap(g, s, PX_W - 120, 34, 500).forEach(l => { P.txt(g, l, 76, y, 34, '#1e1b18', 500); y += 46; }); y += 26; }); },
  code(g, c) { P.rr(g, 30, 190, PX_W - 60, PX_H - 260, 26, '#1b2230'); let px = 30; g.font = `500 ${px}px "${FM}"`; while (px > 16 && c.items.some(l => g.measureText(l).width > PX_W - 120)) g.font = `500 ${--px}px "${FM}"`;
    c.items.forEach((l, i) => { const k = l.indexOf('//'), a = k >= 0 ? l.slice(0, k) : l, b = k >= 0 ? l.slice(k) : ''; const y = 250 + i * px * 1.6; P.txt(g, a, 60, y, px, '#d6deeb', 500, 'left', FM); if (b) P.txt(g, b, 60 + g.measureText(a).width, y, px, '#7f8ea3', 500, 'left', FM); }); },
  tree(g, c) { c.items.forEach(([d, label], i) => { const x = 60 + d * 56, y = 240 + i * 92; if (d) { g.strokeStyle = '#c9c1b6'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 30, y - 60); g.lineTo(x - 30, y); g.lineTo(x - 6, y); g.stroke(); }
    g.font = `700 32px "${FM}"`; const w = g.measureText(label).width + 40; P.rr(g, x, y - 32, w, 64, 16, i ? '#f6f2ec' : c.accent); P.txt(g, label, x + 20, y, 32, i ? '#1e1b18' : '#ffffff', 700, 'left', FM); }); },
  boxes(g, c) { const X = 40, Y = 200, BW = PX_W - 80, BH = PX_H - 260; c.items.forEach(([x, y, w, h, label], i) => { P.rr(g, X + x * BW, Y + y * BH, w * BW, h * BH, 14, i ? 'rgba(232,116,59,0.10)' : '#f6f2ec', c.accent, 4); if (label) P.txt(g, label, X + x * BW + 18, Y + y * BH + 34, 28, '#7a4a2a', 700, 'left', FM); }); },
  page(g, c) { const [headline = 'A finished page', ...rest] = c.items || []; P.rr(g, 40, 200, PX_W - 80, 70, 14, c.accent); P.txt(g, '● ● ●', 70, 235, 22, '#ffffff', 700);
    P.wrap(g, headline, PX_W - 120, 46, 700).forEach((l, k) => P.txt(g, l, 60, 340 + k * 56, 46, '#1e1b18', 700));
    P.rr(g, 60, 450, PX_W - 120, 260, 22, '#e8dccb'); g.fillStyle = '#d0b48f'; g.beginPath(); g.moveTo(90, 690); g.lineTo(240, 540); g.lineTo(330, 620); g.lineTo(400, 560); g.lineTo(PX_W - 90, 690); g.fill(); g.fillStyle = '#f2c46d'; g.beginPath(); g.arc(PX_W - 140, 520, 34, 0, 7); g.fill();
    let y = 770; (rest.length ? rest : ['', '', '', '']).forEach(s => { if (s) { P.wrap(g, s, PX_W - 120, 28, 500).forEach(l => { P.txt(g, l, 60, y, 28, '#5a524a', 500); y += 40; }); } else { P.rr(g, 60, y - 12, PX_W - 120 - (y % 3) * 60, 24, 12, '#ece6df'); y += 50; } }); },
};

FILM.scenes.screens = ({ S }, ch) => {
  const T = S.THREE, scene = S.scene, ACC = '#e8743b', std = (c, r = 0.6, o = {}) => stdT(T, c, Object.assign({ roughness: r }, o));
  const cards = (ch.set.cards || []).map(c => Object.assign({ accent: ACC, kind: 'lines', items: [] }, c));
  scene.background = new T.Color('#f4e9dc'); scene.fog = new T.Fog('#f4e9dc', 16, 40);
  const mid = (cards.length - 1) * GAP / 2;
  const L = K.lights(S, 'sun', { size: 10 + cards.length * 2, target: [mid, 1, 0] }); L.key.position.set(mid - 6, 10, 8); L.key.intensity = 2.2; L.amb.intensity = 1.2; scene.environmentIntensity = 0.9;
  // room: oak table, cream wall with a window glow, a sun patch through the window
  const oak = K.canvasTex(1024, 256, (g, r, w, h) => { g.fillStyle = '#d9b58a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 140; i++) { g.strokeStyle = `rgba(140,95,50,${r.range(0.04, 0.14)})`; g.lineWidth = r.range(1, 3); const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + r.range(-10, 10), w * 0.7, y + r.range(-10, 10), w, y); g.stroke(); } }, 3);
  oak.wrapS = T.RepeatWrapping; oak.repeat.set(2 + cards.length * 0.3, 1);
  const tableW = Math.max(30, cards.length * GAP + 14);
  const table = new T.Mesh(new T.BoxGeometry(tableW, 0.3, 5), std('#ffffff', 0.45, { map: oak })); table.position.set(mid, -0.15, 0); table.receiveShadow = true; scene.add(table);
  const wall = new T.Mesh(new T.PlaneGeometry(tableW + 60, 30), std('#efe2d0', 0.95)); wall.position.set(mid, 6, -4); wall.receiveShadow = true; scene.add(wall);
  const glow = new T.Mesh(new T.PlaneGeometry(6, 5), new T.MeshBasicMaterial({ color: '#fff6e6', toneMapped: false, map: K.canvasTex(256, 220, (g, r, w, h) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#e6d6c0'; g.fillRect(w / 2 - 4, 0, 8, h); g.fillRect(0, h / 2 - 4, w, 8); g.strokeStyle = '#d8c6ae'; g.lineWidth = 14; g.strokeRect(0, 0, w, h); }) }));
  glow.position.set(-2.5, 4.4, -3.95); scene.add(glow);
  const sun = new T.SpotLight('#fff0d6', 60, 40 + cards.length * 3, 0.6, 0.8, 1.2); sun.position.set(-4, 9, 6); sun.target.position.set(mid, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); scene.add(sun, sun.target);
  // the screens, each in a glass block
  const glass = new T.MeshPhysicalMaterial({ color: '#eaf6f6', roughness: 0.05, transparent: true, opacity: 0.32, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false });
  const shape = new T.Shape(), r = 0.22, w = CW, h = CH;
  shape.moveTo(-w / 2 + r, 0); shape.lineTo(w / 2 - r, 0); shape.quadraticCurveTo(w / 2, 0, w / 2, r); shape.lineTo(w / 2, h - r); shape.quadraticCurveTo(w / 2, h, w / 2 - r, h); shape.lineTo(-w / 2 + r, h); shape.quadraticCurveTo(-w / 2, h, -w / 2, h - r); shape.lineTo(-w / 2, r); shape.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0);
  const objs = cards.map((c, i) => {
    const g = new T.Group(); g.position.set(i * GAP, 0, 0); scene.add(g);
    const block = new T.Mesh(new T.BoxGeometry(CW * 0.9, 0.7, 1.0), glass); block.position.y = 0.35; g.add(block);
    const edge = new T.LineSegments(new T.EdgesGeometry(block.geometry), new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 })); edge.position.y = 0.35; g.add(edge);
    const pivot = new T.Group(); pivot.position.y = 0.55; pivot.userData.textSurface = true; g.add(pivot); // a card is a text surface: whole or not at all
    const tex = K.canvasTex(PX_W, PX_H, gx => { gx.fillStyle = '#ffffff'; gx.fillRect(0, 0, PX_W, PX_H); P.txt(gx, '9:41', 40, 40, 26, '#1e1b18', 700); gx.fillStyle = '#1e1b18'; gx.fillRect(PX_W - 90, 30, 50, 20);
      P.wrap(gx, c.head || '', PX_W - 80, 46, 700).slice(0, 2).forEach((l, k) => P.txt(gx, l, 40, 120 + k * 52, 46, '#1e1b18', 700)); (DRAW[c.kind] || DRAW.lines)(gx, c); }, 70 + i);
    const sg = new T.ShapeGeometry(shape, 8), uv = sg.attributes.uv, ps = sg.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, ps.getX(k) / w + 0.5, ps.getY(k) / h);
    const screen = new T.Mesh(sg, new T.MeshStandardMaterial({ map: tex, roughness: 0.35, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.35 })); screen.castShadow = true; pivot.add(screen);
    const backing = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), std('#f2f2f2', 0.3)); backing.position.z = -0.085; backing.castShadow = true; pivot.add(backing);
    const ring = new T.Mesh(new T.RingGeometry(0.12, 0.17, 40), new T.MeshBasicMaterial({ color: c.accent, transparent: true, opacity: 0, toneMapped: false })); ring.position.z = 0.02; pivot.add(ring);
    const num = K.label(String(i + 1), { font: F, weight: 700, px: 64, color: '#ffffff', bg: c.accent, radius: 'pill', pad: 0.35, height: 0.3 }); num.position.set(-CW / 2 + 0.1, CH + 0.3, 0.05); pivot.add(num);
    return { g, pivot, ring, screen };
  });
  // props for scale: a coffee cup at the left end, a plant at the right
  const cup = new T.Group(); cup.position.set(-2.0, 0, 1.6); scene.add(cup);
  const cb = new T.Mesh(new T.CylinderGeometry(0.42, 0.34, 0.75, 32, 1, true), std('#2f4f5f', 0.4, { side: T.DoubleSide })); cb.position.y = 0.38; cup.add(cb);
  const cf = new T.Mesh(new T.CircleGeometry(0.4, 32), std('#5b3a22', 0.2)); cf.rotation.x = -Math.PI / 2; cf.position.y = 0.66; cup.add(cf);
  const hd = new T.Mesh(new T.TorusGeometry(0.18, 0.05, 10, 24, Math.PI), std('#2f4f5f', 0.4)); hd.rotation.z = -Math.PI / 2; hd.position.set(0.42, 0.4, 0); cup.add(hd); cup.traverse(o => { o.castShadow = true; });
  const px = (cards.length - 1) * GAP + 2.6;
  const pot = new T.Mesh(new T.CylinderGeometry(0.55, 0.42, 0.9, 28), std('#c8664a', 0.7)); pot.position.set(px, 0.45, -1.4); pot.castShadow = true; scene.add(pot);
  const lr = K.rng(4), leaves = [];
  for (let i = 0; i < 9; i++) { const l = new T.Mesh(new T.SphereGeometry(0.45, 16, 10), std(lr() < 0.5 ? '#4f8a4b' : '#6aa35f', 0.6)); l.scale.set(0.35, 1.2, 0.12); const a = i / 9 * 6.28; l.position.set(px + 0.35 * Math.cos(a), 1.6 + lr.range(-0.2, 0.4), -1.4 + 0.35 * Math.sin(a)); l.rotation.set(0.5 * Math.sin(a), a, 0.5 * Math.cos(a)); l.castShadow = true; scene.add(l); leaves.push(l); }
  const steam = Array.from({ length: 3 }, (_, i) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 8 }, (_, k) => new T.Vector3(0.08 * Math.sin(k + i * 2), k * 0.12, 0))), 30, 0.025, 6), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 })); m.position.set(-2.12 + i * 0.12, 0.75, 1.6); scene.add(m); return m; });

  const cardOf = cue => cue === 'all' || cue == null ? -1 : typeof cue === 'object' ? cue.card : cue;
  const pose = cue => { const k = cardOf(cue); if (k < 0) return [[mid, 4.6 + cards.length * 0.35, 13 + cards.length * 1.6], [mid, 1.8, 0], 0]; const x = k * GAP; return [[x + 0.9, 3.6, 15.4], [x, 2.75, 0.6], 0.2]; };
  return {
    update(s) {
      const c = cueAt(s, 1.4), a = pose(c.prev), b = pose(c.cur), sway = 0.12 * Math.sin(s.ct * 0.2);
      const pos = lerp3(a[0], b[0], c.u), look = lerp3(a[1], b[1], c.u); pos[0] += sway;
      frame(S.camera, pos, look, a[2] + (b[2] - a[2]) * c.u);
      S.camera.userData.look = new T.Vector3(...look);
      const kPrev = cardOf(c.prev), kCur = cardOf(c.cur), tapAt = s.beat.opener ? s.beat.lead + 0.6 : 0.9;
      objs.forEach((o, i) => {
        const f = (i === kPrev ? 1 - c.u : 0) + (i === kCur ? c.u : 0);
        o.pivot.position.z = 0.9 * f; o.pivot.position.y = 0.55 + 0.25 * f + 0.02 * Math.sin(s.rt * 1.4 + i);
        o.pivot.rotation.y = -0.35 * (1 - f) + 0.05 * f; o.pivot.rotation.x = -0.04 * f;
        o.screen.material.emissiveIntensity = 0.12 + 0.18 * f;
        const tap = typeof c.cur === 'object' && c.cur && c.cur.tap ? c.cur.tap : [0.5, 0.45], tt = s.bt - tapAt;
        o.ring.position.set((tap[0] - 0.5) * CW, (1 - tap[1]) * CH, 0.02); o.ring.scale.setScalar(1 + 3 * Math.max(0, tt));
        o.ring.material.opacity = i === kCur && c.first && tt > 0 && tt < 0.5 ? 1 - tt * 2 : 0;
      });
      steam.forEach((m, i) => { const p = (s.rt * 0.25 + i * 0.3) % 0.5; m.position.y = 0.75 + p; m.material.opacity = 0.3 * (1 - p * 2); });
      leaves.forEach((l, i) => { l.rotation.z = 0.5 * Math.cos(i / 9 * 6.28) + 0.04 * Math.sin(s.rt + i); });
    },
  };
};
})();
