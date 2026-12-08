// Diagram panels for the explainer films: a small vocabulary of 2D diagrams drawn on a canvas.
// A film beat names one: { kind: 'code' | 'points' | 'flow' | 'compare' | 'badges' | 'stack', ... }.
// The heading is the chapter topic the beat names (its `topic` index), unless the panel gives its own `title`.
// Text wraps rather than truncating, and draw() scales a diagram down only if it would otherwise leave the card.
(function () {
const F = 'DM Sans', FM = 'JetBrains Mono';
const THEMES = {
  light: { bg: '#ffffff', edge: '#e4e0da', ink: '#1e1b18', muted: '#7a7168', soft: '#f6f4f1', accent: '#e8743b', good: '#2f9e5b', bad: '#c2453a', info: '#2c6cb0', warn: '#b7791f' },
  dark: { bg: '#141a24', edge: '#2a3445', ink: '#e8edf5', muted: '#93a0b4', soft: '#1d2532', accent: '#59c3ff', good: '#4cc38a', bad: '#ff7b72', info: '#7aa2ff', warn: '#e3b341' },
};
const KW = /^(public|private|class|record|struct|interface|async|await|return|var|const|let|new|using|namespace|void|static|if|else|type|function|import|from|export|SELECT|FROM|WHERE|ORDER|BY|TOP|AS|JOIN|ON|INSERT|UPDATE|DELETE|AND|OR|true|false|null|get|post|responses)$/;

// DRY: lay out without drawing, so draw() can measure a diagram and scale it to fit its card.
let DRY = false;
function txt(g, s, x, y, px, c, wgt = 700, al = 'left', font = F) { if (DRY) return; g.fillStyle = c; g.font = `${wgt} ${px}px "${font}"`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); }
function rr(g, x, y, w, h, r, fill, stroke, lw = 2) { if (DRY) return; g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
// Wraps text to a width. A word too long for a line (a path, a dotted name) breaks after / . _ - : and only then mid-word.
function wrap(g, s, maxW, px, wgt = 500, font = F) {
  g.font = `${wgt} ${px}px "${font}"`; const M = t => g.measureText(t).width, toks = [];
  for (const w of String(s).split(/\s+/).filter(Boolean)) {
    if (M(w) <= maxW) { toks.push([w, true]); continue; }
    let sp = true;
    for (let part of w.split(/(?<=[\/._:\-,=&?])/)) {
      while (M(part) > maxW && part.length > 1) { let k = part.length - 1; while (k > 1 && M(part.slice(0, k)) > maxW) k--; toks.push([part.slice(0, k), sp]); sp = false; part = part.slice(k); }
      toks.push([part, sp]); sp = false;
    }
  }
  const out = []; let line = '';
  for (const [t, sp] of toks) { const cand = line ? line + (sp ? ' ' : '') + t : t; if (M(cand) > maxW && line) { out.push(line); line = t; } else line = cand; }
  if (line) out.push(line); return out;
}
function arrow(g, x0, y0, x1, y1, c) { if (DRY) return; g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const a = Math.atan2(y1 - y0, x1 - x0); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - 14 * Math.cos(a - 0.45), y1 - 14 * Math.sin(a - 0.45)); g.lineTo(x1 - 14 * Math.cos(a + 0.45), y1 - 14 * Math.sin(a + 0.45)); g.fill(); }
// Breaks code lines that are too wide at the last space or punctuation; the rest is indented under the line.
function codeRows(g, lines, maxW) {
  const M = t => g.measureText(t).width, out = [];
  for (const l of lines) {
    if (M(l) <= maxW) { out.push(l); continue; }
    const ind = ' '.repeat((l.match(/^\s*/)[0].length) + 4); let rest = l, pre = '';
    while (M(pre + rest) > maxW) { let k = rest.length; while (k > 1 && M(pre + rest.slice(0, k)) > maxW) k--; const cut = rest.slice(0, k).search(/[\s,.(<{=]\S*$/); if (cut > 4) k = cut + 1; out.push(pre + rest.slice(0, k).trimEnd()); rest = rest.slice(k).trimStart(); pre = ind; }
    out.push(pre + rest);
  }
  return out;
}
// Colours one line of code: keywords, strings, comments and numbers.
function codeLine(g, s, x, y, px, th) {
  const cm = s.search(/\/\/|--|#(?!\w)/), body = cm >= 0 ? s.slice(0, cm) : s, comment = cm >= 0 ? s.slice(cm) : '';
  const parts = []; let last = 0; const re = /("[^"]*"|'[^']*'|\b\d[\d.]*\b|\b[A-Z][A-Za-z0-9]*(?=[<(.]|\b)|[A-Za-z_]+)/g; let m;
  while ((m = re.exec(body))) { if (m.index > last) parts.push([body.slice(last, m.index), th.ink]); const tok = m[0]; let c = th.ink;
    if (/^["']/.test(tok)) c = th.good; else if (/^\d/.test(tok)) c = th.warn; else if (KW.test(tok)) c = th.accent; else if (/^[A-Z]/.test(tok)) c = th.info; parts.push([tok, c]); last = m.index + tok.length; }
  if (last < body.length) parts.push([body.slice(last), th.ink]); if (comment) parts.push([comment, th.muted]);
  if (DRY) return; let cx = x; g.font = `500 ${px}px "${FM}"`; g.textAlign = 'left'; g.textBaseline = 'middle';
  for (const [p, c] of parts) { g.fillStyle = c; g.fillText(p, cx, y); cx += g.measureText(p).width; }
}

// Each kind draws at scale s (1 = full size) and returns the y where its content ends.
const KINDS = {
  code(g, p, th, x, y, w, h) {
    rr(g, x, y, w, h, 16, th.soft);
    if (p.file) wrap(g, p.file, w - 44, 19, 500, FM).forEach((l, k) => txt(g, l, x + 22, y + 28 + k * 26, 19, th.muted, 500, 'left', FM));
    const top = y + (p.file ? 64 : 30); let px = 25, rows;
    // shrink to fit (as before); below 19px, wrap the lines that are still too wide
    for (; ; px--) { g.font = `500 ${px}px "${FM}"`; rows = px <= 19 ? codeRows(g, p.lines, w - 44) : p.lines;
      const fits = !rows.some(l => g.measureText(l).width > w - 44) && top + rows.length * (px + 14) <= y + h - 10; if (fits || px <= 14) break; }
    rows.forEach((l, i) => codeLine(g, l, x + 22, top + i * (px + 14), px, th));
    return Math.max(y + h, top + rows.length * (px + 14));
  },
  points(g, p, th, x, y, w, h, s = 1) {
    const px = 26 * s, lh = 36 * s; let yy = y + 10;
    p.items.forEach(it => {
      const tone = Array.isArray(it) ? it[1] : null, str = Array.isArray(it) ? it[0] : it, c = tone ? th[tone] : th.accent;
      const lines = wrap(g, str, w - 70, px, 500);
      if (!DRY) { g.fillStyle = c; g.beginPath(); g.arc(x + 16, yy + 18 * s, 9 * s, 0, 7); g.fill(); }
      lines.forEach((l, k) => txt(g, l, x + 44, yy + 18 * s + k * lh, px, th.ink, 500));
      yy += lines.length * lh + 26 * s;
    });
    return yy - 26 * s;
  },
  flow(g, p, th, x, y, w, h, s = 1) {
    const n = p.items.length, vertical = p.vertical ?? n > 3, gap = 26 * s;
    if (vertical) {
      const px = 26 * s, lh = 32 * s, rows = p.items.map(t => wrap(g, t, w - 100, px, 700));
      const roomy = Math.min(74 * s, (h - (p.note ? 70 : 0) - gap * (n - 1)) / n), bhs = rows.map(r => Math.max(roomy, 52 * s, r.length * lh + 24 * s));
      let by = y;
      rows.forEach((r, i) => { const bh = bhs[i], hot = p.hot === i; rr(g, x + 30, by, w - 60, bh, 14, hot ? th.accent : th.soft, hot ? null : th.edge);
        r.forEach((l, k) => txt(g, l, x + w / 2, by + bh / 2 + (k - (r.length - 1) / 2) * lh, px, hot ? th.bg : th.ink, 700, 'center'));
        if (i < n - 1) arrow(g, x + w / 2, by + bh + 2, x + w / 2, by + bh + gap - 2, th.muted); by += bh + gap; });
      by -= gap;
      if (p.note) { const nl = wrap(g, p.note, w - 40, 22 * s, 500), ny = Math.max(by + 40 * s, y + h - 50); nl.forEach((l, k) => txt(g, l, x + w / 2, ny + k * 28 * s, 22 * s, th.muted, 500, 'center')); by = ny + nl.length * 28 * s; }
      return by;
    }
    const bw = (w - gap * (n - 1) - 30 * (n - 1)) / n, px = 24 * s, lh = 30 * s, by = y + 40;
    const rows = p.items.map(t => wrap(g, t, bw - 20, px, 700)), bh = Math.max(110 * s, ...rows.map(r => r.length * lh + 30 * s));
    rows.forEach((ls, i) => { const bx = x + i * (bw + gap + 30), hot = p.hot === i; rr(g, bx, by, bw, bh, 16, hot ? th.accent : th.soft, hot ? null : th.edge); ls.forEach((l, k) => txt(g, l, bx + bw / 2, by + bh / 2 + (k - (ls.length - 1) / 2) * lh, px, hot ? th.bg : th.ink, 700, 'center')); if (i < n - 1) arrow(g, bx + bw + 6, by + bh / 2, bx + bw + gap + 24, by + bh / 2, th.muted); });
    let end = by + bh;
    if (p.note) { const nl = wrap(g, p.note, w - 20, px, 500); nl.forEach((l, k) => txt(g, l, x + w / 2, by + bh + 60 * s + k * 32 * s, px, th.muted, 500, 'center')); end = by + bh + 60 * s + nl.length * 32 * s; }
    return end;
  },
  compare(g, p, th, x, y, w, h, s = 1) {
    const cw = (w - 24) / 2, px = 23 * s, lh = 31 * s, hpx = 24 * s, hlh = 30 * s;
    const heads = [p.left, p.right].map(col => wrap(g, col.head, cw - 30, hpx, 700)), hh = Math.max(58 * s, Math.max(...heads.map(l => l.length)) * hlh + 26 * s);
    let end = y;
    [p.left, p.right].forEach((col, i) => {
      const cx = x + i * (cw + 24), tone = col.tone ? th[col.tone] : th.info;
      rr(g, cx, y, cw, h, 16, th.soft); rr(g, cx, y, cw, hh, 16, tone);
      heads[i].forEach((l, k) => txt(g, l, cx + cw / 2, y + hh / 2 + (k - (heads[i].length - 1) / 2) * hlh, hpx, th.bg, 700, 'center'));
      let yy = y + hh + 32 * s; col.items.forEach(str => { const ls = wrap(g, str, cw - 40, px, 500); ls.forEach((l, k) => txt(g, l, cx + 20, yy + k * lh, px, th.ink, 500)); yy += ls.length * lh + 18 * s; });
      end = Math.max(end, yy);
    });
    return end;
  },
  badges(g, p, th, x, y, w, h, s = 1) {
    const font = p.mono ? FM : F, tpx = 25 * s, tlh = 32 * s, spx = 21 * s, slh = 28 * s, pad = 17 * s; let yy = y + 10;
    p.items.forEach(([t, tone, sub]) => {
      const c = th[tone] || th.info, tl = wrap(g, t, w - 60, tpx, 700, font), sl = sub ? wrap(g, sub, w - 60, spx, 500) : [];
      const bh = pad * 2 + tl.length * tlh + (sl.length ? 6 * s + sl.length * slh : 0);
      rr(g, x, yy, w, bh, 16, th.soft); rr(g, x, yy, 12, bh, 6, c);
      tl.forEach((l, k) => txt(g, l, x + 34, yy + pad + tlh / 2 + k * tlh, tpx, th.ink, 700, 'left', font));
      sl.forEach((l, k) => txt(g, l, x + 34, yy + pad + tl.length * tlh + 6 * s + slh / 2 + k * slh, spx, th.muted, 500));
      yy += bh + 16 * s;
    });
    return yy - 16 * s;
  },
  stack(g, p, th, x, y, w, h, s = 1) {
    const n = p.items.length, gap = 10 * s, px = 24 * s, lh = 29 * s, font = p.mono ? FM : F;
    const inset = i => p.pyramid ? i * 22 : 0, rows = p.items.map((t, i) => wrap(g, t, w - 130 - inset(i) * 2, px, 600, font));
    const roomy = Math.min(70 * s, (h - 80 - gap * (n - 1)) / n), bhs = rows.map(r => Math.max(roomy, 44 * s, r.length * lh + 18 * s));
    let by = y;
    for (let k = 0; k < n; k++) { const i = n - 1 - k, r = rows[i], bh = bhs[i], hot = p.hot === i;
      rr(g, x + 50 + inset(i), by, w - 100 - inset(i) * 2, bh, 12, hot ? th.accent : th.soft, hot ? null : th.edge);
      r.forEach((l, j) => txt(g, l, x + w / 2, by + bh / 2 + (j - (r.length - 1) / 2) * lh, px, hot ? th.bg : th.ink, 600, 'center', font)); by += bh + gap; }
    by -= gap;
    if (p.note) { arrow(g, x + 22, by, x + 22, y + 6, th.accent); const nl = wrap(g, p.note, w - 40, 22 * s, 600); nl.forEach((l, k) => txt(g, l, x + w / 2, by + 40 * s + k * 28 * s, 22 * s, th.accent, 600, 'center')); by += 40 * s + nl.length * 28 * s; }
    return by;
  },
};

// Draws a whole panel: a card with a topic header and one diagram. th: 'light' | 'dark'.
function draw(g, W, H, spec, head, themeName) {
  const th = THEMES[themeName] || THEMES.light;
  g.clearRect(0, 0, W, H);
  g.shadowColor = 'rgba(0,0,0,0.22)'; g.shadowBlur = 30; g.shadowOffsetY = 10; rr(g, 20, 14, W - 40, H - 44, 26, th.bg); g.shadowColor = 'transparent';
  rr(g, 20, 14, W - 40, H - 44, 26, null, th.edge, 2);
  let top = 46;
  if (head.kicker) { txt(g, head.kicker.toUpperCase(), 56, top + 8, 18, th.accent, 700); top += 34; }
  const tl = wrap(g, spec.title || head.title || '', W - 120, 36, 700); tl.forEach((l, k) => txt(g, l, 56, top + 20 + k * 44, 36, th.ink, 700)); top += tl.length * 44 + 26;
  const kind = KINDS[spec.kind]; if (!kind) return;
  // largest scale at which the diagram ends inside the card
  const ch = H - top - 60, limit = H - 52; let s = 1;
  for (; s > 0.62; s -= 0.04) { DRY = true; let end; try { end = kind(g, spec, th, 56, top, W - 112, ch, s); } finally { DRY = false; } if (end <= limit) break; }
  const end = kind(g, spec, th, 56, top, W - 112, ch, s);
  return { s, fits: end <= limit };
}

window.PANELS = { draw, THEMES, wrap, codeRows, rr, txt, arrow };
})();
