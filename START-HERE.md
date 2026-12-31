# Game Night Roulette · Claude handoff

Use this folder as the source for Michael’s requested Roulette changes. This is Roulette 9.5; it started from the Game Night 9.4 runtime. The 3D renderer is still named v9.2 and the classic fallback is v9.1.2. The later Race Day 9.9.2 package is separate. Preserve the existing filenames and relative paths unless you update all references.

## Current behaviour

New players start in Quick Bets. A remembered Table choice wins. Both share one slip. The TV shows the total and who is ready during betting, then confirmed selections during the 4.2-second lock. From 9.5 the selections then stay in the top right corner through the spin, and the winning ones light up once the room has settled the round. Never pass a result to picks() before that. The room determines the result. Preserve settlement independent of the renderer, synchronisation, recovery and the fallback wheel. All credits are fictional.

## Working locally

Serve this directory with python3 -m http.server 8080 --bind 127.0.0.1 and open http://127.0.0.1:8080/roulette-tv.html or http://127.0.0.1:8080/roulette.html. Use computer preview or phone practice. Room creation and joining can contact the live database. Use the isolated browser harness for multiplayer tests. Do not deploy or touch live data.

- roulette/phone.js, felt.js, table.js and style.css handle the mobile experience.
- roulette/tv.js, dealer.js, wheel.js and tv/ handle presentation, sound, 3D and fallback.
- roulette/engine.js and net.js handle the room. credits.js is shared with Race Day. Keep it compatible and leave it alone unless changes are essential.
- roulette/avatars.js holds the eight Roulette avatars. Other games keep their own.
- index.html is included for routing reference. Other games are intentionally omitted. Keep the current site's homepage and unrelated files intact.
- See ASSETS-AND-LICENCES.md for the supplied dealer voice's non-commercial restriction.

## Verification and return

Run node --test tests/*.test.mjs with Node 22 or later. 54 passed at packaging. The room tests omit checks for unrelated games and the Quick default test is extracted from the 9.4 site suite. Browser tests require Playwright and Chromium. Run tests/e2e.mjs with a numbered argument for individual scenarios. Test 14 requires the complete site.

Return an update-only ZIP of changed files with paths relative to the site root, an updated Roulette source copy, and a short report of changes, tests and remaining limitations. Never replace the full site with this folder.

## New in 9.5

- TV lobby: players are listed down the right with a count, like Most Likely To, Punchline and Race Day. The moving wheel, room code and QR code are unchanged.
- Eight Roulette avatars: Croupier, High Roller, Lady Luck, Pit Boss, Chip, Ball, Clover and Wheel.
- Winnings, standings and the betting list are slim see-through cards instead of large panels. The wheel's camera moves less to make room.
- Everyone's picks stay in the top right during the spin.
- The room format is unchanged, so 9.4 rooms still work. Refresh the TV and every phone after uploading, so all screens show the same avatars.
