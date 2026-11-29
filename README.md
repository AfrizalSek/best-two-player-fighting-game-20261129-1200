# Wayang Clash — Duel of Shadows

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/AfrizalSek/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/AfrizalSek/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete two-player fighting game, built for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200). Two shadow puppets duel on a dark kelir screen: Aruna, the golden zoner who throws sun orbs, against Bayu, the crimson rusher whose storm lunge hits three times. Best of 3 rounds, 60-second timer, fighter select, VS CPU (Easy / Normal / Hard) and 2-player mode on one keyboard. Raw canvas, no dependencies, no network requests, synthesized WebAudio sound.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) and press 1–4 on the title screen.

| | Player 1 | Player 2 |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block (hold away) | S / hold A away | ↓ / hold ← away |
| Jab | F | , |
| Heavy | G | . |
| Special (50 meter) | H | / |
| Throw | V | M |
| Feint | B | N |

- **Up + Heavy** = uppercut (launcher, anti-air). **Down + Heavy** = sweep (low — beats a standing block, knocks down). **Double-tap ←/→ then jab** = dash attack. **R** = rematch, **P** = pause, **M** = mute.
- Block rules: standing block stops mid and overhead, not low; crouch block stops mid and low, not overhead. Throws are unblockable. Blocked hits deal 1 HP chip damage.
- Meter builds when you hit, block, or take damage. Special costs 50.

## Frame data (startup / active / recovery · range · damage)

### Aruna — Penjaga Sinar (zoner, projectile)

| Move | Frames | Range | Dmg | Type |
|---|---|---|---|---|
| Tepis (jab) | 4 / 3 / 8 | 78 | 5 | mid |
| Sabet (heavy) | 11 / 4 / 16 | 96 | 10 | mid |
| Tanduk Langit (uppercut) | 9 / 5 / 18 | 70 | 11 | mid, launcher |
| Sapuan (sweep) | 10 / 4 / 18 | 105 | 8 | low, knockdown |
| Tubruk (dash attack) | 8 / 4 / 14 | 110 | 9 | mid, lunge |
| Rangkul (throw) | 5 / 2 / 20 | 72 | 12 | throw |
| Sinar Aruna (special) | 14 / 1 / 22 | — | 14 | projectile |

### Bayu — Penyerbu Badai (rusher, lunging multi-hit)

| Move | Frames | Range | Dmg | Type |
|---|---|---|---|---|
| Tusuk (jab) | 3 / 3 / 7 | 72 | 4 | mid |
| Hantam (heavy) | 13 / 5 / 19 | 100 | 13 | mid |
| Badai Naik (uppercut) | 8 / 6 / 20 | 74 | 12 | mid, launcher |
| Guling (sweep) | 9 / 4 / 17 | 100 | 7 | low, knockdown |
| Terjang (dash attack) | 7 / 5 / 13 | 120 | 10 | mid, lunge |
| Banting (throw) | 5 / 2 / 20 | 72 | 14 | throw |
| Serbuan Bayu (special) | 10 / 12 / 26 | — | 6 × 3 | lunge, 3 hits |

Feint (B / N): a fake jab with no hitbox — bait a block, then throw.

## Feel

Hitstop 3–9 frames scaled per move, hit sparks, screen shake, floating damage numbers, KO slow-motion, block sparks with chip damage, and synthesized WebAudio effects (no audio files).

## Structure

- `game/index.html` — page + canvas
- `game/src/config.js` — constants, fighters, controls
- `game/src/moves.js` — frame data for both fighters
- `game/src/fighter.js` — fighter state machine + physics
- `game/src/combat.js` — hit resolution, projectiles, rounds, timer
- `game/src/input.js` — keyboard, dash, input buffer
- `game/src/ai.js` — CPU opponent (Easy / Normal / Hard)
- `game/src/effects.js` — sparks, damage numbers, screen shake
- `game/src/audio.js` — synthesized WebAudio SFX
- `game/src/render.js` — stage + shadow-puppet renderer
- `game/src/hud.js` — health/meter/timer, banners, title + select screens
- `game/src/shots.js` — staged screenshot poses (`?shot=cover|special|block|ko`)
- `game/src/main.js` — game loop + screen flow
- `main.ts` — entrypoint: copies `game/` + `screenshots/` to `/output`, writes `dossier.json`
- `screenshots/` — 4 staged renders of the game's own code

## License

MIT — see LICENSE.
