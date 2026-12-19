<div align="center">

# Red Hat Arcade Remix

**Learn open source tech by playing it.**

Free browser games about Linux, containers, Kubernetes, security and automation.<br>
No install, no sign-in, no tracking. Every game is one file that runs offline.

[**▶ Play now**](https://befields.github.io/arcade-remix/) · [Open Source edition](https://befields.github.io/arcade-remix/open/) · [Contribute](#contribute)

![Games: 9](https://img.shields.io/badge/games-9-ee0000?style=flat-square)
![Runs offline](https://img.shields.io/badge/runs-offline-151515?style=flat-square)
![Licence: Apache 2.0](https://img.shields.io/badge/licence-Apache%202.0-0066cc?style=flat-square)<br>
[![CI](https://github.com/befields/arcade-remix/actions/workflows/ci.yml/badge.svg)](https://github.com/befields/arcade-remix/actions/workflows/ci.yml)
[![CodeQL](https://github.com/befields/arcade-remix/actions/workflows/codeql.yml/badge.svg)](https://github.com/befields/arcade-remix/actions/workflows/codeql.yml)
[![Security](https://github.com/befields/arcade-remix/actions/workflows/security.yml/badge.svg)](https://github.com/befields/arcade-remix/actions/workflows/security.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/befields/arcade-remix/badge)](https://scorecard.dev/viewer/?uri=github.com/befields/arcade-remix)

[![The Red Hat Arcade Remix in dark mode: Operator Force's cartridge seated in the console with its title glowing, gameplay playing behind it, a Play now button and a shelf of game cartridges](docs/screenshots/hero.webp)](https://befields.github.io/arcade-remix/)

</div>

## Why it exists

Docs teach you what a command does. A game makes you use it under a timer, get it wrong, and try again until it sticks. Each game here takes one real skill, from typing Linux commands to signing a release, and turns it into a few minutes of play.

- **Every fact is checked** against the official documentation before a game ships.
- **Every game is open**: art, levels, questions and code all welcome contributions.
- **Every game stands alone**: download one HTML file and double-click it, even on a plane.

## The games

<table>
<tr>
<td width="33%" valign="top">
<a href="https://github.com/befields/gatekeeper-lumen-bay"><img src="hub/peeks/gatekeeper.webp" alt="Gatekeeper: Lumen Bay, the title screen over a dark 3D city, listing the eight districts and the networking each one teaches"></a>
<b><a href="https://github.com/befields/gatekeeper-lumen-bay">Gatekeeper: Lumen Bay</a></b><br>
<sub>Arcade · 5–10 min a district · Networking, Security, Ansible, OpenShift</sub><br>
A storm has taken the city offline. Bring its network back district by district in 3D, from the cables up, then hold the Gate until sunrise.
</td>
<td width="33%" valign="top">
<a href="https://github.com/befields/idempotent"><img src="hub/peeks/idempotent.webp" alt="Idempotent: a fleet of servers and an Ansible play"></a>
<b><a href="https://github.com/befields/idempotent">Idempotent</a></b><br>
<sub>Puzzle · 5–15 min · Ansible, Automation</sub><br>
Bring a fleet of servers to its desired state with a short Ansible play. Run it again: if nothing changes, you win the gold.
</td>
<td width="33%" valign="top">
<a href="https://github.com/befields/userland"><img src="hub/peeks/userland.webp" alt="Userland: the gatekeeper asks who you are, with a prompt to answer at"></a>
<b><a href="https://github.com/befields/userland">Userland</a></b><br>
<sub>Adventure · About 10 min an area, ten areas · Linux, RHEL</sub><br>
Walk a 3D Linux system. Ten areas take you from <code>whoami</code> to <code>systemctl</code>; shrines teach each command, and the things in your way ask questions you answer with it.
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://github.com/befields/operator-force"><img src="hub/peeks/operator-force.webp" alt="Operator Force: a 3D arcade shooter over hybrid infrastructure"></a>
<b><a href="https://github.com/befields/operator-force">Operator Force</a></b><br>
<sub>Shooter · 3–15 min · OpenShift, Edge, Ansible</sub><br>
Take back hybrid infrastructure in a 3D arcade shooter. Six stages, five weapon kits, a debrief quiz, and two players on one keyboard.
</td>
<td width="33%" valign="top">
<a href="https://github.com/befields/cluster-crossing"><img src="hub/peeks/cluster-crossing.webp" alt="Cluster Crossing: hopping across a 3D data stream"></a>
<b><a href="https://github.com/befields/cluster-crossing">Cluster Crossing</a></b><br>
<sub>Quiz · 3 min · OpenShift, Linux, Containers</sub><br>
Hop across traffic and a data stream in 3D, then jump into the gate with the right answer.
</td>
<td width="33%" valign="top">
<a href="https://github.com/befields/pod-hopper"><img src="hub/peeks/pod-hopper.webp" alt="Pod Hopper: a retro pixel crossing quiz"></a>
<b><a href="https://github.com/befields/pod-hopper">Pod Hopper</a></b><br>
<sub>Quiz · About 5 min · Open source, Linux, Kubernetes, Ansible</sub><br>
A retro pixel crossing quiz with chiptune music. Hop into the gate with the right answer; a fact card shows why after every gate, and a missed question comes back for a second try. Arcade, Daily Five and Survival modes.
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://github.com/befields/model-behavior"><img src="hub/peeks/model-behavior.webp" alt="Model Behavior: Hatbot, a small robot in a red fedora, in a puzzle room"></a>
<b><a href="https://github.com/befields/model-behavior">Model Behavior</a></b><br>
<sub>Puzzle · 5–30 min · AI</sub><br>
Hatbot collects true data cards, trains an AI model in the lab and walks it out through the gate. 25 rooms, each proven solvable.
</td>
<td width="33%" valign="top">
<a href="https://github.com/befields/exit-0"><img src="hub/peeks/exit-0.webp" alt="$ exit 0: a learning train of commands, each carriage with what it does"></a>
<b><a href="https://github.com/befields/exit-0">$ exit 0</a></b><br>
<sub>Typing · 2 min a train · Linux, Containers, OpenShift, Ansible</sub><br>
Study a train of commands and what each one does, then name the command for each job as the carriages depart. Eight trains from Linux basics to deep cuts, then the 60-second Expert rush.
</td>
<td width="33%" valign="top">
<a href="https://github.com/befields/command-quest"><img src="hub/peeks/command-quest.webp" alt="Command Quest: the Operator facing an enemy on Shell Street"></a>
<b><a href="https://github.com/befields/command-quest">Command Quest</a></b><br>
<sub>Typing · up to 15 min a world · Linux, Bash, Permissions, Services</sub><br>
Five worlds, from Shell Street to Service Harbor. Beat each enemy by typing a real Linux command in a simulated shell.
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://github.com/befields/reconcile"><img src="hub/peeks/reconcile.webp" alt="Reconcile: Tower Defense title screen, an arched logo and Play menu in front of a 3D volcano island"></a>
<b><a href="https://github.com/befields/reconcile">Reconcile</a></b><br>
<sub>Tower defense · About 5 min a chapter · Kubernetes, OpenShift</sub><br>
Don't fix towers by hand: change the plan, and the robot builds until reality matches. Ten chapters, from pods to autoscaling, with a Field Guide that teaches each idea before it's asked.
</td>
<td width="33%" valign="top">
<a href="https://github.com/befields/one-button"><img src="hub/peeks/one-button.webp" alt="One Button: the title screen, a lighthouse island with server towers and a big red Start button"></a>
<b><a href="https://github.com/befields/one-button">One Button</a></b><br>
<sub>Puzzle · About 10 min a night · Ansible, Automation</sub><br>
Keep the Lantern Isles lit for the Starlight Festival. Fix servers by hand until you can't keep up, then automate them night by night, up to one workflow that runs Festival Night.
</td>
</tr>
</table>

Click a screenshot to open that game's repository, or [play them all in the arcade](https://befields.github.io/arcade-remix/).

## Two editions, one codebase

<table>
<tr>
<td width="50%" valign="top">
<a href="https://befields.github.io/arcade-remix/"><img src="docs/screenshots/light.webp" alt="The Red Hat edition in light mode, with Reconcile in the console"></a>
<b>Red Hat Arcade Remix</b><br>
The official Red Hat logo and fonts, in dark or light.
</td>
<td width="50%" valign="top">
<a href="https://befields.github.io/arcade-remix/open/"><img src="docs/screenshots/open-edition.webp" alt="The Open Source edition with its own mark, with Pod Hopper in the console"></a>
<b>Open Source Arcade Remix</b><br>
Its own mark, neutral wording, and each game's general edition.
</td>
</tr>
</table>

<img align="right" width="200" src="docs/screenshots/phone.webp" alt="The arcade on a phone, with Command Quest in the console">

### Plays everywhere

- **Phone, tablet or desktop.** The layout reflows; touch, mouse, keyboard and gamepad all work.
- **Remix Radio.** Turn on sound for background music: chill, upbeat, boss and retro game channels of instrumental CC0 tracks, shuffled, with a skip button. It starts on retro game and remembers the channel you pick. It's off until you turn it on, and pauses while a game plays.
- **Keys:** `←` `→` browse · `Enter` play · `C` contribute · `L` light or dark · `M` pause motion.
- **Accessible by default.** Reduced-motion settings are respected and every control has a label.
- **Offline.** Each game is a single HTML file. Grab one from `games/` and double-click it.

<br clear="right">

## Contribute

Each game lives in its own repository, and the **Contribute** button on every game links there. New questions, levels, art, translations and fixes are all welcome; see each repository's `CONTRIBUTING.md`.

This repository holds the arcade page and the built game files. To help with the site itself, see [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Build the site

```bash
node tools/build.mjs --public   # what gets published: dist/index.html plus games/<id>.html
node tools/build.mjs            # review build: every design and look, with a design switcher
node tools/build.mjs --preview  # also includes games not yet public
node tools/build.mjs --public --brand open --out dist-open   # the general edition, Open Source Arcade Remix
python3 -m http.server -d dist  # then open http://localhost:8000
npm ci && npm test              # browse both editions and open a game in headless Chrome
```

Every push and pull request runs on GitHub-hosted runners: **CI** clones every game from its repository, builds both editions, scans the result for private text and plays it in headless Chrome; **CodeQL** and **Security** (dependency review and a gitleaks secret scan, plus an OWASP ZAP baseline scan of the published site that runs on pushes to main and weekly) look for security problems; **OpenSSF Scorecard** checks the project's own practices. To report a security problem, see [`SECURITY.md`](SECURITY.md).

- **Two editions.** `--brand redhat` (the default) is Red Hat Arcade Remix, with the official logo. `--brand open` is Open Source Arcade Remix: its own mark, neutral wording, and each game's general edition (`sourceOpen` in `hub/games.json`) with its own screenshots, clips and title stills in `hub/peeks-open/` and `hub/clips-open/`, taken from the general builds so no Red Hat logo shows. A game with no general edition yet is left out of the general arcade, and the build fails if a Red Hat logo turns up in it.
- **The design** is Remix Console: `designs/remix/` (`body.html`, `style.css`, `app.js`), on the shared core in `hub/core/` (play cabinet, Contribute panel, settings, keys). The hero plays each game's title still and gameplay clip, in both editions: `hub/clips/` for Red Hat, `hub/clips-open/` for the general edition. The build fails if a game is missing any of them, so the editions stay the same apart from branding.
- `designs/shell.html`: the page shell. `hub/games.json`: the catalog. `hub/peeks/`: game screenshots (`hub/peeks-open/`: the general editions'). `hub/clips/` (`hub/clips-open/`): the hero's gameplay clips and title stills. `tools/capture-media.mjs` captures all of these for both editions the same way (settings per game in `tools/capture-media.json`; it needs Chrome with a GPU, ffmpeg and ImageMagick). `docs/screenshots/`: the images in this README. `hub/music/`: Remix Radio's tracks, their list (`tracks.json`) and credits (`CREDITS.md`).
- Other designs kept for reference: `designs/{cabinets,bento,map,magazine}/`, the Console variants (Console Neon Glass was the design before Remix Console), and the first design in `hub/hub.*` with its looks.
- `brand/`: the official Red Hat logo, the Red Hat hat (the tab icon) and Red Hat fonts, unaltered (see `brand/SOURCES.md`).

## Publish (maintainers only)

The live site is the `gh-pages` branch. Publish the build CI made and tested, not a local one. CI clones every game fresh from its repository, so its build always has the current games, and its `npm test` has already played both editions. Local copies of the games can fall behind without anyone noticing.

1. Merge to `main` and wait for the **CI** run on that commit to pass.
2. Download that run's built site (CI keeps it for 7 days; for an older commit, run CI again from the Actions tab):

   ```bash
   run=$(gh run list --workflow ci.yml --commit "$(git rev-parse origin/main)" --status success --limit 1 --json databaseId --jq '.[0].databaseId')
   gh run download "$run" --name site --dir /tmp/site
   ```

3. In a worktree of `gh-pages`, copy `/tmp/site/dist/` to the root and `/tmp/site/dist-open/` to `open/` without deleting anything else (keep `.nojekyll`). Commit as `Publish: CI's tested build of <commit> (run <run id>)` and push.

## Licences

The site code, designs, screenshots and text: Apache License 2.0 (`LICENSE`); to help, see `CONTRIBUTING.md`. Each game has its own repository and licence, and the files in `dist/games/` come from those. Red Hat fonts: SIL Open Font License 1.1 (`brand/fonts/OFL-LICENSE.txt`). The Red Hat logo and hat are trademarks of Red Hat, Inc. and aren't covered by an open source licence. The Open Source Arcade Remix mark in `brand/open/` is original and under Apache 2.0. Remix Radio's tracks in `hub/music/` are CC0 1.0, by the artists credited in `hub/music/CREDITS.md`.
