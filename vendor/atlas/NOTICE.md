# About this copy of the 3D Style Atlas

Copied from github.com/az9713/fable-5.2-3d-animations (folder `atlas/`, commit bc04e6f, 14 November 2026).

The repository has no licence file. Its owner has given permission for it to be used and shared in this kit. Keep that written permission with the kit.

Changes from the original:

- `index.html`, `player.html` and `art.html` load three.js from `../three/three.module.js` (the kit's copy, 0.187.0) instead of jsDelivr. Fonts still come from Google Fonts in these gallery pages, so they need an internet connection.
- `kit/stage.js`: `K.label` also stores its text and padding in `userData` (`text`, `pad`), so the film player can find every label and keep it clear of the panel, captions and frame edge.
- `art.html`: the link to the art-style formula page is removed, because that page (`art-styles-math.html` at the repository root) is not included.
- `index.html`, `art.html` and `player.html` link the kit's icon (`favicon.ico`, `favicon-32.png`, `apple-touch-icon.png`, copied into this folder; made by `scripts/favicon.html`).
- Not copied: the repository's root files and `atlas/tools/` (its test suite and sample voiceover).

Everything else is unchanged. In the film engine, `lib/art-pass.js` adapts the art-style part of `K.run` from `kit/stage.js`.
