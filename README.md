# THE VISE

**6 tightening rules. 1 answer per jaw. 20s each. No repeats.**

Run `npm start` with Python 3 installed and open `http://localhost:3000`. The game runs entirely from `public/` with zero build step, third-party requests, or backend.

## Gameplay

- Every Vise selects one of **6 categories** (*World Countries*, *World Capitals*, *Best Picture*, *Periodic Elements*, *U.S. States*, *Animals*).
- **6 jaws** clamp down one rule at a time, narrowing the surviving pool from the full set down to a tight handful of famous survivors (typically 2–9 answers).
- You have **20 seconds** per jaw (after a brief 1.4s reading buffer that starts immediately if you type) and **unlimited guesses**:
  - Unrecognized inputs keep your text selected so you can fix typos in one keystroke.
  - Rule violations highlight the exact broken rule plate with the reason.
  - Repeats are blocked — each answer can only be used once per Vise.
- On a valid answer, the clock freezes, each active rule stamps `✓` sequentially, and you earn up to **100 pts** per jaw (`60 base + up to 25 speed + up to 15 clean shot`).
- **One official Daily Vise** rotates by UTC date with streak tracking; **Practice** lets you play unlimited random seeds on any category.
- At the end of a run, a thermal receipt prints with your **clamp profile**, score, grade, and QR duel link. Swipe the receipt sideways to share. **Run Log** and **The Survivors** let you inspect every valid answer across all 6 jaws.

## Ghost Duels

Duel links (`#duel=1-<cat>-<seed>-<cleared>-<score>-<timeTenths>-<tag>`) load the exact same 6 jaws and display a live rival pace bar and target pin on the jaw rail.

## Scripts & Verification

- `npm run build` — bundles `public/` into a standalone offline `VISE.html` (which uses short `VISE-...` duel codes enterable via Help).
- `node scripts/build-geo.js` — regenerates `public/datasets/geo-data.js` from `world-countries`.
- `npm test` — verifies all 6 datasets & aliases, validates **965 generated Vises** (365 consecutive Daily + 600 Practice), and runs the full Playwright desktop E2E flow.
- `node audio-test.js` — checks synthesized Web Audio cue envelopes, peak bounds, determinism, and runtime playback.
- `node mobile-test.js` — checks mobile touch layout (`390×844` and `390×373` keyboard-open), breakdown tabs, receipt history, and standalone `VISE.html`.
- `node preview.js` — captures desktop and mobile screenshots into `scratch/`.

## Deployment

Import the repository into Vercel using the root directory. `vercel.json` runs `npm run build` and serves `public/`.

## Sources & Licenses

- Geographic data adapted from [world-countries](https://github.com/mledoze/countries) under the [Open Database License](public/countries-LICENSE).
- Academy Award Best Picture winners cover the 1st through 98th ceremonies (1929–2026).
- Bundled fonts: Anton, Inter, and IBM Plex Mono (OFL licenses under `public/fonts/`).
- QR Code Generator for JavaScript by Kazuhiko Arase (MIT).
