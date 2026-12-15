# GESER HIDUP — Shift-Hunt: decoys glide home, chains to ×5 — 36 scenes, 540 shifts, 108 medals

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/khayzui/best-spot-the-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/khayzui/best-spot-the-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**36 levels · 540 shifts · 108 medals · 12 Indonesian scenes · decoy shifts that glide home on their own · chain streak multiplier to ×5 — a spot-the-difference game where the differences MOVE: objects shift position, rotate or swap places between the two pictures, some shifts are decoys that revert by themselves (click one and lose 10 seconds), and finding 3 shifts of one group in a row raises your score multiplier. Hunt through the night market before the stall lights go out at dawn — the last market, Pasar Terakhir, even re-shifts everything left halfway through (FASE 2).**

![Mid-hunt in Pasar Malam (SERU/Normal) under striped stall awnings and lit shopfronts: 8 shifts found, 7 still unfound, counter SISA GESERAN/LEFT 7/15, timer 02:41, streak multiplier ×3 with chain MAKANAN (food) 2/3, and a decoy caught gliding home with its dashed trail and DECOY kembali/going home label under the bilingual AWAS DECOY warning](screenshots/1-hunt.jpg)
![Campaign map: 36 levels across 12 Indonesian scenes, 47/108 medals collected, Daily Geser and Endless Geser mode cards, and the how-to-win panel](screenshots/2-campaign.jpg)
![Medal cabinet: all 108 campaign medals, the 12-scene roster with per-scene medal counts, and lifetime stats — shifts found, decoys hit, best chain](screenshots/3-medals.jpg)
![Boss scene Pasar Terakhir in FASE 2/PHASE 2: 11 shifts found, 9 left after everything re-shifted, multiplier ×4, chain TUMBUH (plants) 1/3, timer 01:37](screenshots/4-boss.jpg)

## How it plays

- **GESER (shift) is the difference.** The right picture is the same scene with objects moved, rotated or swapped. Click a shifted object in either picture: a green ring marks it on both sides, the counter drops, and the score climbs. Wrong clicks cost 5 seconds.
- **DECOY shifts lie.** Some shifts are decoys: after 3 seconds they glide back home on their own, leaving a dashed trail. Click a decoy while it is still shifted and you lose 10 seconds and your chain. Wait, watch, and let it betray itself.
- **RANTAI (chain) multiplier.** Every shift belongs to a group — CAHAYA (lights), BUAH (fruit), RODA (wheels), MAKANAN (food), AIR (water) and more. Find 3 of one group in a row and the multiplier rises: ×2, ×3, ×4, ×5. One mistake breaks the chain back to ×1.
- **Hints that behave.** Limited hints per level (3/2/1 by difficulty) pulse a gold ring around one unfound shift and name its group.
- **Medals remember.** Bronze 1, silver 2, gold 3 stars per level from time left and mistakes — 108 medals across the campaign, kept in the medal cabinet with your lifetime stats. Progress saves in the browser.
- **Boss FASE 2.** In Pasar Terakhir, your 10th find triggers FASE 2: every remaining shift moves again, fresh decoys appear, and you gain 30 seconds to survive it.
- **Three modes.** Campaign (36 levels, unlock as you win), Daily Geser (a date-seeded scene that rotates daily), and Endless Geser (scenes keep coming, every find buys +4 seconds).

## Content

| | Count |
|---|---|
| Scenes | 12 — Pasar Malam, Warung Kopi, Pelabuhan Senja, Sawah Pagi, Bengkel Motor, Dapur Rumah, Stasiun Kecil, Taman Kota, Pasar Ikan, Kios Buah, Dermaga Perahu, Pasar Terakhir (boss) |
| Levels | 36 (12 scenes × 3 difficulties: Santai 10 shifts, Seru 15, Gila 20) |
| Shifts | 540 in the campaign (45 per scene), each a move, rotation or swap |
| Medals | 108 (3 stars × 36 levels) |
| Chain groups | 9 — Cahaya, Bendera, Buah, Makanan, Roda, Air, Tumbuh, Papan, Peti |
| Object types | 14 procedural vector painters (bulbs, flags, kites, fruit, cups, jars, baskets, wheels, fish, boats, plants, signs, umbrellas, crates) |
| Modes | Campaign, Daily Geser, Endless Geser |

## Run it

Serve the game folder and open it in a desktop browser:

```
node serve.ts
# open http://localhost:8080
```

Hand the entry in (copies `game/` + `screenshots/` to `/output` and writes `dossier.json`):

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Keyboard: arrow keys move the mirrored crosshair, Enter/Space clicks, H hint, P pause, R restart, Esc menu, C campaign map, M medal cabinet. Mouse: click a shift in either picture. The game runs fully offline from static files — no network requests, all art and sound generated in code.

## Tech notes

- Plain ES modules on a 1280×720 canvas; deterministic seeded RNG (mulberry32) — no `Math.random` in the render path, so every level and screenshot is reproducible.
- Scenes are layered procedural canvas art (sky, silhouettes, stall shelves, ground) with ~65 objects per scene; shifts, decoys and chains are generated from the scene/difficulty data tables.
- The whole UI is bilingual (Indonesian + English labels on every screen — HUD, campaign map, medal cabinet, menu, pause/win/lose) while the 12 scene names stay Indonesian.
- Fairness floors: every move/decoy shift displaces at least 14 panel px after clamping and rotations at least 30° on Hard, so no difference hides below screenshot readability; found markers are clamped inside their panel and nudged apart with leader lines when two would overlap.
- `game/src/shots.js` stages the four screenshots from real game states and runs the headless autotest (`?autotest=1`): perfect play wins sampled levels, decoy/chain/hint/boss-phase rules verified, 0 errors.
