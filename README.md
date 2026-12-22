# Neon Harbor Drift

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/rianalfzy/neon-harbor-drift/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/rianalfzy/neon-harbor-drift/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

A complete kart racer that plays offline in a desktop browser: eight karts
on a rain-slick neon harbour circuit of container yards, gantry cranes,
warehouses and moored boats. Drift through the bends to charge a boost,
grab item boxes (neon boost, harbour magnet, oil barrel, bubble shield,
seagull drone), risk the container-alley shortcut, and cross the
start/finish gantry first after three laps.

## Play

Serve the game folder with any static server, or run the bundled one:

```sh
node serve.ts
# open http://localhost:8080
```

Controls: WASD / arrows drive, SHIFT drifts (release for boost),
SPACE / E uses the item, holding the mouse steers, P pauses, R restarts,
M mutes. All art and sound are original and generated in code; the game
loads nothing from the network.

## Layout

- `game/` — the playable game (`index.html` plus `src/` modules:
  config, track, karts, render, input, audio, main)
- `screenshots/` — real renders of the game
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

Entered in the make.fun bounty
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).
