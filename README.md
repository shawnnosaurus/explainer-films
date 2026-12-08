# Explainer films

Narrated 3D explainer films made from your own documents, with a coding agent doing most of the work. You give it the source material; it drafts an outline, proposes a look for each part from 101 scene styles and 100 art styles, writes the script and scenes, voices it, checks every frame and exports an MP4.

Everything runs on your machine. Nothing is uploaded, and the voice engines are local.

Two sample films ship in this repo, with exported MP4s under `examples/videos/`:

| Film | Source | Video |
| --- | --- | --- |
| How a web page loads | `examples/how-a-web-page-loads.md` | [how-a-web-page-loads.mp4](examples/videos/how-a-web-page-loads.mp4) |
| How a pull request works | `examples/how-a-pull-request-works.md` | [how-a-pull-request-works.mp4](examples/videos/how-a-pull-request-works.mp4) |

<video src="examples/videos/how-a-web-page-loads.mp4" controls playsinline preload="metadata" style="width:100%;max-width:720px;height:auto;display:block"></video>

<video src="examples/videos/how-a-pull-request-works.mp4" controls playsinline preload="metadata" style="width:100%;max-width:720px;height:auto;display:block;margin-top:1rem"></video>

The MP4 narration uses OmniVoice (CC-BY-NC), so these demos are for non-commercial use. The film scripts default to macOS `say` for local drafts.

## What you need

- A coding agent that can follow project skills (Claude Code, Cursor, Codex, and similar).
- Node.js 18 or later and Python 3 (macOS has Python; Node comes from [nodejs.org](https://nodejs.org)).
- Chrome or Edge, for watching and exporting.
- A voice engine. On a Mac, the built-in `say` voices work straight away for drafts. For a film you will publish, use a permissively licensed engine: see `skills/explainer-film/voice.md`.
- Optional: `playwright-cli`, so the agent can look at the frames and export by itself. Without it, the agent asks you to look and to click Export.

## Start

```bash
cd explainer-films
python3 -m http.server 8770 --bind 127.0.0.1
```

Open http://127.0.0.1:8770/player.html?film=how-a-web-page-loads (or `how-a-pull-request-works`) to play a sample in the interactive player. On a Mac, `node scripts/voice.mjs <id>` adds a draft voiceover with the built-in Daniel voice.

To make your own, open this folder in your coding agent (in a second terminal, keep the server running) and ask for a film, for example:

> Make an explainer film from docs/onboarding.md for new starters, about five minutes.

The `explainer-film` skill takes the agent through seven steps and stops for your say at each choice: the outline, the styles, the voice, your review of the cut, and the export.

## The player

Space plays and pauses, J and L skip 10 seconds, F goes fullscreen, and the chapter buttons jump to each part. Speed changes keep the voice's pitch. **Export video** plays the film once in real time and saves an MP4 (H.264 and AAC) to your downloads; keep the tab in front until it saves.

URL options: `film=<id>`, `t=<seconds>`, `voice=0`, `captions=0`, `still=1` (one frame), `sheet=1` (a contact sheet with one frame per beat).

## Styles

Browse the 3D Style Atlas at http://127.0.0.1:8770/vendor/atlas/index.html while the server runs, or on GitHub Pages at https://shawnnosaurus.github.io/explainer-films/vendor/atlas/ once Pages is enabled. Each card plays a short sample. Tell the agent which ones you like, or let it propose some per part. A scene style is rebuilt for your content, keeping its materials, light and camera; an art style is a shader drawn over a chapter, such as charcoal or linocut.

## What is in the folder

| Path | What it is |
| --- | --- |
| `films/<id>.js` | A film's script: chapters, beats, lines, panels, voice. |
| `scenes/` | The scenes: `basics.js` (overview, board, stack), `screens.js`, and any you add (listed in `scenes/index.js`). |
| `lib/` | The engine: `film.js` (timeline and overlay), `panels.js` (diagrams), `film-music.js` (background music made from oscillators), `art-pass.js` (art styles), `scene-kit.js` (helpers for scenes), `fonts.js`, `audio-scheduler.js`. |
| `scripts/` | `voice.mjs` (voice a film), `voice-samples.mjs` (compare voices), `check-film.mjs` (check a script), `fetch-fonts.mjs` (download fonts), `tts.mjs` (voice engine adapters). |
| `voice/<id>/` | A film's voiced lines and their manifest. |
| `vendor/` | Third-party code: three.js 0.187.0 (MIT) and the 3D Style Atlas (see `vendor/atlas/NOTICE.md`). |
| `fonts/` | Fonts downloaded from Google Fonts (SIL Open Font Licence). |
| `skills/explainer-film/` | The skill the agent follows. |
| `AGENTS.md` | Short pointer so any coding agent picks up the skill. |

## Licences

- three.js: MIT, `vendor/three/LICENSE`.
- 3D Style Atlas: see `vendor/atlas/NOTICE.md` for the upstream source and local changes.
- Fonts: SIL Open Font Licence 1.1.
- Voices: each engine has its own terms. macOS `say` voices are for drafts. OmniVoice (CC-BY-NC) is not for commercial published films. KittenTTS, Kokoro and Qwen3-TTS are Apache-2.0. The table in `voice.md` has the details.
