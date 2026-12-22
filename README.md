# THE VISE

**Pressure makes diamonds.** Six rounds, three lives, no timer.

Run `npm start` (needs Python 3) and open `http://localhost:3000`. Everything in `public/` runs as is, with no backend.

## The idea

The interface is the vise. Rules are stamped into the top jaw, your answer goes in the bottom one, and a lump of coal is stuck in between. Each correct answer slams a new rule down on him and the screen gets hotter. Hold all six and he turns into a diamond. Lose three lives and he is dust.

The specks floating around him are the answers that still fit, one speck each.

## Rules

- Each answer must fit every rule so far. No repeats, unless every remaining answer has been used.
- A wrong answer costs a life, then you try again. Typos and repeats are free.
- **Skip** costs a life, scores 0 and shows an answer that would have worked. On the last life it becomes Give up.
- One hint per run: first letter and length, for 5 points.
- Suggestions always search the whole category, so they never give away what fits.

## Score

Six rounds worth 5, 10, 15, 20, 25 and 25. That makes 100. You keep your points if you lose.

Rare answers earn a 💎, which breaks ties but adds no points. What counts as rare is set by hand in `rarity.js` and the datasets.

Finish with all six answered for a Diamond, all three lives and no hint for a Flawless diamond, or with a skip for a Rough diamond. Run out of lives and you are somewhere between Dust and Graphite.

## Dailies

The first 14 are hand-picked in `public/dailies.js`: a list of categories and rule ids. After those, the generator takes over. Early rules are always gentle and about things people know, not spelling.

`npm test` fails if a hand-picked day has a rule that kills nothing, starts too hard, or ends on fewer than 3 or more than 9 answers.

## Categories

Countries, animals, candy, fast food, Disney and Pixar, U.S. states, NBA teams, capitals, car brands, sports, fruit and veg, Marvel, Pokémon, dog breeds, US presidents, IPL players. New ones go at the end of the list, because challenge links store the position.

Pop culture facts live in `datasets/fun-data.js` and `datasets/more-data.js`, entered by hand. A `?` or a `_MAYBE` list marks a debatable fact, which always counts in the player's favour. Chain dates and origins were checked against Wikipedia's list of US restaurant chains, candy against FiveThirtyEight's candy data, and Olympic sports, Disney films and NBA titles against published lists (December 2026). Cars, fruit and veg, and Marvel have not been checked against a source yet.

Four files are generated, so edit the script and not the output:

- `tools/build-data.py` makes `pokemon.js` (PokeAPI), `dogs.js` (AKC data) and `presidents.js` (congress-legislators). Dog origins, and presidents' heights, beards, birthplaces and military service, are by hand and unchecked.
- `tools/build-ipl.py` makes `ipl.js`. Teams, runs, wickets, hundreds and titles are counted from ball-by-ball data for 2008 to 2026 ([IPL-DATASET](https://github.com/ritesh-ojha/IPL-DATASET), MIT). Captains and cap winners come from Wikipedia. Country, wicketkeeping and batting hand are by hand. Rerun it after each season.

Generated puzzles use at most one spelling rule. `npm test` enforces it.

## Challenge links

`#duel=4-<category>-<seed>-<score>-<gems>-<rank>-<rounds reached>-<name>` opens the same puzzle with the sender's score to beat. A challenge on today's daily counts as your daily.

## Files

- `vise.js` puzzles and matching, `dailies.js` the hand-picked days, `rarity.js` score, ranks and rarity
- `game.js` flow and interface, `stage.js` motion, `hero.js` the coal, `card.js` the share image
- `audio.js` and `cues.js` generated sound, `media.js` fallback for iPhones that stay silent

## Checks

With the server running: `npm test` and `npm run test:audio`. `npm run build` writes a single-file `VISE.html`.

## Credits

Country data adapted from [world-countries](https://github.com/mledoze/countries) under the [ODbL](public/countries-LICENSE). Typeface: Anybody (OFL, `public/fonts/anybody-LICENSE`).
