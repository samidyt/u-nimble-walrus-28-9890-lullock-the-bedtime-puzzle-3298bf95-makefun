# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun competition](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![make.fun rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/samidyt/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95-makefun/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![make.fun reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/samidyt/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95-makefun/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is a complete, original, playable web app for desktop Chrome — static
files only, no install, no network. One session is one slow rotating puzzle
that gradually dims and quiets, and ends on a short breathing cue. There is
no score, no timer, no fail state and no fast action: a calm wind-down for an
adult who plays to switch off.

## How to play

Open `game/index.html` through any static server (`node serve.ts`, then
http://localhost:8080) and click or press Space to begin.

- **Drag the ring** with the mouse (or a finger) to turn it — slowly. The
  ring also drifts on its own at a gentle pace, and **← / →** nudge it.
- Eight crescent shards ride the ring. When a shard meets its home notch on
  the outer dial, it settles there, glowing, with a soft chime.
- As shards settle, **the room dims and the night hum quiets** — gradually,
  never in a jump.
- When the last shard settles, the puzzle rests and a **breathing cue**
  closes the night: three slow breaths, in for four seconds, out for six,
  then "Goodnight."
- **M** hushes the hum. **R** begins another slow night after the cue.

## The session, in four pictures

1. `1-start.jpg` — the night begins, dusk-bright, shards scattered.
2. `2-settling.jpg` — half the shards settled, the room half dimmed.
3. `3-dusk.jpg` — seven shards home, the room nearly dark.
4. `4-breath.jpg` — the closing breathing cue, mid-inhale.

## Layout

- `game/index.html` — the page; `game/src/main.js` — the session loop.
- `game/src/config.js` — tuning: drift, dimming curve, breath timing.
- `game/src/puzzle.js` — the ring, shards, settling, progress.
- `game/src/render.js` — the canvas art: sky, stars, moon, ring, veil.
- `game/src/audio.js` — the synthesised night hum and settle chime.
- `game/src/breath.js` — the closing breathing cue.
- `game/src/input.js` — drag and keyboard input, always gentle.
- `game/src/shots.js` — the four staged screenshot scenes.
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes
  `dossier.json` with the vendored `vendor/makefun-game.ts`).
- `screenshots/` — the four entry screenshots, real renders of the app.
