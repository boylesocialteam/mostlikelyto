# Game Night v9.4

## Race Day

Kingswood Park now has named meetings, an opening programme, going and a feature race. Each horse has consistent speed, stamina, jumping, ground preference and consistency ratings. Five simulated runs are generated for this card. The latest figure is on the right. Form contributes 34% of the rating. Race suitability, ground and consistency make up the rest. The best rated horse gets the shortest price in that race's price list. The draw remains random and weighted by those odds. The names are real but none of these numbers represent real-world form.

The TV shows players beside their runners during the race. The phone pins your horses above the field. Existing racing URLs and database paths still work.

## Roulette

New players start on Quick. A saved Table choice takes priority. The TV lists confirmed selections for the 4.2 seconds after betting closes. Long lists show a count for additional bets. The list disappears when the wheel begins spinning.

## Property Wars

The game shuffles seats before each match. Order reverses after each round, so the player who ends a round starts the next. The host keeps control. Auto chooses 16 rounds for two players, 12 for three, 10 for four and 8 for five to eight. The host can override this.

Fixed matches start with one rent-free round. Houses cost £150 and count for £120 each. Upgrading four houses to a hotel costs £200 and changes the improvement value from £480 to £720. The base property price still counts in full. Compulsory bills and rent can take cash below zero by up to half the total base price of your properties. Debt counts against wealth and incoming funds pay it off first. Buying and building still require cash. Last Player Standing keeps its original elimination and valuation rules.

## Playing Race Day

A new game for two to eight players. Bets go on phones and the race runs in 3D on the TV. A TV or shared screen is required.

## Playing

1. On the TV device open Game Night, choose TV display, Race Day, then Create room. The racecourse is about 25 MB the first time.
2. Scan the QR code or enter the code on each phone. The first phone hosts. A phone can also host first and the TV can then show that code.
3. The host picks the race programme, number of races, betting time and starting credits. Defaults: mixed card, 6 races, 45 seconds, 1,000 credits, about 14 minutes.
4. Choose a bet type and a chip, tap a horse, then Confirm. Betting closes early once everyone has confirmed or sat out.
5. Highest balance after the last race wins. Equal leaders share the win.

| Bet | Wins when | Pays |
|---|---|---|
| Win | First past the post | Full odds |
| Place | First three | One fifth of the odds |
| Each way | One win bet and one place bet | As above |
| Forecast | First and second in the right order | Shown on the racecard |

Stakes come back with winning bets. Winnings are rounded down to a whole credit.

Every racecard has eight runners from 622 real horse names. The finishing order is drawn from the browser's secure random generator when betting closes, weighted by the odds, and saved in the room. The 3D race then shows that order using one of 1,000 simulations for that type of race. The game tries to avoid repeating simulations during a match.

## What happens when something drops

- **TV refreshed mid-race:** it rejoins the same race at the right moment. Tap once for sound.
- **TV gone:** the race is finished and paid, then the game waits for a TV.
- **Phone gone:** confirmed bets still run. Rejoin with the same browser and code.
- **3D will not run:** the race is shown as a live running order instead, and play carries on.
- **Host gone:** another phone takes over after 45 seconds.

## Horses called by number

The commentator calls every runner by name except 63 whose recordings were not clear. Those are called "Number three" and so on. They are listed, with the reason, in `racing/NAMES-BY-NUMBER.csv`.

Phones show the running order about a second and a half behind the TV, so they never give the finish away.

## On the TV

Move the pointer to show Mute, Sound settings, Full screen and Disconnect. Keys: M mutes, C turns the commentator on or off, F is full screen. Picture quality adjusts itself; add `?quality=low`, `medium`, `high` or `ultra` to the TV address to fix it.

## Good to know

Rooms are stored at `rooms/gn-racing-CODE` in the existing database. Credits are fictional, exist only inside one match and have no cash value. This is a client-managed game for trusted groups, like the others: somebody inspecting the database could read the result after betting closes. Place returns vary with the field.

The race itself is developed in the separate Game Night Racing project. `tv/racing/` is its built copy, and `racing/course/` holds the same race files for the phones. Update both together.

## Earlier releases

