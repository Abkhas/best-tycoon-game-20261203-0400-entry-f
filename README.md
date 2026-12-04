# Curtain Call

[![Rank](https://make.fun/badge/best-tycoon-game-20261203-0400/Abkhas/best-tycoon-game-20261203-0400-entry-f/rank.svg)](https://make.fun/competitions/best-tycoon-game-20261203-0400)
[![Reward](https://make.fun/badge/best-tycoon-game-20261203-0400/Abkhas/best-tycoon-game-20261203-0400-entry-f/reward.svg)](https://make.fun/competitions/best-tycoon-game-20261203-0400)

A grand-theatre tycoon at night. You run the CURTAIN CALL playhouse: stage
12 productions across 4 genres, rehearse the cast, sell 88 seats a night,
and keep the house full until Night 30 — $5,000 is the goal.

## The loop (printed on the cover as arithmetic)

- REHEARSAL 8h → RATING 4.6★ → 76 SEATS × $8 = $608/NIGHT
- COSTUMES $140 → RATING 4.6★ → DEMAND 82 SEATS → CROWD +28

Rehearsal lifts the rating, the rating lifts demand, demand fills seats, and
a full house funds the next rehearsal. Costumes feed the same rating, so the
two systems compound instead of running in a line.

## Night 10 (canonical save)

| | |
|---|---|
| Cash | $3,147 |
| Revenue | $608 (DRAMA 16×$10=$160, COMEDY 14×$8=$112, MUSICAL 36×$6=$216, OPERA 10×$12=$120) |
| Costs | $365 (COSTUMES $140, WAGES $120, RENT $80, PROPS $25) |
| Empty seats | 12 × $8 = −$96 |
| Profit | $147 |
| Seats | 76 sold of 88 (86.4%), avg fare $8.00, demand 82 |

Grade B — 2.2× the $67/night pace to $5,000. Best: MUSICAL +$216.
Worst: EMPTY SEATS −$96.

## The priced choice

12 empty seats cost −$96 a night. Press **S** (or click the red bar) to cut
drama tickets to $8: the 12 seats sell (+$96) and the 16 drama tickets
already sold at $10 lose $2 each (−$32) — a net +$64, and the house is full.

## Controls

- **Space** — raise the curtain (start)
- **1–4** — pick a genre, **↑/↓** — change seats
- **L** — stage a show, **S** — cut drama tickets to $8, **R** — rest DARA
- **B** — casting view, **N** — end the night, **P** — pause

## Files

- `main.ts` — entrypoint; the game must call `load`.
- `game/index.html` — the canvas page.
- `game/src/config.js` — genres, productions, cast, critic, buildings.
- `game/src/economy.js` — the canonical Night 10 ledger, night log, grade.
- `game/src/world.js` — the live theatre: patrons, tickets, nights, staging.
- `game/src/render.js` — every screen, drawn on a 1280×800 canvas.
- `game/src/random.js` — the seeded random generator.
- `game/src/input.js` — keyboard and clicks.
- `game/src/shots.js` — the four screenshot scenes.
- `game/src/main.js` — boot and the one loop.
- `tools/check.mjs` — the ledger, seat and staging checks.
- `tools/autopilot.mjs` — an 8-night headless playthrough.
- `tools/shoot-linux.mjs` — the four screenshots, from the live game.

## Checks

```sh
node tools/check.mjs
node tools/autopilot.mjs
node tools/shoot-linux.mjs
```
