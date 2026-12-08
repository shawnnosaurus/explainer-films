# Export

The player's **Export video** button plays the film from the start at normal speed and records the picture with every sound (voice, music, effects). It saves `<id>.mp4` (H.264 and AAC) in current Chrome and Edge, or `<id>.webm` in browsers that cannot record MP4. Recording takes as long as the film. Captions are included when the Captions box is ticked; untick it for a clean picture.

## The user exports (simplest)

Tell the user: open `http://127.0.0.1:8770/player.html?film=<id>` in Chrome or Edge, click **Export video**, and leave the tab in front, with nothing heavy running, until the file appears in their downloads. A busy or slow machine drops frames, which shows as stutter in the file.

## You export, with playwright-cli

```bash
playwright-cli -s=film open "http://127.0.0.1:8770/player.html?film=<id>"
playwright-cli -s=film eval "JSON.stringify(window.exportFormat())"   # expect a video/mp4 type
playwright-cli -s=film snapshot | grep "Export video"                  # the button's ref
playwright-cli -s=film click <ref>
playwright-cli -s=film eval "JSON.stringify(window.exportState())"    # recording, t and duration; repeat until recording is false
```

Click the button rather than calling `startExport()`: the click lets the page start its sound. When `recording` turns false, playwright-cli reports the download; it saves it under `.playwright-cli/` in the folder you ran it from. Move the file into `exports/`.

## Checking the file

Done means the whole file is right. Open it in QuickTime or the user's video player, not through the kit's server: Python's server cannot answer range requests, so a browser shows the wrong length and cannot seek there. On macOS, `afinfo <file>` prints the sound track's length, which should match the player's duration within a second. Look at the start, a chapter change and the end, and listen for voice and music in sync with the captions. If it stutters, export again on a quieter machine, or have the user export it themselves. Expect about 30 MB a minute.

A frame-exact export (render each frame offline, then encode) would remove stutter, but needs an MP4 muxer library or ffmpeg. Both are new software that has to go through the organisation's vetting before use, so ask the user before adding either.
