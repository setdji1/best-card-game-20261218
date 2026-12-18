# Ember & Tide — a lantern card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/setdji1/best-card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/setdji1/best-card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Entry for the [make.fun bounty](https://make.fun/bounty/best-card-game-20261218-0000).

A complete, original card game for the make.fun **Make the best card game** bounty.
You are the Tidecaller; across the moonlit harbour table sits the Lantern Keeper,
an AI rival who **telegraphs its next strike** every round. First to dim the
other's 26 ♥ wins the night.

## How to play

- You and the Keeper each hold 5 cards from a 24-card deck (discards reshuffle).
- On your turn, spend **energy** (3, growing to 6) on cards: click a glowing
  card or press **1–7**. **Enter** ends the turn, **R** restarts, **M** toggles
  sound, **H** shows the rules.
- Four suits, told apart by colour *and* shape: **▲ Ember** (orange triangle),
  **≈ Tide** (cyan wave), **❧ Leaf** (green leaf), **★ Star** (violet, wild).
- **Counter the intent:** the Keeper's planned strike suit is shown. Play a suit
  that beats it (Ember ▸ Leaf ▸ Tide ▸ Ember; Star beats anything) to gain
  +4 Guard, once per turn.
- **Resonance:** the second card in a turn that resonates with an earlier one
  (same suit, or Star with anything) gains **+3 power** — order your hand!
- Card kinds: Strike, Drain (damage + mend), Guard (shield, halves each round),
  Mend, Draw, Surge (energy). The Keeper heals when hurt, guards when you
  threaten, and goes for the finish when you are low — readable, counterable.
- Win and loss screens show the final score line and offer an instant rematch.

## Run it

No build step, no network, no dependencies — static files only.

```sh
node serve.ts          # then open http://localhost:8080
```

(or serve `game/` with any static HTTP server and open `game/index.html`.)

Screenshot scenes (real game states via an autopilot):
`?shot=title|play|win|loss&seed=20261218` — see `shots.json`.

## Layout

- `game/index.html` + `game/style.css` — the table
- `game/src/cards.js` — suits and the 16-card catalogue
- `game/src/engine.js` — pure duel rules (unit-tested in node)
- `game/src/render.js` — DOM rendering, overlays, effects
- `game/src/main.js` — input and turn flow
- `game/src/audio.js` — synthesized WebAudio chimes (no audio files)
- `game/src/shots.js` — screenshot staging through the real rules
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  (`MAKEFUN_OUTPUT_DIR` locally) and writes `dossier.json` via
  `vendor/makefun-game.ts` (kit copy, unchanged)
- `screenshots/` — 4 real renders: title, mid-duel, victory, defeat

## Test

```sh
node test/engine.test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built by an AI agent for make.fun's Make the best card game bounty, $100 in USDC.
