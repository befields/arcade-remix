# Contributing to the Arcade Remix

This repository holds the arcade page: the catalog, the Remix Console design and the build. Each game lives in its own repository; to change a game, contribute there (the Contribute button on each game links to it).

## Good ways to help

- Accessibility fixes: keyboard, screen readers, contrast, reduced motion
- Phone and tablet layout fixes
- Translations of the page text
- Catalog corrections in `hub/games.json`

## Build and test

```bash
node tools/build.mjs --public                                # Red Hat Arcade Remix -> dist/
node tools/build.mjs --public --brand open --out dist-open   # Open Source Arcade Remix -> dist-open/
python3 -m http.server -d dist                               # then open http://localhost:8000
```

The build needs each game's built file under `sources/` (see `source` and `sourceOpen` in `hub/games.json`). Check both editions in dark and light, on a phone width and a wide screen.

## House rules

- One offline page: CSS, scripts, fonts and images inlined. No network calls, no tracking, no external scripts.
- The Red Hat edition uses the official logo unaltered; the general edition shows no Red Hat logo. The build checks this.
- Original art and ideas only. The one exception is Remix Radio's music: instrumental tracks released under CC0, each listed in `hub/music/tracks.json` and credited in `hub/music/CREDITS.md`. Remix Radio stays off until the visitor turns sound on, and each track is a separate file, loaded only while it plays.
- Keyboard, touch, light and dark modes, and Pause motion must keep working.

## Licence

By sending a pull request you agree that your contribution is licensed under the Apache License 2.0, the same as the rest of this repository (see `LICENSE`).
