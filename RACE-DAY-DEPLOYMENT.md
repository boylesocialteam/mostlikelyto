# Race Day v9.15.0

## Install between meetings

Apply Update-Only to a complete v9.14.0 installation. Use Full for earlier versions. Merge into the Game Night root with all folders intact. Refresh every phone and the TV and start a fresh room using room format 110.

## Broadcast

The winner returns to the parade ring for six seconds after the official result. The trainer and jockey figures cover the current meeting including this race. Each runner counts as a start. Top three includes wins. Skipped races do not count.

The live clock shows race time, distance to go and remaining obstacles over jumps. Distance follows the leader and switches to yards inside the final furlong. No commentary files have changed.

## Previous features from v9.14.0

Aerial meeting opener, numbered stalls on the Flat, walk-up tape starts over jumps, a live race clock and a longer freeze for finishes under 80 ms. The late leader graphic shows active straight win selections. The Horses and crowd slider controls starts, track effects, crowd reactions and applause. Existing recorded commentary remains available separately.

## Simulation

Running styles are generated for play and stay consistent by name. They are not verified historical accounts. Movement varies with racing room and occasional losses of momentum at fences. The same race script and position functions run on the TV and phone. Win selection and payouts are unchanged. Live cash-out quotes may change with on-course positions.

## Preview and verify

