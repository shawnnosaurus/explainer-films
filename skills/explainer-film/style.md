# Styles and scenes

A chapter's look is its scene, and optionally an art style drawn over it. Vary the looks between parts, so the film changes as the subject does.

## Choosing

**Starter scenes** (ready to use; their options are documented at the top of each file):

| scene | file | suits |
| --- | --- | --- |
| `overview` | `scenes/basics.js` | the opening and closing chapters: title, part tiles, ticks |
| `board` | `scenes/basics.js` | any diagram of named things and links; whiteboard, blueprint or chalk |
| `stack` | `scenes/basics.js` | layers, with something travelling through them |
| `screens` | `scenes/screens.js` | a sequence of screens or stages, one card each (rebuilt from Floating Screens) |

**Atlas scene styles**: 101 in `vendor/atlas/styles/`, listed in `vendor/atlas/styles/manifest.js` with `name`, `family`, `use` (Explainer, Story, Title, Product shot), `look` and a sample `topic`. The poster for each is `vendor/atlas/posters/<id>.jpg`. Read the poster image before proposing a style. The user can browse them locally at `http://127.0.0.1:8770/vendor/atlas/index.html`, or on GitHub Pages at `https://shawnnosaurus.github.io/explainer-films/vendor/atlas/` once Pages is enabled. Favour `use: 'Explainer'`; pick the style whose objects can carry the chapter's idea (a factory line for a pipeline, a marble run for a flow with branches, a dollhouse cutaway for layers of a system).

**Atlas art styles**: 100 in `vendor/atlas/art/`, listed in `vendor/atlas/art/manifest.js`, posters in `vendor/atlas/art-posters/<id>.jpg`, gallery at `vendor/atlas/art.html`. An art style is a post shader that redraws any scene: set `art: '<id>'` on the chapter. Light scenes with simple forms and strong contrast suit them best; most turn a dark scene to noise. Check the contact sheet. Labels made with `K.label` are drawn after the shader, so they stay readable. Art styles whose file has an `x` field blend several renders per frame in the atlas; the film draws them from one render, so they look calmer.

## Rebuilding an atlas style as a scene

An atlas style is a 10-second animation about its own sample topic. Rebuilding it for a film keeps its **look** (materials, light, set, camera language, manner of motion) and replaces its **story** with the chapter's beats. `scenes/screens.js` was made this way from `vendor/atlas/styles/floating-screens.js`; read both side by side before writing a new one.

1. Read the style file whole, and `vendor/atlas/kit/stage.js` for the `K` helpers it calls.
2. Decide what the chapter must show: one thing or place per idea, laid out so the camera can travel between them. Name the cues the beats will use.
3. Write `scenes/<name>.js` to the contract below. Document `set` and the cues in a comment at the top: the script author reads only that.
4. Add the file to `scenes/index.js`. Add the style's `fonts` to the film's `fonts`.
5. If the style has its own `post` shader (12 of them do), return it from the scene as `post`, and the chapter is drawn through it.

### The contract

```js
(function () {
const FILM = window.FILM, { F, frame, studio, std, shadow, tag, cueAt, amount, camTo, pop, fade, lerp3 } = FILM.kit;
FILM.scenes.name = ({ T, S, film, chapter, part, parts, topics }, ch) => {
  // build once: S.scene, S.camera, S.THREE; ch.set holds the script's options
  return {
    update(s) { /* set the whole picture for this moment */ },
    post: null,   // or the atlas style's post object
  };
};
})();
```

`s` carries `b` (beat index in the chapter), `beat` (with `show`, `topic`, `start`, `len`, `lead`, `opener`), `bt` (seconds into the beat), `len`, `ct` (seconds into the chapter), `rt` (film time) and `chapter` (the script's chapter).

- **Deterministic.** `update(s)` sets everything from `s`: nothing carried between calls, no `Math.random`, no clocks or timers. Use `K.rng(seed)` at build time. Seeking anywhere gives the same frame; the contact sheet and the export depend on it.
- **Hold, then glide.** The camera rests on the current cue for the whole line and moves only at a change: `cueAt(s)` gives the previous and current cue and `u`, an eased 0 to 1 over the start of the beat; `camTo(S, poses, c)` blends between poses keyed by cue. A spline through every key never settles.
- **Left of the panel.** The diagram panel covers the right 40% of the frame. Keep the subject in the left 60%: `frame(camera, pos, look)` shifts the aim for this.
- **Part opener.** On a part's first beat (`s.beat.opener`) a title card covers the first `s.beat.lead` seconds. Start that beat's action after it.
- **Readable.** Labels are short, large and on screen for the whole line. Use `K.label` or `tag` for text in the scene: the player finds them and fades out any that would be covered. Text painted onto a mesh (a card, a tile, a screen) belongs on an object marked `userData.textSurface = true` (`slab` does this), which is shown whole or not at all. Both rules mean the subject has to sit whole in the frame, clear of the chip at top left, the panel and the captions, or its text vanishes.
- Built in code only: no models, images or texture files.
