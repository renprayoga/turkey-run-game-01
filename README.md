# Pardon Run — Giblet's Last Thanksgiving

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/renprayoga/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/renprayoga/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Pardon Run** is an original 2D turkey-escape runner that plays offline in
a desktop browser from static files — no network requests, no libraries, no
build step. Giblet the turkey has to run 1,200 m across Maple Hollow Farm
to the Pardon Gate before Farmer Jed catches him for Thanksgiving dinner.

The farm is one procedural place, the same every time for a given seed:
a red barn at the start line, rolling hills, pine ridges, pumpkin patches,
fence runs and falling autumn leaves under a low sunset sun. Every pixel
is drawn in code on canvas, and every sound is synthesized with WebAudio.

The chase is the game. Farmer Jed runs a fixed gap behind Giblet, and that
gap is the real health bar:

- **Jump** the fences and hay bales (Space / ↑ / W, or click). A second
  jump in the air clears the tall hay.
- **Time the oven** — its flames roar for 1.6 s, then die to embers for
  1.2 s. Pass while it is low, or jump clean over it.
- **Slide** under the flying carving knives (↓ / S). They sweep across at
  head height in a sine arc.
- **Dash** through the straights (Shift / →) and grab **corn** (+100,
  pushes Jed back), **golden feathers** (+1 life) and the rare **gravy
  boat** (3 s of slow-motion invulnerability).
- **Mud** slows you down and lets Jed close in. A hit costs a life and
  12 m of gap; a clean jump earns gap back. Three grabs and you are
  dinner — reach the gate and you are pardoned.

HUD: score, metres left to the gate, lives (hearts), speed, a farmer-gap
danger bar that flashes red when Jed is close, and a progress bar showing
turkey, farmer and gate. Title screen, pause (P), caught and escaped end
screens with restart, best score, and mute (M). The game pauses itself
when the tab is hidden.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshots are deterministic: `?shot=start|play|chase|escaped&seed=1`
stages a fixed moment and sets `window.__shotReady`; `?seed=N` replays
the same farm. `?selftest=1` auto-plays a full run and reports the
result on `window.__selfTest`.

## Layout

- `game/index.html` — the page; `game/src/main.js` boots the loop
- `game/src/config.js` — every tuning number in one place
- `game/src/random.js` — seeded RNG (mulberry32) + value noise
- `game/src/world.js` — seeded scenery and the obstacle/pickup schedule
- `game/src/turkey.js` — player physics and procedural drawing
- `game/src/farmer.js` — the chaser AI and drawing
- `game/src/hazards.js` — oven, knife, fence, hay, mud + collisions
- `game/src/audio.js` — procedural WebAudio effects (no audio files)
- `game/src/render.js` — sky, parallax, ground, HUD and screens
- `game/src/shots.js` — deterministic screenshot staging + auto-player
- `game/src/input.js` — keyboard + mouse
- `main.ts` — hands game/ + screenshots/ in and writes dossier.json
- `serve.ts` — tiny static server for local play
- `shots.json` — the four screenshot queries
- `vendor/makefun-game.ts` — the kit's copy, unchanged
