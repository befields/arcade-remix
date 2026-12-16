# Red Hat Arcade Remix

Free browser games about Red Hat and open source technology: Linux, containers, Kubernetes, security and automation. Every game is one offline HTML file, every fact is checked against the official docs, and every game is open for contributions.

## Play
Open the site, pick a game, press **Play**. Each game also works on its own: download it from `games/` and double-click it.

## Contribute
Each game lives in its own repository; the **Contribute** button for each game links there. This repository only holds the arcade page and the built game files.

## Build the site
```bash
node tools/build.mjs --public   # what gets published: dist/index.html plus games/<id>.html
node tools/build.mjs            # review build: every design and look, with a design switcher
node tools/build.mjs --preview  # also includes games not yet public
node tools/build.mjs --public --brand open --out dist-open   # the general edition, Open Source Arcade Remix
python3 -m http.server -d dist  # then open http://localhost:8000
```
- Two editions from one codebase. `--brand redhat` (the default) is Red Hat Arcade Remix, with the official logo. `--brand open` is Open Source Arcade Remix: its own mark, neutral wording, and each game's general edition (`sourceOpen` in `hub/games.json`) with the general screenshots in `hub/peeks-open/`. A game with no general edition yet is left out of the general arcade, and the build fails if a Red Hat logo turns up in it.
- The site is the **Console Neon Glass** design: `designs/console/` (`body.html`, `style.css`, `app.js`, `v-neonglass.css`), on the shared core in `hub/core/` (play cabinet, Contribute panel, settings, keys).
- `designs/shell.html`: the page shell. `hub/games.json`: the catalog. `hub/peeks/`: game screenshots (`hub/peeks-open/`: the general editions').
- Other designs kept for reference: `designs/{cabinets,bento,map,magazine}/`, the other Console variants, and the first design in `hub/hub.*` with its looks.
- `brand/`: the official Red Hat logo and Red Hat fonts, unaltered (see `brand/SOURCES.md`).

Keys: `←` `→` browse · `Enter` play · `C` contribute · `L` light or dark · `M` pause motion. A gamepad works too. Reduced-motion settings are respected.

## Licences
The site code, designs, screenshots and text: Apache License 2.0 (`LICENSE`); to help, see `CONTRIBUTING.md`. Each game has its own repository and licence, and the files in `dist/games/` come from those. Red Hat fonts: SIL Open Font License 1.1 (`brand/fonts/OFL-LICENSE.txt`). The Red Hat logo is a trademark of Red Hat, Inc. and isn't covered by an open source licence. The Open Source Arcade Remix mark in `brand/open/` is original and under Apache 2.0.
