// Draws a chapter in one of the atlas art styles (vendor/atlas/art/<id>.js): a post shader that redraws the frame.
// Also draws a scene through its own post shader, when a scene rebuilt from an atlas style returns one.
// A chapter opts in with `art: '<id>'`; the player loads the art file. Adapted from K.run in vendor/atlas/kit/stage.js.
// Supported: post shaders with colour, depth, normals, world position and beat inputs, `fps` (frame step),
// `material` (materials changed once) and `labels` (halo round K.label text, drawn after the shader).
// Not supported: `x` (several renders blended per frame). Those styles draw from a single render, with a warning.
(function () {
const FILM = (window.FILM = window.FILM || { scenes: {} });
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const tri = T => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); return g; };

// which: an art style id (loaded into ARTS), or an object shaped like one ({ id, post, labels }), for a scene's own post.
FILM.artPass = (renderer, c, which, own) => {
  const T = window.THREE, art = typeof which === 'string' ? window.ARTS && window.ARTS[which] : which, id = typeof which === 'string' ? which : which.id;
  if (!art) throw new Error(`Art style "${id}" is not loaded. The player loads vendor/atlas/art/${id}.js for chapters with art.`);
  if (art.x) console.warn(`Art style "${id}" blends several renders per frame (x); films draw it from one render, so it will look calmer than in the atlas.`);
  const { scene, camera } = c, W = 1920, H = 1080, post = art.post;
  const S = { THREE: T, scene, camera, renderer, W, H, own };
  if (art.material) { const seen = new Set(); scene.traverse(o => { if (o.isMesh && !o.userData.isLabel) for (const m of [].concat(o.material)) if (m && !seen.has(m)) { seen.add(m); art.material(m, o, S); } }); }

  const rtScene = own(new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(W, H) }));
  let rtNorm = null, normMat = null;
  if (post.normals) { rtNorm = own(new T.WebGLRenderTarget(W, H, { samples: 4 })); normMat = own(new T.MeshNormalMaterial()); }
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(tri(T)), quadScene = new T.Scene();
  quad.frustumCulled = false; quadScene.add(quad);
  const head = 'uniform sampler2D tColor, tDepth, tNormal; uniform vec2 uRes; uniform float uTime, uNear, uFar; varying vec2 vUv;\n' +
    'float linDepth(vec2 uv){ float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }\n' +
    'uniform sampler2D tPrev, tCur; uniform float uXn; uniform mat4 uProjInv, uViewInv; uniform float uCanon, uFocus, uDur, uRealT, uBeats[8]; uniform int uBeatN;\n' +
    'vec3 worldPos(vec2 uv){ vec4 c = uProjInv * vec4(uv * 2.0 - 1.0, texture2D(tDepth, uv).x * 2.0 - 1.0, 1.0); return (uViewInv * vec4(c.xyz / c.w, 1.0)).xyz; }\n' +
    'vec3 worldNormal(vec2 uv){ return normalize(mat3(uViewInv) * (texture2D(tNormal, uv).rgb * 2.0 - 1.0)); }\n' +
    'float beatIdx(){ float k = -1.0; for (int i = 0; i < 8; i++) if (i < uBeatN && uCanon >= uBeats[i]) k = float(i); return k; }\n' +
    'float beatAge(){ float k = beatIdx(); return k < 0.0 ? uCanon : uCanon - uBeats[int(k)]; }\n';
  const finalMat = own(new T.ShaderMaterial({ vertexShader: VERT, depthTest: false, depthWrite: false,
    uniforms: Object.assign({ tColor: { value: null }, tDepth: { value: null }, tNormal: { value: null }, uRes: { value: new T.Vector2(W, H) }, uTime: { value: 0 }, uNear: { value: 0.1 }, uFar: { value: 500 },
      tPrev: { value: null }, tCur: { value: null }, uXn: { value: 1 }, uProjInv: { value: new T.Matrix4() }, uViewInv: { value: new T.Matrix4() }, uCanon: { value: 0 }, uFocus: { value: 1 }, uDur: { value: 1 }, uRealT: { value: 0 },
      uBeats: { value: Array(8).fill(1e9) }, uBeatN: { value: 0 } }, post.uniforms || {}),
    fragmentShader: head + post.fragment + '\nvoid main(){ gl_FragColor = postFX(vUv);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));

  // K.label text sits on layer 1 and is drawn after the shader, so it stays legible.
  const haloLabel = o => {
    const m = o.material, dark = art.labels === 'dark' ? 1 : art.labels === 'light' ? 0 : -1;
    o.userData.halo = true; m.transparent = true; m.alphaTest = 0;
    K.patchMaterial(m, sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
        vec2 hpx = 4.0 / vec2(textureSize(map, 0)); float hA = 0.0; vec3 hC = vec3(0.0);
        for (int i = 0; i < 12; i++) { float ha = float(i) * 0.5236; vec4 hT = texture2D(map, vMapUv + vec2(cos(ha), sin(ha)) * hpx); if (hT.a > hA) { hA = hT.a; hC = hT.rgb; } }
        float hDark = ${dark < 0 ? 'step(0.5, dot(hC, vec3(0.333)))' : dark.toFixed(1)};
        outgoingLight = mix(vec3(mix(0.96, 0.03, hDark)), outgoingLight, diffuseColor.a);
        diffuseColor.a = max(diffuseColor.a, hA * 0.92);
        #include <opaque_fragment>`);
    });
  };
  const layerLabels = () => scene.traverse(o => { if (o.userData.isLabel) { o.layers.set(1); if (art.labels && !o.userData.halo) haloLabel(o); } else if (o.isLight) o.layers.enable(1); });
  const labelPass = () => {
    const { background, fog } = scene, su = renderer.shadowMap.autoUpdate;
    scene.background = null; scene.fog = null; camera.layers.set(1); renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(null); renderer.clearDepth(); renderer.render(scene, camera);
    scene.background = background; scene.fog = fog; camera.layers.set(0); renderer.autoClear = true; renderer.shadowMap.autoUpdate = su;
  };

  return {
    // s: the frame's state from the film runner. With art.fps the scene is held on the last frame step.
    render(s) {
      if (art.fps) { const d = s.ct - Math.floor(s.ct * art.fps + 1e-4) / art.fps; if (d > 1e-6) c.update(Object.assign({}, s, { bt: s.bt - d, ct: s.ct - d, rt: s.rt - d })); }
      layerLabels();
      renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
      if (rtNorm) { scene.overrideMaterial = normMat; renderer.setRenderTarget(rtNorm); renderer.render(scene, camera); scene.overrideMaterial = null; }
      // the chapter is the art style's timeline: its beats are the chapter's beats
      const beats = s.player.beats.filter(b => b.c === s.beat.c);
      const starts = beats.map(b => b.start - beats[0].start), last = beats[beats.length - 1];
      const u = finalMat.uniforms, look = camera.userData.look || new T.Vector3();
      u.tColor.value = rtScene.texture; u.tDepth.value = rtScene.depthTexture; u.tNormal.value = rtNorm ? rtNorm.texture : null; u.tCur.value = rtScene.texture;
      u.uTime.value = s.ct; u.uNear.value = camera.near; u.uFar.value = camera.far; u.uCanon.value = s.ct; u.uRealT.value = s.rt;
      u.uDur.value = last.start + last.len - beats[0].start; u.uFocus.value = camera.position.distanceTo(look);
      u.uBeats.value = starts.concat(Array(8).fill(1e9)).slice(0, 8); u.uBeatN.value = Math.min(8, starts.length);
      u.uProjInv.value.copy(camera.projectionMatrixInverse); u.uViewInv.value.copy(camera.matrixWorld);
      quad.material = finalMat; renderer.setRenderTarget(null); renderer.render(quadScene, ortho);
      labelPass();
    },
  };
};
})();
