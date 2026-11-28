# gobble-run-turkey-escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/hellolucyheart/gobble-run-turkey-escape/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/hellolucyheart/gobble-run-turkey-escape/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Run — The Great Turkey Escape.** Thanksgiving is coming and you are the main
course. Play a very determined turkey in a side-scrolling escape across a sunset farm:
the farmer and his net gain on you every second, ovens and fences block the track, and
carving knives come flying at head height. Jump the ovens, duck the knives, grab corn
to keep your legs (and buy back distance from the farmer), and cover 420 metres to
burst through the barn gate to freedom.

- **Controls:** Space / click / W / ↑ to jump — press again mid-air for a wing-flap
  double jump. ↓ / S to duck under knives, or to dive faster while airborne.
- **HUD:** score, corn count, escape progress to the barn gate, distance, lives, and a
  farmer-pressure bar that shows how close the net is.
- **Screens:** title, the run itself, and caught / escaped endings, both with restart.
- **Deterministic:** the simulation runs on fixed steps from a seeded random source, so
  the same seed and inputs always play out the same run. The screenshots in
  `screenshots/` are the game's own staged scenes (`?shot=...&seed=7`, see `shots.json`),
  rendered by its own code in a browser.

Everything is drawn with canvas shapes — no image assets, no network requests, no build
step. The source is split by job: `game/src/world.js` (simulation), `game/src/render.js`
(drawing), `game/src/input.js`, `game/src/audio.js` (synthesized blips, no audio files),
`game/src/random.js` (seeded RNG) and `game/src/config.js` (tuning). `main.ts` is the
hand-in program: it copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.

## Run it

```sh
node serve.ts   # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in in out/
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=68wvraae&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
