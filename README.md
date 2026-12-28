[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/RianKuntul/hammer-and-house-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/RianKuntul/hammer-and-house-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

# Hammer & House Curling

A complete top-down curling match in the browser, built for the
[make.fun](https://make.fun/bounty/best-curling-game-20261228-2125)
best-curling-game bounty. You throw red, the CPU throws yellow. Four ends,
six stones per team per end, alternating throws, real curl, real sweeping,
and a skip on the other side who will happily take your shot stone out.

## How to play

- The team without the **hammer** (last stone) throws first each end. You
  throw first in end 1; the CPU starts with hammer.
- Aim with the mouse — the dotted line bends the way your chosen curl will
  take the stone. **Hold click** to charge power (the white mark on the
  meter is tee weight, the power that stops on the button), **release** to
  throw.
- Choose curl with **A** (left), **D** (right) or **S** (straight). Spin
  makes the stone bend sideways as it travels, more as it slows.
- While your stone slides, **hold SPACE or the mouse to sweep**. Sweeping
  cuts friction so the stone travels farther, calms the curl and
  straightens the line — watch the frosty brushed trail it leaves behind.
  Sweep a light draw home, or lay off and let it curl around a guard.
- Stones collide like granite: hit take-outs, raises and freezes. A stone
  knocked out of the sheet is gone, and the **hog-line rule** is in force —
  a stone that stops short of the far hog line without touching anything is
  removed.
- At the end of each end, the team with the stone closest to the tee scores
  one point for every stone nearer than the opponent's best. The hammer
  passes to the team that did not score (and stays put after a blank end).
  Highest score after four ends wins the match.

## Controls

| Input | Action |
| --- | --- |
| Mouse move | Aim |
| Hold click / Space | Charge power, release to throw |
| Hold Space / mouse while sliding | Sweep |
| A / D / S | Curl left / curl right / no curl |
| Arrow keys | Fine aim |
| R | Restart match |
| M | Mute |

Sound is synthesised live with WebAudio — stone rumble, granite clacks and
brush swishes, no audio files. Everything runs offline with no external
assets and no network calls.

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
cd game
python3 -m http.server 8000
# then visit localhost:8000 in your browser
```

Screenshot scenes used for the entry renders live at
`game/index.html?shot=cover`, `?shot=play`, `?shot=sweep` and `?shot=score`.

## Layout

- `game/index.html` — page shell
- `game/src/config.js` — sheet geometry, teams, physics constants
- `game/src/physics.js` — friction, curl, sweeping, collisions, scoring
- `game/src/opponent.js` — the CPU skip's draw and take-out decisions
- `game/src/render.js` — sheet, stones, trail, HUD and overlays
- `game/src/input.js` — mouse and keyboard
- `game/src/sound.js` — WebAudio synthesis
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — match flow
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` via the vendored make.fun library

Made for [make.fun](https://make.fun/bounty/best-curling-game-20261228-2125).
Good curling!
