# THE VISE

**Pressure makes diamonds.** Six rounds, three lives, no timer.

Run `npm start` (needs Python 3) and open `http://localhost:3000`. Everything in `public/` runs as is, with no backend.

## The idea

The interface is the vise. Rules are stamped into the top jaw, your answer goes in the bottom one, and a lump of coal is stuck in between. Each correct answer slams a new rule down on him and the screen gets hotter. Hold all six and he turns into a diamond. Lose three lives and he is dust.

The specks floating around him are the answers that still fit, one speck each.

## Rules

- Each answer must fit every rule so far. No repeats, unless every remaining answer has been used.
- Breaking a rule costs a life. Typos and repeats are free.
- One hint per run: first letter and length.
- Suggestions always search the whole category, so they never give away what fits.

## Score

Pressure in bar: `1,000 × round × rarity`, plus 2,000 per life left if you finish.

| Rarity | Multiplier |
|---|---|
| Obvious | ×1 |
| Solid | ×2 |
| Rare | ×3 |

Rarity is set by hand in `public/rarity.js`. It is an editorial call, not measured from players. The result also shows the best score that puzzle allows.

Ranks: Dust, Soot, Charcoal, Coal, Anthracite, Graphite, then Rough diamond, Diamond (60% of the best score) and Flawless diamond (80%, no lives lost, no hint).

## Dailies

Every daily in a category opens on a different rule until all usable rules have had a turn. `npm test` fails if openers or rules start repeating too often.

## Challenge links

`#duel=3-<category>-<seed>-<cleared>-<lives>-<hints>-<bar>-<name>` opens the same puzzle with the sender's score to beat. A challenge on today's daily counts as your daily.

## Files

- `vise.js` puzzles and matching, `rarity.js` tiers, score and ranks
- `game.js` flow and interface, `stage.js` motion, `hero.js` the coal, `card.js` the share image
- `audio.js` and `cues.js` generated sound, `media.js` fallback for iPhones that stay silent

## Checks

With the server running: `npm test` and `npm run test:audio`. `npm run build` writes a single-file `VISE.html`.

## Credits

Country data adapted from [world-countries](https://github.com/mledoze/countries) under the [ODbL](public/countries-LICENSE). Typeface: Anybody (OFL, `public/fonts/anybody-LICENSE`).
