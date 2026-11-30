# Silat Showdown

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vvtwentyfive/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vvtwentyfive/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

**Silat Showdown** — Arum the Swift versus Bimo the Mountain: a best-of-3 two-player fighting game where fast hands meet heavy blows, and every whiffed kick gets punished.

## How to play

Open `game/index.html` in desktop Chrome (static files, no network needed), or serve the folder: `python3 -m http.server 8080 --directory game`.

- **1 Player vs CPU** or **2 Players** on one keyboard — pick on the title screen (click, or press 1 / 2).
- **Player 1:** A/D move · W jump · S crouch · F jab · G kick · H Kiai Wave
- **Player 2:** Arrow keys move/jump/crouch · K jab · L kick · ; Kiai Wave
- **Block:** hold away from your opponent (crouch + away crouch-blocks). Blocked hits deal chip damage.
- **Esc / P** pauses. First to win 2 rounds takes the match.

Arum is quick with short reach; Bimo is slower with longer, heavier strikes. Jabs are fast and safe, kicks reach far but recover slowly, and the Kiai Wave controls space from range. Block, read the recovery, punish.

## Structure

Vanilla canvas 2D, no libraries. Source split one job per file under `game/src/`:

- `config.js` — field, physics, fighter and move data
- `input.js` — keyboard state with input buffering
- `fighters.js` — fighter body and state machine
- `combat.js` — rounds, timer, hit resolution, hitstop, winner
- `ai.js` — the CPU opponent
- `hud.js` — health bars, timer, round pips, banners
- `render.js` — stage, fighter poses, sparks, block shield
- `audio.js` — WebAudio-generated sound (no audio files)
- `shots.js` — deterministic screenshot staging (`?shot=start|play|end|vs&seed=1`)
- `main.js` — title/versus/pause screens and the game loop

MIT licensed. Built for the make.fun bounty "Make the best two-player fighting game".