# Game Night v9.2

This release adds Roulette 9.2 to Game Night 9.0.3. It retains the latest Property Wars board, hotel rules, TV and phone screens, homepage and Firebase settings.

Use the update package only over Game Night 9.0.3. See DEPLOYMENT.md for installation and TEST-RESULTS.md for outstanding browser checks. The included dealer voice is marked for non-commercial use only in ASSETS-AND-LICENCES.md.

## The two wheels

The TV uses the 3D wheel. Move the pointer to show the controls and choose **Classic wheel** to compare. The choice is remembered on that device. Add `?wheel=classic` or `?wheel=real` to the TV address to force one. If the 3D wheel cannot run well, the TV changes to the classic wheel by itself.

## Sound

Move the pointer on the TV to show Mute and Sound settings. Creating or opening a room turns sound on. After refreshing the TV, tap Turn on sound or press any key. Phones make no sound during a TV game.

To change the dealer's voice or words, see `tools/voice.py`.

## Betting on a phone

Pick a chip, then tap the table or drag the chip on. Table and Quick at the top are two views of the same slip. Tap the slip bar to see or change each bet. Turn the phone on its side for the wide table. The menu has How to play, Standings, Previous rounds and Vibration.

See CHANGELOG.md, TEST-RESULTS.md and ASSETS-AND-LICENCES.md. `tests/` and `tools/` are for development and need not be uploaded.

## Earlier releases

The following notes apply to prior versions. Use the instructions above for this release.

# Game Night v9.0.3 · Property Wars

For v9.0.2, finish current Property Wars games and copy the four files in the update ZIP to the existing site root together. Refresh the TV and all phones and create a fresh room. Room format 92 is incompatible with earlier Property Wars rooms. For a fresh installation serve the contents of the full release folder over HTTPS.

The TV now focuses on landings and shows payments between players. Surprise cards have illustrated fronts and a shared back. Swipe the phone route and tap a property to preview its deed and rent.

Before rolling, open Properties to build once per turn. Each street can have four houses at £150 each, then a £200 hotel. Stations cannot be developed. The full £800 cost of a hotel and its preceding houses counts towards your assets.

Earlier release notes follow. Use the installation instructions above for this release.

# Game Night v9.0.2 · Property Wars

Finish any Property Wars matches first. On a v9.0.1 site, replace index.html, property-wars.html, property-wars-tv.html and README.md together at the existing site root. Refresh all screens and create a new room. The new board uses room version 91 and cannot resume version 86 rooms. For a fresh installation serve the contents of the full folder over HTTPS, including the existing tv and roulette directories.

Choose TV display, open Property Wars and create a room. Join by QR code or room code. The first phone hosts and the TV takes no seat. Phone-only play and practice remain available.

The board has 26 streets, four stations and ten Surprise spaces. Swipe the phone route and tap an unowned property to preview rent and affordability. Houses are for streets only. One to four stations earn £75, £125, £200 and £300 respectively. Only streets count towards the three-town wealth bonus.

This release also clears the previous match from the lobby, corrects house prompts and shortens the wait after reconnecting during a finished turn. Roulette remains on wheel 9.1.2.

# Game Night v9.0.1 · Roulette

The TV uses wheel 9.1.2. The original Claude handoff describes 9.0. See ROULETTE-UPDATE.md for the new behaviour and test status.

European roulette on the big screen, with betting on phones. A TV or shared display is required.

## Updating from v8.9

Add `roulette.html`, `roulette-tv.html`, `credits.js`, the `roulette` folder and the `tv` folder, and replace `index.html` and `README.md`. No other game file changes. Keep the `tv` folder beside `tv.html`: they are different things. Serve over HTTPS as usual. No install or build is needed. The `tests` folder is optional and need not be published.

Roulette stores rooms at `rooms/gn-roulette-CODE` in the existing database. Check that your Firebase rules allow reads and conditional writes there, as they do for `rooms/gn-wars-CODE`. No rules or live data were changed by this release.

## Playing

