# Checking the picture

Two checks, cheapest first.

**The script:** `node scripts/check-film.mjs <id>` finds unknown scenes, bad topic indexes, malformed panels, missing art styles and fonts, and a voiceover that no longer matches the script.

**The frames:** the player renders a contact sheet with one frame per beat, taken once the beat's picture has settled. In a browser at `http://127.0.0.1:8770/player.html?film=<id>&sheet=1` (add `&chapter=<n>` for one chapter). The page title turns `ready` when it is drawn. With playwright-cli (headless, no install beyond it):

```bash
playwright-cli -s=film open "http://127.0.0.1:8770/player.html?film=<id>&sheet=1"
playwright-cli -s=film eval "document.title"          # repeat until "ready", or "error" (then read #msg and the console)
playwright-cli -s=film resize 2928 1600
playwright-cli -s=film screenshot "#sheet" --filename=sheet.png
```

Read the image. Each tile is labelled `chapter.beat #index`. For a closer look at one moment: `player.html?film=<id>&t=<seconds>&still=1`, screenshot `#c`. In the console, `S.seek(t)` draws any moment and `S.beats` lists every beat's `start` and `len`.

## Text that disappears

The player never shows text partly covered. Each frame it fades out any `K.label` that the panel, the chapter chip, the captions, the frame edge, a solid object or a nearer label would cover, and any text surface (a slab, board tile or screen card, marked `userData.textSurface`) that the frame edge or the HUD would cut. So a label missing from a frame was in the way of something: move it, or frame the subject whole and left of the panel. To see why, seek to the moment and read `userData.vis` (0 to 1), `why` (`edge`, `hud`, `behind`, `overlap`) and `rect` on the labels and surfaces in `S.chapters[n].scene`. `window.FILM_TEXT_GUARD = false` turns the guard off, to show the raw frame.

## Checklist, every tile

- The subject is in frame, whole, in the left 60%, and the panel covers none of it.
- Every label the line needs is on screen and readable at this size. A missing one was faded by the guard: see above.
- The scene shows what the line says: the cue moved the camera or changed the set as intended.
- The panel matches the line, its text fits its box, and its heading is the right topic.
- Neighbouring chapters look different from each other.
- Frame 0 of the film is a finished picture.

Moving through the film matters too: play it in the browser once, and watch for camera moves that never settle, flicker, and cuts at chapter changes that jump instead of fading.
