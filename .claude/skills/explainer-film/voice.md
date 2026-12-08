# Voice

The film's `voice` names a text-to-speech engine and its settings; `scripts/tts.mjs` documents every form. `scripts/voice.mjs <id>` voices each beat into `voice/<id>/`, and the player stretches each beat to fit its line.

## Engines and what their output may be used for

| engine | how to set it | licence of the voice output |
| --- | --- | --- |
| macOS `say` | `{ engine: 'say', voice: 'Daniel', rate: 185 }`; `say -v '?'` lists voices (en_GB: Daniel, Kate and others) | Apple's voices: drafts, timing and review only. Publish with another engine unless you have clear rights to redistribute that voice. |
| VoiceStudio, KittenTTS | `{ engine: 'voicestudio', model: 'kittentts', preset: 'expr-voice-3-f' }` | Apache-2.0 |
| VoiceStudio, Kokoro | `{ engine: 'voicestudio', model: 'mlx-audio', preset: 'bf_emma' }` (British: bf_emma, bf_isabella, bf_alice, bf_lily, bm_george, bm_lewis, bm_daniel, bm_fable) | Apache-2.0 |
| VoiceStudio, Qwen3-TTS VoiceDesign | voice designed from a free-text description | Apache-2.0 |
| VoiceStudio, OmniVoice | `instruct` keywords, or a saved `profile` cloned from a recording | CC-BY-NC: not for commercial published films |
| any local CLI or server | `{ engine: 'command', ... }` or `{ engine: 'http', ... }` | the model's own licence: read it before publishing |

VoiceStudio is a local open-source app (github.com/debpalash/VoiceStudio); everything runs on the user's machine, so script text never leaves it. Ask the user before downloading a model; some are several gigabytes. Check what is installed with `curl -s http://127.0.0.1:3900/engines/tts` (`available`, `preset_voices`, `supports_voice_design`). A published film needs a permissively licensed voice. Say so before the user grows attached to a voice they cannot publish with.

## Designing a voice with the user

1. **Brief.** Ask who the film is for and how it should sound: accent, pace, register, gender and age if they care, and any voice they already like. Write it back as a two-line voice brief and get a yes.
2. **Candidates.** Find what the machine has (above), keep only engines whose licence suits the film's use, and pick four to eight candidates that answer the brief. For voice-design engines, write the brief as the engine wants it. OmniVoice takes keywords for gender, age, pitch and accent (`voicestudio voices describe "<text>"` shows what it understood; words like "warm" are ignored). Qwen3-TTS VoiceDesign takes a free-text description.
3. **Samples.** Write `voice-samples/<id>.json` (shape in `voice-samples/example.json`) with a real passage from the script that includes its hardest words, run `node scripts/voice-samples.mjs voice-samples/<id>.json`, and give the user `http://127.0.0.1:8770/voice-samples/<id>/index.html`. Narrow down from their reactions with a second round around the closest.
4. **Lock.** A preset voice is stable from line to line. A designed voice drifts between lines on keywords alone: fix a `seed`, and for a whole film save it as a VoiceStudio voice cloned from about 15 seconds of the chosen sample with its exact text (`voicestudio voices clone --name ... --audio ... --ref-text ...`), then use `{ engine: 'voicestudio', profile: '<name>', seed }`. Keep the reference under the engine's limit (OmniVoice: 20 seconds); a longer one leaks stray syllables into lines.

Done when the user has picked a voice by ear and it is set in the film's `voice`.

## Voicing and checking

```bash
node scripts/voice.mjs <id>              # voices new and changed lines only
node scripts/voice.mjs <id> --redo-weak  # again, for lines the check scored below 0.85
node scripts/voice.mjs <id> --force      # every line
```

With a speech-to-text check (`check: 'voicestudio'`, the default for VoiceStudio voices, or a `check.command`), each sentence is voiced on its own and compared with what was heard. Engines that take a seed are retried with other seeds, and the best takes are joined. A weak score means a stutter, a leaked word or a garbled name; listen to each one. Speech-to-text cannot tell acronym spellings apart, so a low score on "C I" against "CI" may be fine.

When a word comes out wrong, map it in `FILM_PRONOUNCE` and voice again: spaced letters for acronyms ("G T P"), hyphens where they read better ("C-I", "A-P-Is"), a respelling for names ("Hellm" for Helm). Phonetic spellings such as "ay pee eye" read worse.