1. On the TV device open Game Night, choose TV display, then Roulette, then Create room. Tap Enable sound.
2. Scan the QR code or enter the code on each phone. The first phone hosts. The TV never takes a seat. A phone can also host first and the TV can then show that code.
3. The host picks settings and starts with two to eight players. Defaults are 1,000 credits, 10 rounds and 30 seconds to bet.
4. Pick a chip, tap the table and confirm. Unconfirmed chips are not played. Betting closes early once everyone has confirmed or sat out.
5. Highest balance after the last round wins. Equal leaders share the win.

Confirmed bets still play if a phone disconnects. Rejoin with the same browser and code. New players start in the next round with the opening credits. If the TV drops, the current round is finished and paid, then the game waits for a TV. Pause takes effect after the current round. Ending during betting returns that round's stakes. Ending during a spin pays it first.

Credits are fictional, exist only inside one match and have no cash value.

This is a client-managed game for trusted groups, like the others. The saved result is in the room record from the moment bets lock, so somebody inspecting the database could read it during the spin, after betting has closed. A modified client could also write false data. There is no server referee.

`credits.js` holds the reusable credit wallet for future games. See the comments at the top of that file.

## Tests

`node --test tests/engine.test.mjs` needs only Node 22. `node tests/e2e.mjs` and `node tests/practice.mjs` need Playwright with Chromium. They use a local stand-in for Firebase and never contact the live database.

## Earlier releases

# Game Night v8.9

After active games finish, replace the homepage and all six pairs of phone and TV pages together. Refresh every device. The update archive assumes v8.8. Use the full site for earlier installations.

Choose TV display and a game, then Create room. Scan the QR code or enter the code in that game on a phone. The first phone to join hosts. Any game can also start from a phone. The display can attach or disconnect at any time. Property Wars has View board in the phone menu during play.

The five new TV creators reserve a code with a conditional write under the existing game path. Firebase rules must allow the temporary record with tvLobby89 and created. Unclaimed codes expire logically after one hour and can be reused. Property Wars keeps its existing lobby format. Test on your hosted site before a party.

## Earlier releases

# Game Night v8.8 · Most Likely To

Punchline After Dark adds 120 original questions for adults. In Game settings & packs, choose Clear, then select Punchline After Dark under Opt-in only, confirm everyone playing and watching is 18+, and save. It can also be mixed with other packs. It is excluded from the default, New mix and classic filters.

Finish existing Most Likely To rooms before updating. Back up any local question edits first. Replace most-likely.html, most-likely-tv.html, questions.html and questions.js together, then refresh phones and shared screens. The question editor stores drafts separately for each library version.

## Game Night v8.7 · Homepage

For an existing 8.6 installation, replace index.html only. Existing games and room data are unchanged. Room codes are scoped to each game. Join room passes the code to the selected game, where players finish joining. Use TV display to host Property Wars, or to display one of the other five games hosted on a phone.

Quick Play considers player count, availability of a shared screen and whether to include Punchline. Check individual packs for adult content. Recently opened stores up to three game identifiers in this browser. Use Clear recent games to remove them. The standalone preview is for offline practice.

# Game Night v8.6 · Property Wars

## Updating from v8.5

Finish any matches, replace property-wars.html and property-wars-tv.html together, refresh all devices and open a new room. Earlier clients and rooms are incompatible. No hub, card library or Firebase configuration changes are needed.

## Choosing the game length

On the host phone, open Match settings in the lobby. Practice uses the same Game length menu.

- Fixed games run for 4, 6, 8, 10, 20, 25 or 30 rounds. Eight is the default. Nobody goes bankrupt, and the highest total wealth wins.
- Last Player Standing has no round limit. If you owe more than your available cash for rent, an event or upkeep, you pay what you can and go bankrupt. Paying an exact bill or choosing to spend your last pound is safe. Unused perks expire and properties go back on sale without their houses. You can watch the rest of the match and retain host controls.
- Rising upkeep is optional and starts enabled in Last Player Standing. Each remaining player owes £15 at the end of round 11, £30 after round 12 and £15 more each round thereafter. If the same bill eliminates everyone left, the highest cash balance before that bill wins. Equal leaders share the win. With upkeep off, games may run indefinitely.
- In Last Player Standing, the live board ranks players by cash. Eliminated players keep their finishing places. The final survivor wins. If the host ends early, the wealthiest remaining player wins. Play again resets all seats and retains the settings.

