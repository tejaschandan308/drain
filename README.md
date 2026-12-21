# DRAIN

Run `npm start` with Python 3 installed. Open http://localhost:3000. The game runs entirely from the contents of `public/` with no build step, third-party requests or backend. To play with friends serve that directory on a shared HTTPS origin. The preview is private. Challenge URLs carry the prompt, number of answers and time in tenths. They rely on the honor system.

## Gameplay

Type to start. Enter submits a guess. The tank holds 15 units and each valid answer adds up to four. At elapsed time t in seconds, the drain rate is 1 + t/50. The integral determines the expiration time independent of frame rate. Highest answer count wins with survival time as the tiebreaker. Best runs and audio preferences are local to the browser.

The four prompts rotate by UTC date on page load. The ordering in public/data.js also determines the numeric IDs in duel links. The prototype allows unlimited replays. Help explains scope for the current prompt.

## Verification

After `npm ci`, with /usr/bin/chromium installed and the server running, `npm test` checks the canonical answers and aliases, plays a round, checks the share card download, replays and opens a duel in a compact viewport. `node preview.js` captures phone, tablet and desktop views. Both write to scratch/.

## Sources

Geographic records in public/geo.js are adapted from [world-countries](https://github.com/mledoze/countries) under the [Open Database License](public/countries-LICENSE). The geographical dataset including local corrections and aliases is available under that license. It covers UN members and observers plus Kosovo and Taiwan. Capitals include permanent government seats. Film entries cover the Academy Award for Best Picture through the 98th ceremony.

Anton, Space Grotesk and IBM Plex Mono are bundled with their licenses under public/fonts.

## Mechanical edition

The split-flap clock and fifteen lamps are HTML and CSS driven by the same timer. The speaker toggles synthesized Web Audio. The first tap or keystroke primes playback with one quiet mechanical click. Muting persists across runs.

A finished run prints a ticket showing actual tank history. Drag sideways to share or use Share ticket. Flip ticket reveals the private answer list. The printer on the idle screen opens the last 50 tickets stored in the browser. Save PNG always exports the spoiler-free face. On an HTTPS deployment, the QR encodes a duel URL. Anyone opening the URL needs access to that deployment.

Run `npm run build` after changes to regenerate the standalone DRAIN.html with embedded scripts, fonts and styles. Open that file in a browser for offline play. Tickets produced offline share a short challenge code. The recipient can open Help and choose Enter duel code in their own offline copy.

Run `node mobile-test.js` with the server running to test touch input, audio levels, compact layout, receipt history, and the standalone HTML. The mechanical interface also includes Inter Tight (OFL) and QR Code Generator for JavaScript by Kazuhiko Arase (MIT).

## Sound check

Before a run, tap the speaker to compare Full mix (Web Audio) and Media audio (synthesized WAV cues played through a native media element). Each test plays three notes, unmutes the game and saves the chosen output on this device. During a run, the speaker directly toggles mute. On iOS, DRAIN requests a media playback session where available. Both modes play the same synthesized samples with one foreground cue at a time. A correct answer plays a fixed D–A interval. A save below two seconds adds a higher D. Typing is silent and the clock pulses only for the final five seconds.

## Deployment

Import the repository into Vercel using the repository root. The project config runs `npm run build` and serves only `public/`. Use feature branches for preview builds and main for production. No API keys or database are needed.

Run `node audio-test.js` to check the sound envelopes, event sequence and quiet typing. Set DRAIN_URL to run it against a deployed version.