Serve the files over HTTP and open racing-tv.html. Choose Preview with computer players to see a Flat start and then Jump races. Test a new multiplayer room after upload, including mute and rejoining a race. Run node --test tests/*.mjs from the package root.

## Earlier changes



- Who’s on what now resolves bet numbers to the current field before drawing saddlecloths.
- Separate hoops on cards and 3D textures. The 45 horses sharing the emerald and yellow jacket use the 20887.svg palette and sleeve bands. Existing cap variants are retained. These are design matches, not newly verified ownership records.
- The host deals the meeting without replacement. The same room avoids the previous meeting, as does a fresh room on a host browser with the last field saved. Practice also remembers its last meeting. Grade weights apply to available runners. New hosts without saved history can still see horses from another room.
- All runners keep the same forward speed once across the line. The phone shows all eight official positions. The result draw and payouts are unchanged.

## Checks after upload

Start a new room with two phones. Back different horses including a forecast. Check saddlecloths at the off, then compare the winner and fourth place by number with the TV result. Play again to check the new field. Run node --test tests/*.mjs from the full package for automated checks.

## Racing colours

Each runner now uses a design selected by horse name. Phone racecards, betslips, results, TV overlays, parade and race textures use the same jacket, sleeve and cap definitions. Saddlecloth numbers remain the reliable way to distinguish stablemates with identical colours. The course inspection mode has no named runner of its own.

SILKS.csv lists the reference and status for each horse. Historical and racecard entries are automated candidate matches, not a guarantee of ownership, current colours or an exact race. Owner and photographic matches give representative colours. The 32 unverified entries use stable game designs. Motifs are stylised. Logos, lettering, piping, side-specific markings and secondary cap details may be simplified. No third-party silk images are loaded by the game.

To correct a design, edit racing/course/wardrobe.js and update SILKS.csv. The three strings are jacket, sleeves and cap. A solid uses a six-digit RGB hex code. A pattern adds a second colour and motif separated by dots. See racing/course/colours.js for the supported patterns. The original eight designs in racing/course/silks.js are legacy assets.

## Previous release v9.11.0

This is the complete Race Day package for Game Night v9.4 and later: phone controller, TV display, 3D course, artwork, sound effects and commentary. There is no build step.

## Install

Merge the contents of this archive into the Game Night root, keeping the folder structure and replacing matching files. Refresh the TV and every phone, then start a new room. Rooms made with an older version close, because the room format is now 110. `racing.html` and `racing-tv.html` must be served from the website, not opened as files.

## New in v9.11.0

The Jump roster now has 705 names. The 400 additions include 363 runners from 2026 results and 37 previous Aintree Grand National winners. See the last 400 rows of HORSES.csv for the names, trainers, jockeys and sources. The Flat roster remains at 317. The TV reads the Jump list from the race engine's roster and uses the same recorded name for both commentary speeds.

Upload the changed files together between meetings. The room version has changed because older clients would draw different runners from the same race seed.

## New in v9.10.2: names

- At most one horse in a race has Phil, Louise, Chloe, Mick or Mary in its name. The list is `ONCE` in `racing/course/engine.js`.
- The pages now tell every device which copy of the race engine to load, so a phone and the TV cannot show different runners from an old saved copy.

If you change `racing/course/engine.js` or `racing/engine.js`, raise the number after `?v=` for that file in the `importmap` line of `racing.html`, `racing-tv.html` and, for the course engine, `tv/racing/index.html`.

## New in v9.10.1: jockey and whip

- The jockey sits upright and centred at the walk instead of swaying from side to side.
- The whip rests outside the horse's shoulder and stays in the hand that uses it.

## New in v9.10: movement

- **Walk:** rebuilt. The back stays level, the neck does the nodding, and each hoof stays on its spot while it is on the ground. Each horse carries its head and tail a little differently.
- **Gallop:** hooves no longer slide under the horse. Each horse has its own knee action, reach and head carriage, and stretches out in the drive to the line.
- **Whip:** jockeys use the whip over about the last furlong and a half, with the arm, shoulder and stick all moving. Never before landing over the last or after the line, and never more than six strokes on the Flat or seven over jumps, as in Britain.
- **Jumping:** 18 styles instead of 8, built on both recorded leaps. At any one fence all eight horses jump differently, and each horse has a few favourites.

The movement is all in `tv/racing/motion.js`. Jump styles are in `STYLES` and the whip plan is in `whipping`.

## Previous changes in v9.9.3

The TV now continues the forward parade walk when betting closes. The race still starts on the original room clock.

For v9.9.2, extract the update-only ZIP and merge its contents into the Game Night root, keeping the folder structure. Refresh the TV. For older versions, use the full ZIP, refresh all devices and start a new room.

## Previous changes in v9.9.2

This release fixes the TV parade during betting. The walking animation now uses one display clock. The track loops between runners. The race, jumping, audio, cash-out rules and room version are unchanged from v9.9.1.

For an existing v9.9.1 installation, upload the update-only contents to the Game Night root, preserving folders. Refresh the TV after deployment. For older installations use the full package and refresh every device.

## Previous changes in v9.9.1

For v9.9 installations, the update-only package can be merged over the existing files. Keep the folder structure and refresh the TV and every phone. Create a new room after updating. Room format 105 keeps older clients with different cash-out rules out of new sessions.

Cash out closes at 92% of the scheduled winning time on the room clock. The animation delay and confirmation window cannot extend that deadline. Johnny's Jury has a new VoiceStudio recording.

This is the complete playable Race Day package for Game Night v9.4 and later. It includes the phone controller, TV display, course, artwork, sound effects and VoiceStudio commentary. No separate audio patch or build step is needed.

## Install on Game Night

Extract the archive. Upload the contents to the repository root together, preserving the racing and tv/racing folders. Merge folders and replace matching files. Keep the existing homepage and other games. The shared credits.js file matches Game Night v9.4. Keep ASSETS-AND-LICENCES.md with the site. The commentary is for non-commercial use.

## New in v9.9: trainer and jockey on the winner's panel

- After each race, the TV's winner's panel shows the winning number, trainer and jockey instead of a description of the silks.

## New in v9.8: real jockeys and trainers

- Every horse now has a real trainer and jockey, matched to that horse in real life wherever that could be found. The `Trainer`, `Jockey` and `Match` columns in `HORSES.csv` show each pairing and how it was matched.
- No jockey rides two horses in the same race. If a horse's own rider is taken, another jockey from the same stable steps in, then a working jockey of the same code (Flat or jumps).
- On the TV, the panel under each horse's name during betting shows the trainer and jockey instead of a description of the silks.
- Two horse names were corrected: Johnny's Jury (was Johnnys Fury) and Mister Policeman (was Mr Policeman).

**Update every device together.** Rooms made with an older version cannot be joined.

New file: `racing/course/connections.js`. Edit it to change or remove a name.

## New in v9.7: a racing feel throughout

- Casino chips are gone. Stakes use quick-add buttons (+5 to +500), or tap the stake box to type an amount. The TV's chip sounds are now a ticket printer and counted notes.
- New waiting screen on the phone: the runners gallop past while a countdown shows when race 1 opens, with three steps and the day's races. The lobby and other waiting screens use the same scene.
- Game settings has Grade 1 to Grade 5, which sets how good the horses and their form are. The default is Grade 3. The odds still decide each horse's chance. The numbers are in `GRADES` in `racing/course/engine.js`.
- The TV lobby lists the players down the right, like Most Likely To and Punchline.
- Eight racing characters replace the animal avatars. They belong to Race Day only.

**Update every device together.** Rooms made with an older version cannot be joined: refresh the TV and phones and start a new room.

New files: `racing/avatars.js` and `racing/gallop.webp`.

## New in v9.6: betting and in-play on the phone

- A bookmaker-style racecard: silks, jockey, trainer, form, age, weight, earlier prices, and a details panel for each horse. Prices are fractional. Jockeys and trainers are real people, matched to the horse where that could be found. `HORSES.csv` shows how each was matched.
- Stakes appear only after a horse or price is tapped. The stake tray, betslip and bet receipt are new. Each horse carries one bet (win, each way or place), and forecasts have their own tab.
- In play: a live bird's-eye view, short commentary, live prices, what your bets are worth as it stands, who has backed what, and the room's standings if the race finished now.
- Cash out: a player can close the whole slip during the race for the amount shown. The host can turn it off in Game settings. The offer is in `racing/live.js` and never looks at the saved result. `CASH.keep` sets how generous it is.
- The TV names a player who cashes out.

**Update every device together.** Rooms made with an older version cannot be joined: refresh the TV and phones and start a new room.

New files: `racing/live.js`, `racing/form.js`, `racing/slip.js`, `racing/inplay.js` and `racing/phone.css`.

Changed files: `racing.html`, `racing-tv.html`, `racing/phone.js`, `racing/ui.js`, `racing/style.css`, `racing/engine.js`, `racing/follow.js`, `racing/practice.js`, `racing/tv.js` and `tests/racing.test.mjs`.

## New in v9.5: movement

- Eight kinds of jump (neat, big, long, steep, slick, untidy, twist and peck), and no two leaps come out the same. A horse never repeats the same kind at consecutive fences.
- Sure-footed horses jump cleanly more often. Poor jumpers get more untidy leaps and stumbles. This is only for show: it never changes the result, the prices or the odds.
- Jockeys sit back, let the reins out, and sometimes throw an arm up for balance.
- Smoother take-offs, landings and rider movement, and a steadier race clock.

New file: `tv/racing/motion.js`. The ranges for each jump are in the `STYLES` table near the top, and how often each one appears is in `SURE` and `RISKY` below it.

Changed files: `racing-tv.html`, `racing/tv.js`, `racing/scene.js`, `tv/racing/index.html`, `tv/racing/app.js` and `tests/racing.test.mjs`. The artwork and sound files are the same as v9.4.1.

## Preview

Serve this folder over HTTP. For example, run `python3 -m http.server 8000 --bind 127.0.0.1` from the extracted folder.

- Open http://127.0.0.1:8000/racing-tv.html and select Preview with computer players. Enable sound.
- Open http://127.0.0.1:8000/racing.html for the player view and practice mode.

The Game Night back links expect your existing index.html. This package leaves that page untouched. Localhost works on the same device only.

## Live play

Use the deployed site for phone QR codes. Live rooms use the existing Firebase database and rooms/gn-racing-CODE in racing/net.js. No VoiceStudio installation is needed on the TV. Refresh the TV and phones after deployment.

## Tests

Run `node --test tests/*.test.mjs` with a recent version of Node.js.