## Reconnecting

- Refresh the same tab to recover the phone seat or TV board automatically when browser storage is available. After closing a tab, use the same room code in the original browser and profile. A new browser cannot take over an existing seat.
- A missing TV does not stop a running match. Reopen the display with the original code. You may need to tap Enable sound again. A visible display requests a screen wake lock where supported.
- Phones appear away after 35 seconds without a heartbeat. Once away, a seat rolls automatically and passes on purchases. The ordinary turn timer still applies before the away threshold. Reconnect to take back the next available decision.
- After 45 seconds of host inactivity a connected phone takes over. If all phones are away while the TV is running, the match pauses when detected. Reconnect and use Resume. A room without any connected devices has no background referee.

## Host controls

During play, open the phone menu and choose Manage players. Pass on a pending offer, skip a roll, transfer hosting to a connected phone, or replace an away player with a computer. A replaced player cannot rejoin that match. The computer keeps the portfolio and buys affordable properties. Play again retains computers. Back to lobby removes them. Pause before discussing a replacement if needed.

## Before a party

Test with a hosted display and two separate phone profiles. Try refreshing mid-turn, locking one phone, rejoining, handing over host controls and reopening the display. Confirm sound and wake behaviour on the device used for mirroring. The offline preview only runs practice and cannot validate the live connection.


## Game rules

Default length is eight rounds with 15 seconds per live decision. Use Play, Properties, Standings and Activity on your phone. Properties includes the board route. Activity shows the last 32 actions. Finish old games before upgrading and start a new room afterwards. Version 8.6 rooms use new rules and cannot be joined by earlier versions.

The six event stops share 54 cards, shuffled without replacement. Active perks appear in Play and Properties. Discounts apply to the next purchase, rent holidays to the next rent payment, and double rent to the next unprotected collection. One charge per eligible action. Bonuses expire at the end. Free renovations choose the highest upgraded rent, with £150 cash if no property qualifies.

Final scores count cash, property and house values, then district bonuses. Equal leaders share the win. The TV cycles through qualifying awards after the podium. Reduced motion keeps the final standings still. Phones show all six awards, including shared awards. Biggest Spender counts actual property and house costs. Lucky Devil counts positive card payouts.

The TV shows a landscape for each stop, a district skyline, owner tokens and house markers. Roll dice on your phone, follow the highlighted token and choose Buy or Pass after the roll. The decision clock starts after movement. Reduced motion follows device preferences. Vibration depends on browser support.

30 stops, with eight properties and two events per district. The badge by the rent shows the owner. A house icon marks an upgrade.

From v8.0, finish current games, replace both Property Wars HTML pages together and refresh all devices. Create a fresh room.

For an existing V7.9 installation, replace index.html and add property-wars.html and property-wars-tv.html alongside it. Keep both pages on the same HTTPS site. The previous five games and their data files are unchanged.

On the TV source device choose TV then Property Wars. Open a new room, enable sound and mirror the display to Apple TV if desired. Players open the QR link on their phones or enter the code under Play. The first phone hosts. Choose a fixed length or Last Player Standing, then start with two to eight players. Each player needs a separate device or browser profile. Rejoin with the same browser and code. The TV can reopen an existing code. To stop a TV session, close its page. A stalled display does not block an active match.

The new Firebase REST room path is rooms/gn-wars-ABCD, using the existing database. No database rules are changed. Verify the intended read and conditional write permissions on this path before use. This client-managed release is for trusted groups, with public game information and no server referee. Room codes are for joining, not access control. Closing the site does not delete remote rooms. Offline practice and the preview never need Firebase.

Each player starts with £1,500. Base rent is half price plus £100 for a house. Owning 2, 3 or 4+ sites in a district boosts that whole rent by 15%, 30% or 50% respectively, rounded to the nearest pound and capped at available cash. Build one house per site for £150 before rolling, at most once per turn. First departure is free of any lap bonus. Subsequent laps add £250. Final wealth includes all purchases, house costs and £200 for owning sites in all three areas. Equal totals tie. The clock skips an unanswered roll and passes on an unanswered purchase. Host inactivity allows takeover after 45 seconds.

