# WordWeld — fuse two words into one

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/alprasta/makefun-word-game-20261203/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/alprasta/makefun-word-game-20261203/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A small, complete browser word game. Two words go in, one word comes out — if they
really weld. Ten rounds, three lives, and a workshop full of traps.

## The wordplay

Compound words are welds: **SUN + FLOWER = SUNFLOWER**. WordWeld plays with that in
three directions:

- **FUSE IT!** — two word-chips and a clue; type the welded compound word.
- **SPLIT IT!** — a compound word and its clue; type the two parts back apart
  (`BUTTERFLY` → `BUTTER FLY`).
- **SPOT THE FAKE** — some pairs look weldable but aren't (`MOON + FISH`). Call
  **NO WELD** instead of guessing, or the trap costs a life.

Fast welds earn a speed bonus and streaks add points; a hint reveals one letter for
25 points. The game ends after 10 rounds or when the 3 lives run out, and the end
screen awards a rank from Apprentice Welder to Grand Master Welder.

## Rules

- 10 rounds per game: 5 fuse, 3 split, 2 decoys, dealt in a shuffled order.
- Correct weld: 100 points + up to 50 speed bonus + up to 50 streak bonus.
- Wrong guess, or calling NO WELD on a real weld, costs 1 life.
- Hint (H): reveals one letter, costs 25 points.
- Best score is kept in the browser.

## Controls

- Type your answer, **Enter** to weld it in (or click WELD IT!)
- **N** or the NO WELD button — call a decoy a fake
- **H** — hint (−25 pts)
- **R** — restart the game
- **Enter** on the title or end screen — start / play again

## How to run

No install, no network, no build step. Serve `game/` with any static server and open
`index.html` in desktop Chrome:

```
node serve.ts
# then open http://localhost:8080
```

Screenshot scenes are staged deterministically with `?shot=start|play|end&seed=1`.

## Files

- `game/index.html` + `game/styles.css` — the page and the workshop look
- `game/src/words.js` — the hand-written compound words and decoy pairs
- `game/src/weld.js` — the rules: deck, scoring, lives, hints, ranks
- `game/src/render.js` — the DOM painter
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — the staged screenshot scenes
- `game/src/main.js` — boot and the game loop
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to `/output` and
  writes `dossier.json` with the vendored make.fun library

MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/?ref=58yp00jq&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
