# makefun-best-kart-racer-game-20261222-1600

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Tiannuryadins/makefun-best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Tiannuryadins/makefun-best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**SHIFTLINE GRAND PRIX — the circuit rebuilds itself every lap, so bank your drift before the road moves — 24 layouts, 6 surfaces, 6 weathers, 12-race championship, 144 medals, 12 karts.**

Drift through a corner to charge a three-tier bank. Cross a glowing timing
beam clean to cash it as boost and coins. Spin or wall-tap and the whole
bank burns. Then the lap turns — and the circuit rebuilds itself under the
field: apexes move, corners tighten or open, and the shortcut gate flips
open or shut. The road you learned is gone; bank early or gamble.

## Scope (all of it real, all of it in `game/src/catalog.js`)

| System | Count | Detail |
| --- | --- | --- |
| Circuits / layouts | 12 / 24 | every circuit forward and reverse, named places |
| Surfaces | 6 | Tarmac, Red Clay, Gravel, Cobble, Sandwash, Frostglass — each with its own grip, drag and drift charge |
| Weathers | 6 | Clear Noon, Golden Dusk, Monsoon Rain, Sea Fog, Night Neon, Dust Gale — grip, wind, rain, fog |
| Championship | 12 races | points to 10th, calendar, standings, trophy rank |
| Medals | 144 | 12 kinds × 12 races: winner, podium, banker, comeback, gate runner… |
| Rivals | 11 named | personalities: skill, nerve, spite, line habit (Mira Voss, Kobo Tanaka, Zara Quill…) |
| Items | 6 | Ember Boost, Seeker Firefly, Tar Slick, Bubble Shield, Spring Coil, Magnet Bell — comeback-weighted odds |
| Garage upgrades | 8 × 3 levels | engine, tyres, drift vanes, boost tank, armour, magnet, slipstream fin, rain kit |
| Named corners | up to 6 per circuit | graded S/A/B/C against a par speed every pass |
| Timing beams | 8 per lap | where the drift bank cashes in |

Plus: drift boost, slipstream tow, shortcut gate, coin lines, minimap,
standings tower, pause/restart, mouse steering, and a fully synthesised
WebAudio soundtrack (engine, drift hiss, bank chimes, shift klaxon).

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or hand it in / build the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

- **WASD / arrows** drive · **SPACE** drift · **E or click** use item
- **Mouse**: hold and point to steer · menus are clickable
- **P / Esc** pause · **R** restart · **M** mute · **Enter** starts

## How the systems work

- `game/src/catalog.js` — every named thing and count; the title numbers
  are computed from these tables, never typed twice.
- `game/src/track.js` — Catmull-Rom centrelines, surface zones, named
  corners, item crates, coin lines, the shortcut gate, and the SHIFT
  morph between the two road variants.
- `game/src/kart.js` — physics per surface/weather, the drift bank,
  slipstream, spins, boosts, kart-on-kart shoving.
- `game/src/ai.js` — the 11 rivals: racing line, nerve braking, drift
  banking, gate hunting, spite-driven item use, mild rubber-banding.
- `game/src/race.js` — grid, countdown, laps, beams, corner grades,
  comeback item draw, projectiles, positions, championship, medals.
- `game/src/render.js` / `hud.js` / `screens.js` — world, HUD, and the
  title/garage/calendar/results meta game.
- `game/src/audio.js` — WebAudio synthesis; no audio files anywhere.

The game is static files under `game/`, offline, no build step, no network.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