Location names are used for fictional play. Prices and events are invented. Artwork is illustrative.

## Earlier releases

## Final QA and mobile improvements

This update applies to V7.8. Copy the update files together once active rooms have finished, then refresh the affected pages. The complete build includes all earlier TV and phone changes. No question files or Firebase configuration changed in this release.

Most Likely To retries interrupted votes in the same open round. Wait for the locked vote message before leaving the page. An unsent vote is discarded if the target is unavailable or voting ends. Rude and Dark humour packs require explicit opt-in. A page reload clears those preferences for new rooms. Existing rooms keep the host's current pack choices. Punchline remains a dedicated 18+ game for at least three players.

Last One Standing keeps the input position when the form refreshes during a round and clears old text on a new turn. Higher or Lower uses less work to pick comparisons from a fresh pack. All scoring and game modes remain unchanged.

## V7.8 TV update

## Optional shared display

Open the TV page for the matching game on a second browser, enter the room code and enable sound there. Mirror that screen to Apple TV if needed. Use the existing sound sync test on the actual output. Allow voice only on the display you want to read prompts. Phones can play independently.

Use Play again for the same settings or Back to lobby to change packs or invite friends. Both actions are on the host phone. Keep the TV connected for the next match. For an active V7.7 group, finish first and reload the pages together so the host sees the new lobby option. Practice and TV demos run separately.

Default length is eight rounds with 15 seconds per live decision. Use Play, Properties, Standings and Activity on your phone. Properties includes the board route. Activity shows the last 32 actions. Finish old games before upgrading and start a new room afterwards. Version 8.5 rooms use new rules and cannot be joined by earlier versions.

The TV shows a final-round cue only for a known round limit. Podiums use shared places on ties. Highlights reflect votes received, winning or correct streaks, prediction awards or lives left, depending on the game. The Hot Seat retains its additional Awards control.


## Last One Standing

Finish active Last One Standing rooms before replacing both pages. Reload all phones and displays together. Exact matches ignore accents, punctuation, spacing and case. Similar answers are suggestions for the host, never automatic penalties. Check the first submission before marking a duplicate. Players can request one review per round while a loss is pending. Accept or restore to cancel a loss, or confirm the penalty. Decisions become final when you advance. If everyone would go out, all keep their last life. At the round limit, equal leaders share the win.


## Higher or Lower

Update both phone and TV pages and packs/high.json together. Finish any active Higher or Lower game first and refresh both devices. The scoring rules changed for Supercars, so old versions cannot join new Higher or Lower rooms.

Select the side matching the heading. In Supercars, choose the shorter published time. In year categories, choose the later year. All other categories use the higher number. A correct answer is still one point. Misses and wrong picks break a streak. Personal bests are saved on each browser by name, separately for practice and live play. Equal names on one browser share that record. Default length is eight rounds with 15 seconds per live decision. Use Play, Properties, Standings and Activity on your phone. Properties includes the board route. Activity shows the last 32 actions. Finish old games before upgrading and start a new room afterwards. Version 8.5 rooms use new rules and cannot be joined by earlier versions.

The TV shows round streaks and each player's best streak from this game only.

