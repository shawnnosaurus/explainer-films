---
name: explainer-film
description: Make or change a narrated 3D explainer film in this kit, from source documents to an MP4. Use when asked to turn docs, notes or a topic into a video, film, explainer or animation; to restyle a chapter in an atlas scene or art style; to design, change or fix the narration voice; or to check or export a film.
---

# Explainer film

A film is one script file, `films/<id>.js`, played by `player.html?film=<id>`: chapters, each a three.js scene, and beats, each one spoken line with an optional diagram panel and a cue for the scene. The engine (`lib/`), the starter scenes (`scenes/`) and the 3D Style Atlas (`vendor/atlas/`) are shared; a new film adds a script, maybe a scene file or two, and a voiceover.

Serve the kit folder before any browser step, and keep it running:

```bash
python3 -m http.server 8770 --bind 127.0.0.1
```

Work through the steps in order for a new film. To change an existing film, enter at the step that owns the change and carry on through the steps after it that the change touches: a new line needs voicing, a new scene needs checking.

## 1. Source and outline

Read every source document the user gives, all of it. Then read [script.md](script.md) and draft an outline: the film's title, its parts (numbered chapters, usually 3 to 7) and, under each, the topics it teaches, each traced to the passage it comes from. Show the outline to the user with a rough length (a beat is about 8 to 15 seconds).

Done when the user has approved the outline.

## 2. Styles

Read [style.md](style.md). For each chapter, propose a scene: a starter scene, or an atlas style rebuilt for this content, plus an art style where one suits. Give the user two or three options per chapter, with the poster path for each atlas style so they can look, and say why each fits the idea.

Done when every chapter has a chosen scene.

## 3. Script and scenes

Write `films/<id>.js` to the format in [script.md](script.md). Every `say` line restates the source; nothing in it is new. Write any new scene to the contract in [style.md](style.md) and add its file to `scenes/index.js`. Fetch fonts the film or its scenes name: `node scripts/fetch-fonts.mjs --film <id>`.

Done when `node scripts/check-film.mjs <id>` prints OK with no errors.

## 4. Look

Read [check.md](check.md) and render the contact sheet. Look at every frame: framing, legibility, the panel never covering the subject, each cue doing what its line says. Fix and re-render.

Done when every beat on the sheet passes the checklist in check.md.

## 5. Voice

Read [voice.md](voice.md). If the film has no voice the user has chosen, design one with them there. Then voice it: `node scripts/voice.mjs <id>`.

Done when every line is voiced, `check-film.mjs` reports no stale lines, and every line the speech-to-text check scored weak has been listened to and fixed or accepted by the user.

## 6. Review

Give the user the link, `http://127.0.0.1:8770/player.html?film=<id>`, and ask them to watch it with sound. Take their notes back to the step that owns each one.

Done when the user says the film is ready.

## 7. Export

Read [export.md](export.md) and make the MP4.

Done when the file plays from start to end with picture and sound in sync, and you have told the user where it is.
