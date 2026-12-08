# Film script

`films/how-a-web-page-loads.js` is a complete example, made from `examples/how-a-web-page-loads.md`. Copy its shape.

## The file

```js
window.FILMS = window.FILMS || {};
window.FILMS['<id>'] = {                       // id = the file name, lower-case-with-hyphens
  title: 'How a web page loads',               // title card, chips, overview scene
  unit: 'Part',                                // word on title cards and chips: "Part 2 of 4"
  voice: { ... },                              // see voice.md
  fonts: ['DM Sans:wght@500;700', 'JetBrains Mono:wght@500'],   // plus any a scene needs
  music: true,                                 // false for no background music
  accent: '#e8743b',                           // progress bar and title-card kicker
  chapters: [
    { scene: 'overview', label: 'How a web page loads', beats: [ ... ] },                 // unnumbered: label in the chip
    { scene: 'board', title: 'Find the server', desc: 'One line for the title card.',   // a part: numbered, gets a title card
      topics: ['DNS lookup', 'The hierarchy'],  // panel headings, picked by a beat's topic index
      hud: 'light',                             // 'dark' for dark scenes: chip and panel colours
      art: 'linocut',                           // optional atlas art style for the whole chapter
      set: { ... },                             // the scene's own options, documented at the top of its file
      beats: [
        { say: 'One spoken line.',              // the narration and the caption
          show: { focus: ['browser'] },         // the scene's cue: what to show while this line plays
          topic: 0,                             // optional: heading for this beat's panel
          panel: { kind: 'flow', items: ['Browser', 'Resolver', 'IP address'] } },   // optional diagram on the right
      ] },
  ],
};
window.FILM_PRONOUNCE = [[/\bDNS\b/g, 'D N S']];   // [pattern, how it is said]; captions keep the spelling
```

A chapter with `title` is a part. Start and end with an unnumbered `overview` chapter: `show: 'title'`, then `'parts'` to deal the part tiles in, and `'done'` on the closing line to tick them.

A beat lasts as long as its voiced line plus about 1.2 seconds (another 1.6 on a part's first beat, under the title card). Without a voiceover the length is estimated from the words.

A panel stays up for the beats after it until the chapter's next panel. Kinds:

| kind | fields |
| --- | --- |
| `code` | `lines: [...]`, optional `file` |
| `points` | `items: ['text' or ['text', tone]]` |
| `flow` | `items: [...]`, optional `vertical`, `hot` (index to highlight), `note` |
| `compare` | `left` and `right`: `{ head, tone, items }` |
| `badges` | `items: [[title, tone, subtitle?]]`, optional `mono` |
| `stack` | `items` bottom to top, optional `hot`, `note` |

Tones: `good`, `bad`, `info`, `warn`.

## Writing the lines

- **Source-bound.** Every fact in a `say` line, a panel or a scene label comes from the source documents. Rephrase for speech; add nothing. When the source is thin on a point, leave it out or ask the user.
- One idea per beat, 15 to 45 words. A part opens with one framing line, then a beat per idea. A topic that needs more than three beats is two topics.
- Write for the ear: short sentences, the subject first, no brackets. A list of three is said as a list; a list of six goes on a panel and the line names the pattern.
- Panels carry what the ear cannot hold: code, names, numbers, a sequence. They do not repeat the line word for word.
- Spell names the way they are written; put the spoken form in `FILM_PRONOUNCE`. Acronyms read best as spaced letters ("D N S"); some read better hyphenated ("A-P-Is"). Code names split at dots and capitals before voicing (`UserService.Api` becomes "User Service Api"), so map any that still trip the voice.
- A film for colleagues sounds like a colleague explaining: plain, specific, British English.
