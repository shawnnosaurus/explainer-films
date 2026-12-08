# Explainer films kit

This folder makes narrated 3D explainer films from documents. Use the `explainer-film` skill for any film work: a new film, a change to one, a voice, a check or an export. The skill lives at `skills/explainer-film/` (read `SKILL.md` first).

Serve this folder with `python3 -m http.server 8770 --bind 127.0.0.1` and open `player.html?film=<id>`. `vendor/` is third-party code: leave it unchanged, and put new scenes in `scenes/`.
