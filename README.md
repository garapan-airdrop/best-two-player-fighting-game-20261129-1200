# Ember Clash

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/garapan-airdrop/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/garapan-airdrop/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

**Ember Clash** is an original two-player fighting game that runs entirely in
the browser — no build step, no network, no assets: every fighter, the stage,
and every sound are drawn and synthesized in code.

Two fighters meet in the Ember Arena for a best-of-3 match (60-second rounds).
Four original fighters — **Ember** (balanced fire brawler), **Gale** (fast,
long-reach wind dancer), **Rook** (slow, heavy stone fortress), and **Nyx**
(tricky shadow dasher) — each with distinct light/heavy attacks (different
reach and recovery), block, dash, jump, and a meter-powered special. Blocking
takes chip damage, a low-health fighter builds meter twice as fast (comeback),
and hits land with hitstop, sparks, and screen shake. A KO ends in slow
motion.

## How to play

```sh
node serve.ts
```

Then open <http://localhost:8080/> in desktop Chrome.

- **Player 1:** A/D move · W jump · S block · F light · G heavy · F+G special
- **Player 2:** Arrow keys · K light · L heavy · K+L special
- Double-tap forward to dash. First to win 2 rounds takes the match.
- Or play solo: pick **VS CPU** on the title screen (Easy / Normal / Hard).

## Layout

- `game/index.html` — the page (canvas 1280×720, classic scripts, no modules)
- `game/src/config.js` — tuning + the four fighters' data
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/input.js` — keyboard state + per-player controls
- `game/src/fighter.js` — fighter state machine, attacks, block/chip, meter
- `game/src/ai.js` — CPU opponent, three difficulty levels
- `game/src/world.js` — match flow: rounds, timer, hitstop, shake, slow-mo KO
- `game/src/render.js` — procedural vector art: stage, fighters, HUD, sparks
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files)
- `game/src/shots.js` — staged scenes for screenshots (`?shot=start|play|end`)
- `game/src/main.js` — game loop + screens (title / select / fight / winner)
- `main.ts` — make.fun entrypoint: copies `game/` + `screenshots/` and writes
  `dossier.json`
- `serve.ts` — tiny static server for local play

## Screenshots

Staged deterministic renders of the game itself (`?shot=…&seed=1`):

1. `1-start.jpg` — title + character select
2. `2-play.jpg` — mid-fight: a heavy lands, sparks fly, health bars drop
3. `3-end.jpg` — K.O. and the match winner

## License

MIT — see [LICENSE](LICENSE).

---

Built for the make.fun bounty
[best-two-player-fighting-game-20261129-1200](https://make.fun/c/best-two-player-fighting-game-20261129-1200?ref=jjqnkn84).