The game uses fixed published figures. Acceleration testing conditions can differ. The Corvette ZR1X uses the [Chevrolet prepared-surface result](https://news.chevrolet.com/newsroom.detail.html/Pages/news/us/en/2026/jan/0113-zr1x.html). The illustration on each card is decorative. Flag glyphs depend on device support. Count-ups respect reduced-motion preferences.

Easy and Hard favour the wider and narrower ends of the available gaps respectively. Play history, ties, recently shown items and remaining pairs can limit the choice. Comparisons use proportional gaps for quantities with large ranges, absolute gaps for dates, atomic numbers and acceleration times.


## The Hot Seat

Refresh The Hot Seat on phones and TV together before starting a fresh room. Equal turns is the new default. It rounds up to a full rotation based on the starting group. Choose Standard for an exact round limit. A player in the seat can swap once per turn before locking in. Swaps restart the countdown and clear all predictions for that question. On a reveal, guesses are public. The player in the seat is excluded from prediction counts. Timeouts and void rounds earn no points and do not dilute accuracy.

At the end, tap Who knows you best? on your phone for head-to-head results. You got means predictions you made about them. They got means their predictions about you. Match is total correct guesses divided by total predictions between a pair who have both guessed. The biggest surprise is the lowest success rate with at least one incorrect guess, favouring larger samples in a tie. Best Friend counts correct guesses in one direction. Awards share ties and skip categories without meaningful results. Use Awards on the TV after the game to step through them. Match statistics are in the current room and reset on rematch. No permanent account or new database is needed.


Open index.html to choose a game. Play opens the phone view. TV display opens the optional matching spectator page. Phones and TV must select the same game. Each game has its own lobby and four-letter codes. Switching games starts a fresh lobby.

## V7.4 stability update

Finish active rooms before upgrading and refresh every phone and display together. The three newer games use a revised round schedule. Old versions cannot join their new rooms.

A host’s browser remembers recent question identifiers locally. Use Clear local question history in settings (Clear local prompt history in Punchline) to reset future deals without changing points. Small packs recycle as needed. History is limited to 100 recent Most Likely To questions, 120 Punchline prompts, 120 prompts in each of The Hot Seat and Last One Standing and 100 Higher or Lower comparisons including item identifiers.

In Most Likely To and the three newer games a pending answer retries only while that round is open. Confirmation requires a working connection. Returning to the same room in the same browser tab can restore pending submissions and a Last One Standing draft if session storage is available. Closing the tab can discard unsent answers. Host inactivity for 45 seconds enables handover. After 90 seconds inactive players are marked away. If advancing would end play because someone is away, wait for them to rejoin or explicitly end via Menu.

## Publish on your existing site

Back up the current site. For a full installation, publish the contents of Game-Night-v7.9 at the existing site root, keeping other project files. Preserve any newer local edits to cards.js, questions.js and your existing configuration. No install or build is required. Finish active games before updating, then refresh all devices. Old index.html?room=ABCD invitations redirect to most-likely.html.

The project continues to use the existing Firebase Realtime Database via REST. Check that your existing rules allow the new game paths under rooms/gn-hot-CODE, rooms/gn-high-CODE and rooms/gn-last-CODE, including their readers. Do not make the entire database public. No rules or live room data have been changed by this package. Test hosting and joining on two phones, a reconnect and your optional mirrored display before a party. Room codes are for casual play with trusted friends. Submitted answers, player names and game state are readable by clients with database access, including answers hidden on screen. Avoid sensitive information. Expired rooms can be reused after six hours of inactivity. This does not delete records automatically.

## Packs and settings

Open Packs & settings before practice or hosting, or use it as host in the lobby. Select any combination. Save settings remembers your choices in this browser. Restore defaults and save to reset. All players use the host’s settings. Mixed games cycle through packs with prompts left before reshuffling. Equal turns rounds up to a whole rotation based on starting player count. Easy and Hard favour wider and narrower gaps among unused items respectively. Accelerating reduces the timer by two seconds per round to a five-second floor.

The Rude 18+ packs in The Hot Seat and Last One Standing contain sexual humour. All standard excludes them. Each requires an explicit adult confirmation. The selection lasts for the current page, including rematches. Refreshing resets new-room preferences to standard packs. Existing live rooms retain their host’s selection. Enabling adult material displays a notice in both lobbies. This is a content preference, not age verification.

## Three new games

Enter a name and tap Host a game. Select Settings in the lobby to change the length and timer. Share the code or link and wait for everyone to join. Two to eight people can play. Use separate browsers or devices. Guests can return in the same browser with their code. After 45 seconds without a host heartbeat an active player can take over. A player is marked away after 90 seconds. Menu lets the host pause, add time, close answers, hand over or finish. For offline practice choose Play with bots.

- The Hot Seat has 180 four-choice questions. Each player takes a turn answering for themselves. Everyone who predicts their answer gets a point. A missed pick voids the round. For equal turns choose a round count divisible by the number of players. End scores show how often others predicted each player.
- Higher or Lower has 682 entries. Mix any of 21 categories. Pick the side that fits the heading. Each correct answer adds a point. Exact ties are excluded. The scoreboard shows best streaks.
- Last One Standing has 168 prompts. Submit a unique answer before the deadline. The first accepted entry reserves it, ignoring case, punctuation and spaces. The host can reject and restore answers before applying lives. A miss or rejected answer costs one life. If all remaining players would be eliminated together, they keep one life for the next category. Most lives wins at the round limit. Equal leaders share the win. Eliminated hosts can still manage play.

## Editing the new packs

Edit the JSON files in packs. Run python3 packs/update.py in the site root to refresh the embedded copies on both screens, then publish both HTML files together. Each key is a pack name. Each row starts with a prompt followed by its answer choices. The Hot Seat needs exactly four answers. Last One Standing uses sample answers for bots only. Higher or Lower stores categories with name and number pairs. Keep the category names unique. The update tool uses only the Python standard library. No scripts need to run on the server.

Higher or Lower uses fixed reference data. The comparisons do not rely on live APIs.

- [Total area, including water, in km²](https://theworldfactbook.org/rankings/area-total.html)
- [Premier League goals](https://www.premierleague.com/en/stats/top/players/goals?season=all&statMetric=goals) and [Opta](https://theanalyst.com/articles/premier-league-all-time-top-goalscorers)
- [Best Picture winners by film year](https://www.wrongenvelope.com/best-picture/)
- [SQA chemistry data booklet for atomic numbers](https://www.sqa.org.uk/sqa/files_ccc/n5-chemistry-data-booklet.pdf#page=4)

- [Premier League assists](https://theanalyst.com/articles/most-premier-league-assists-players)
- [Total medals in Paris](https://www.olympics.com.au/games/paris-2024/medal-table/)
- [2019 worldwide box office in US dollars](https://www.boxofficemojo.com/year/world/2019/)
- [UK singles by chart year](https://www.officialcharts.com/chart-news/the-best-selling-singles-of-all-time-on-the-official-uk-chart__21298/)

- [Premier League appearances](https://theanalyst.com/articles/most-premier-league-appearances)
- [2025 estimated populations](https://theworldfactbook.org/rankings/total-population.html)
- [2001 worldwide box office](https://www.boxofficemojo.com/year/world/2001/) and [2023 worldwide box office](https://www.boxofficemojo.com/year/world/2023/)

The additional Higher or Lower packs use fixed snapshots and dates. Video games and consoles use initial release years. The car round awards the faster 0–60 mph time. Published acceleration tests vary by method. YouTube uses upload years rather than changing view counts.

- [Video games](https://en.wikipedia.org/wiki/List_of_best-selling_video_games) and [consoles](https://en.wikipedia.org/wiki/List_of_best-selling_game_consoles)
- [Books](https://en.wikipedia.org/wiki/List_of_best-selling_books) and [YouTube](https://en.wikipedia.org/wiki/List_of_most-viewed_YouTube_videos)
- [UK Christmas singles](https://en.wikipedia.org/wiki/List_of_UK_singles_chart_Christmas_number_ones) and [Eurovision](https://www.eurovision.com/eurovision-song-contest/malmo-2024/malmo-2024-grand-final/)
- [Planetary diameters](https://nssdc.gsfc.nasa.gov/planetary/factsheet/), [building heights](https://en.wikipedia.org/wiki/List_of_tallest_buildings) and [acceleration](https://en.wikipedia.org/wiki/List_of_fastest_production_cars_by_acceleration)

See PUNCHLINE.md for Punchline. Most Likely To opens at most-likely.html. The TV timing notes apply across the hub.

## TV audio and Apple TV

1. Start mirroring. On the TV setup page open AirPlay audio sync. Start at 0.0 seconds.
2. Tap Test bell + white bar. Watch the TV. Raise the head start if the bell is late, lower it if early. Retest until the white bar and bell line up. Each step is 0.1 seconds. Both games share the saved setting on this browser and site. Reset to zero for a different audio route.
3. Check voice reports when the browser says it started speech. This does not measure when sound reaches the speakers. If speech starts quickly but arrives late, try the display computer’s own speakers or a wired output.
4. Connect the room as usual. Countdown and winner sounds can be sent early because their target time is known. If needed, all screens hold the suspense until the advance plus 0.6 seconds, up to 5.6 seconds in total. Without compensation, the original reveal timing is unchanged. No change is made to voting or scoring deadlines.

The TV tries to stream updates and uses timed checks if streaming fails. It reports the selected advance in its existing short-lived availability record, even if speech is disabled. With several displays the longest active lead determines the reveal duration. A browser or wireless device may buffer audio already sent. Short-notice timer changes cannot recall those sounds. Sudden actions including reading a prompt, card flips and submissions cannot be sent before they happen. The voice prefers installed English voices. A fluctuating output delay can only be approximated by a fixed setting.


## Most Likely To

Use Play a practice game to try the phone page offline with four automatic voters. For a live room, enter your name, host and share the code or invite link. Use one browser profile per player. There are eight seats, including absent friends. With two people, enable self-voting or add an absent friend so everyone has a choice. Tap a white name card and confirm. If enabled, changes are possible until voting closes.

Voting closes on the last vote, at the deadline or when the host reveals early. A sole winner receives two points. If several people share the most votes, each receives one. No votes means no points. Absent friends are eligible to win without voting. The host advances after each result. Skipping discards the current votes and draws a spare question for the same round. Local reaction buttons do not send messages to the room.

Tap the score button for standings, a refresh, pause, timer extension, host transfer and player controls. Late joiners normally vote from the next round. Use the same browser and Rejoin after closing a tab. Explicitly leaving releases your seat. After about 45 seconds of missed check-ins another active phone can take over. After 90 seconds a player is marked away. Cast votes remain valid. With too few voters, the game can settle the votes already received or pause until it can resume.

## Questions

There are 1,537 questions, including 1,267 original questions, 150 earlier additions and 120 in Punchline After Dark. The default uses 135 new questions. New mix includes Christmas Day as well. In settings, Clear and select just the packs you want. All standard classics includes the July bank except Rude, Politics and Dark humour. Those three packs and Punchline After Dark are opt-in. The original material has not been age-certified.

Shuffling alternates between chosen packs while they have cards, avoids duplicates and deprioritises up to 100 recent questions on the host device. A smaller pool can run out of spare skips. If a game needs more questions than the selection offers, reduce rounds or add packs.

Open questions.html to search, add, change or disable questions. Drafts stay in the same browser. Export questions.js, back up the prior file and replace it on the site between games. The standalone previews use embedded decks and do not change when the hosted file changes.

## Optional shared screen

Open most-likely-tv.html on a separate display. Preview a game is offline. For a live match enter the phone room code. The hosted lobby shows a QR invitation. For Apple TV, mirror the separate Mac or iPad using Screen Mirroring. Keep this tab visible. Everyone votes on their own phone.

The TV has volume, countdown, gameplay and winner controls. Leave the voice checkbox enabled to let the host tap Read on TV. The browser voice may depend on online services. The TV has no vote and takes no seat. No TV connection is needed for the phone game.

## Data and verification

New room records use rooms/mlt2-CODE. The game checks room versions before writing and retries conflicts. The interface shows totals at reveal, but raw room records contain votes and are accessible to clients with read permission. This is for trusted groups, not confidential polling. TV voice availability uses a short-lived readers entry. Rooms expire in the app after six inactive hours. That does not delete database records on a schedule.

Group stats are shared across the existing project and enabled by default, as in the original. Switch off Save results to group stats before starting for a match without all-time logging. Existing July results are read as stored. New results are keyed by round under stats/history and aggregated in the new stats view. Old clients do not include new records in their stored leaderboard totals. Reset all group stats is destructive and requires typing RESET. Access is controlled by the project's existing Firebase rules.

Before party use, try the published site on two or more phones. Check invitations, voting, timer expiry, a reconnect, the TV speaker and the saved leaderboard. The offline simulations exercised the rules, mock room transport, question editor and TV logic. Live Firebase permissions, physical layouts, speech output and AirPlay were not verified.
