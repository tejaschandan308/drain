# THE VISE

**6 rounds. 3 lives. No timer. No repeats.**

Run `npm start` with Python 3 installed and open `http://localhost:3000`. The game runs entirely from `public/` with zero build step, third-party requests, or backend.

## Gameplay

- Opens directly on **Round 1 of Today's Daily Vise** across **6 categories** (*World Countries*, *World Capitals*, *Best Picture*, *Periodic Elements*, *U.S. States*, *Animals*).
- Each round clamps **one tighter rule** onto the category (averaging 3+ thematic trivia rules per game alongside crisp letter/length constraints).
- The illustrated presses and electric core respond to typing and guesses. The landscape is rendered separately so the game only animates the chamber during play.
- The jaws move inward with each rule. The count matches the share card and includes previously used entries that still fit the rules. The change shows how many entries the new rule removed.
- Use ↑ and ↓ to browse suggestions, Enter or Tab to fill the field, then Enter to guess. Escape closes the suggestions. A tap fills the field without submitting.
- Sound starts off and the speaker button saves your preference. The game follows the system’s reduced motion setting, including changes during a run.
- **Live unfiltered autocomplete** helps you avoid spelling guesswork (never filters by active rules — zero spoilers; toggleable in Stats & Settings). A live letter counter appears inside the input whenever a length rule is active.
- **3 lives (♥ ♥ ♥), no timer:** unrecognized typos and repeats cost **0 lives**. Only a real item that breaks an active rule costs a life — highlighting the exact rule violated and why.
- Includes **1 Hint per run** (first letter + letter count of a valid survivor) and a 2-tap **Give up** option.
- Switch between Today's Daily and unlimited Practice on any category anytime via the mode pill in the top bar.
- Results show an instant summary, **"Could have saved you"** survivors (on early stops), a live spoiler-free share preview, full `R1`–`R6` answer tabs, and a swipeable thermal receipt with a QR duel link.

## Ghost Duels

Duel links (`#duel=2-<cat>-<seed>-<cleared>-<livesLeft>-<hintsUsed>-<handle>`) open the exact same 6 rounds with a live rival pace bar and target pin on the round rail.

## Scripts & Verification

- `npm run build` — bundles `public/` into a standalone offline `VISE.html` (which uses short `VISE-2-...` duel codes enterable via Help).
- `node scripts/build-geo.js` — regenerates `public/datasets/geo-data.js` from `world-countries` (including Unicode flags, major official languages, and Euro currency).
- `npm test` — verifies all 6 datasets, aliases, release years, country traits, **965 generated Vises**, autocomplete, hints, v2 duel codec, and full Playwright desktop E2E flow.
- `node audio-test.js` — checks all 31 procedural Foley audio cue envelopes and runtime playback.
- `node mobile-test.js` — checks touch play, including a simulated visual viewport resize, steady text sizes down to `320×300`, reduced motion, suggestions, hints, results, and standalone `VISE.html`.
- `node preview.js` — captures desktop and mobile screenshots into `scratch/`.

## Deployment

Import the repository into Vercel using the root directory. `vercel.json` runs `npm run build` and serves `public/`.

## Sources & Licenses

- Geographic data adapted from [world-countries](https://github.com/mledoze/countries) under the [Open Database License](public/countries-LICENSE).
- Academy Award Best Picture winners cover 1927–2025 theatrical releases (through the 98th ceremony).
- Bundled fonts: Anton, Inter, and IBM Plex Mono (OFL licenses under `public/fonts/`).
- QR Code Generator for JavaScript by Kazuhiko Arase (MIT).
