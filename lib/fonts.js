// Loads fonts from fonts/ (fonts/fonts.json, written by scripts/fetch-fonts.mjs) instead of Google Fonts.
// Load after vendor/atlas/kit/stage.js and call FONTS.init() before FILM.run. A family that is not in fonts/
// still loads from Google Fonts, and FONTS.missing lists it so the checks can flag it.
(function () {
const FONTS = (window.FONTS = { local: {}, missing: [] });
FONTS.init = async (base = 'fonts/') => {
  try { const r = await fetch(base + 'fonts.json', { cache: 'no-cache' }); if (r.ok) FONTS.local = await r.json(); } catch (e) { /* no local fonts */ }
  const google = K.loadFonts;
  K.loadFonts = async (specs = []) => {
    const remote = [], loads = [];
    for (const spec of specs) {
      const fam = spec.split(':')[0], faces = FONTS.local[fam];
      if (!faces) { remote.push(spec); if (!FONTS.missing.includes(fam)) FONTS.missing.push(fam); continue; }
      for (const f of faces) {
        const face = new FontFace(fam, `url(${base}${f.file})`, { weight: f.weight, style: f.style || 'normal', unicodeRange: f.unicodeRange || 'U+0-10FFFF', display: 'block' });
        document.fonts.add(face); loads.push(face.load().catch(() => {}));
      }
    }
    await Promise.all(loads);
    if (remote.length) await google(remote);
    // make sure each weight is ready before canvases draw text with it
    await Promise.all(specs.flatMap(spec => { const [fam, axes = ''] = spec.split(':'), m = axes.match(/@(.+)$/); return (m ? m[1].split(';').map(w => w.split(',').pop().split('..')[0]) : ['400']).map(w => document.fonts.load(`${w} 64px "${fam}"`)); }));
  };
};
})();
