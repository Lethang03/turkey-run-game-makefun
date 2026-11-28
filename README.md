# Gobble Run — a Thanksgiving escape game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Lethang03/turkey-run-game-makefun/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Lethang03/turkey-run-game-makefun/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Run** is an original 2D canvas game: you are a turkey on Thanksgiving
morning, and Farmer Gus has decided you are dinner. Outrun him across the
farmyard, the barn and the kitchen, dodge his carving knives and the hot oven,
eat corn to open each forest gate, and escape into the woods — then keep
running in the Endless Forest, where Gus only gets faster.

## How to play

- **Move** — Arrow keys / WASD, or hold the mouse to steer toward the pointer.
- **Dash** — Space, Shift, or click / tap. A dash bumps Gus away if he is close.
- **Hide** — stand still inside a hay bale and Gus loses your scent and searches
  your last seen spot. Step out (or let him get close) and he spots you.
- **Eat corn** — each stage's gate stays locked until you eat enough corn
  (4 in the farmyard, 5 in the barn, 6 in the kitchen). Corn eaten quickly
  chains into a **combo** worth up to 2.5× score; taking a hit breaks the chain.
  Golden corn scares Gus off for a few seconds.
- **Power-ups** — a golden **feather shield** blocks the next hit outright;
  a red **chilli pepper** makes you 35% faster for 5 seconds. One spawns
  every 11 seconds, alternating.
- **Dangers** — Gus chases, corners you near the gate and throws carving knives;
  knives also rain from above; lingering in the oven's glow burns you.
- **Lives** — 3 hearts. Lose them all and you are CAUGHT; reach the kitchen's
  forest gate and you are ESCAPED. Press **R** or click to run again, **P** to
  pause, **M** to mute.
- **Endless Forest** — after escaping, press **E** (or click the green button)
  to keep the same run going in a fourth stage with no gate: Gus speeds up
  every 25 seconds, knives rain harder, and the run ends only when you are
  caught. Your score, corn and clock carry over.

## The game

- Four stages with rising difficulty: farmyard → barn → kitchen → Endless
  Forest, each with its own oven placement, more knives and a faster, bolder
  farmer — and the forest keeps raising the stakes every level.
- Score from corn, combos, stage bonuses and escape time; distance run and
  lives on the HUD, plus the combo, shield / chilli status and endless level.
- Title, pause, caught and escaped screens with restart; the end screens show
  a full run scorecard (score, corn, time, furthest stage, best combo,
  power-ups, dashes, times spotted, endless level).
- All art is drawn in code with canvas vector shapes (turkey, farmer, farm,
  oven, knives, feather, chilli — no images) and all sounds are synthesized
  live with WebAudio (gobble, flap, alarm, sizzle, power-up chime, shield
  clang, level fanfare, victory — no audio files). No network requests:
  the game runs fully offline from its own files.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in desktop Chrome. No build step: `game/`
is plain static files.

## Layout

- `game/index.html`, `game/style.css` — page and frame
- `game/src/config.js` — tuning numbers and the four stage layouts
- `game/src/world.js` — the simulation: turkey, farmer AI, knives, oven, corn
- `game/src/powerups.js` — the feather shield and chilli burst pick-ups
- `game/src/endless.js` — the Endless Forest: level-ups and rising difficulty
- `game/src/runstats.js` — the per-run tally and the end-screen scorecard
- `game/src/render.js` — all canvas vector drawing and the screens
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/input.js` — keyboard, mouse and touch input
- `game/src/shots.js` — screenshot staging (plays the real game with an autopilot)
- `game/src/main.js` — game loop and screen state machine
- `main.ts` — the make.fun entrypoint: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game: title, endless play, caught, escaped

---

<sub>Entered on [make.fun](https://make.fun/?ref=15dh68ty&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
