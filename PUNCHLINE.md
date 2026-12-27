# Punchline V5.7 • Black and white • 18+

## V6.1 · TV audio timing

Upgrade from V6 by replacing index.html, most-likely-tv.html, punchline.html and tv.html together. Keep the other files, including your question banks. Refresh every device and start a fresh room.

1. Start mirroring. On the TV setup page open AirPlay audio sync. Start at 0.0 seconds.
2. Tap Test bell + white bar. Watch the TV. Raise the head start if the bell is late, lower it if early. Retest until the white bar and bell line up. Each step is 0.1 seconds. Both games share the saved setting on this browser and site. Reset to zero for a different audio route.
3. Check voice reports when the browser says it started speech. This does not measure when sound reaches the speakers. If speech starts quickly but arrives late, try the display computer’s own speakers or a wired output.
4. Connect the room as usual. Countdown and winner sounds can be sent early because their target time is known. If needed, all screens hold the suspense until the advance plus 0.6 seconds, up to 5.6 seconds in total. Without compensation, the original reveal timing is unchanged. No change is made to voting or scoring deadlines.

The TV tries to stream updates and uses timed checks if streaming fails. It reports the selected advance in its existing short-lived availability record, even if speech is disabled. With several displays the longest active lead determines the reveal duration. A browser or wireless device may buffer audio already sent. Short-notice timer changes cannot recall those sounds. Sudden actions including reading a prompt, card flips and submissions cannot be sent before they happen. The voice prefers installed English voices. A fluctuating output delay can only be approximated by a fixed setting.


## Preview or install

For a quick look, open the standalone HTML in a current browser and choose Play a practice game. The standalone copy embeds all 125 packs. Practice runs without a network connection with two random computer players. Host and Join require a connection to the configured Firebase project.

For the complete website, keep these files together and serve over HTTPS. The homepage still offers Most Likely To. For Punchline alone, replace punchline.html and tv.html. Keep your existing cards.js and Firebase settings. Finish any active match first. Refresh all devices and start a fresh room so the recovery rules are consistent. Standalone copies include the supplied deck.

## Mobile play

Hold a white card for just under half a second to enlarge it. Choose Move to front to change your own display order. It does not submit the card or change the order of selected answers. Small screens use tighter spacing. Both displays show a countdown bar in the last 15 seconds of a timed phase. The timer pulses from ten seconds and grows at five. Reduced motion disables the pulse.

## TV lobby and sound

The lobby shows room readiness, rotating tips and the host’s settings. Changes can take about 15 seconds to appear because settings travel with the existing host check-in. Before connecting, choose volume and which effects to hear under Sound effects. The countdown and bell, gameplay cues and winner effects can be toggled separately. Use Mute while watching, or Enable sound after a refresh. The display creates sounds locally. Phones stay silent.

## Read on TV

On the TV setup screen leave “Let the judge read prompts aloud on TV” enabled. Choose Show this room, then Test voice. On a mirrored Mac or iPad, keep this tab visible and select the TV as the audio output. A bookmarked display may need a tap on Enable sound or Enable voice. Use Preview a game and Read prompt to try a sample.

During answering, individual reveals and judging, only the current judge gets the speaker button at the top left. Tap to read the original black card, with “blank” for each gap. No submitted answers or player names are added. Tap again to repeat. The display can stop speech or mute all audio. The voice prefers British English and depends on the browser and installed voices. Some browsers use an online speech service. This feature does not pause the timer.

The display writes only a temporary availability marker under readers in its room, refreshed about every seven seconds. A disconnected display stops qualifying after 16 seconds. With multiple displays, one is selected for each request. The judge sends a short request for the current turn. The display reads text from its own deck. If availability writes are denied or speech is unavailable, the rest of the game can continue. Keep codes private. The judge check is part of the client app, not a database access rule.

## Optional TV display

1. Host a normal online room on a phone. Everyone plays and judges on their own phone. Practice is local to one browser.
2. On a separate Mac or iPad, open Punchline and choose TV display. Enter the four-letter code. You can connect mid-game. Preview a game runs locally without joining any room.
3. For Apple TV, connect both devices to the same Wi-Fi. On the Mac or iPad choose Control Centre → Screen Mirroring → your Apple TV. Use landscape orientation, keep the display tab visible and silence notifications. Mirroring shares the device screen, so keep private hands on separate phones.
4. The hosted lobby shows a QR code for joining by phone when the link fits. For the standalone TV or long URLs, use the room code. Disconnect or close the display whenever you like.

Phones use the existing room updates to find a display. Only a connected display reads the room, using the existing Firebase permissions. Each display adds reads while connected. The TV receives the room record, including encrypted packets, and renders public game information. It has no player keys, sends no moves and cannot hold up play. Keep room codes within your group. Rapid flips may pass between refreshes. Let each answer land before tapping again.

## Phase 8 checks

The pack menu builds its list when opened. The hand stays in place as other players submit, and hidden tabs suspend polling. The TV simulation checked preview, connection, lost network, anonymous reveals, winner timing, final results and read-only requests. Browser layout, live Firebase and physical AirPlay still need a device check. On the deployed site, scan the QR, check long three-card answers from across the room, close the TV mid-round and finish on phones.

## Play

Use one browser profile per player. Share the room link or enter the room code. Hosts can open Game settings and Choose packs before hosting or in the lobby. The UK deck is the default. Choose Save settings & packs to remember the setup in this browser. The same options work in practice. Tap the score in the top right for standings and host controls.

## Game settings

Classic starts with ten cards each, first to seven, rotating judges and individual reveals. Quick uses eight cards, first to three, a 30-second answer timer and simultaneous reveals with Pick 3 off. Party runs ten rounds with a 60-second answer clock and the winner judging next. Marathon uses twelve cards and a fifteen-point target. Presets can be customised.

Choose 1–99 points or rounds, or endless play. Select 6, 8, 10 or 12 cards. A group needs at least one eligible prompt and enough unique answers for every seat. Combine small packs with a main edition. Switch off Pick 2 or Pick 3, prevent late joining, hide losing authors, or disable changes to submitted answers. The winning player is always announced.

## Reveals and scoring

Pick cards in reading order. Drag numbered slots to reorder or tap to move one first. Tap a long prompt for the full text. After locking in, Change my answer is available until submissions close if enabled. The judge reveals one anonymous combination at a time. The numbered controls revisit combinations on all phones. Everyone else can review previous reveals independently. The judge compares the completed sentences and awards one point. A short suspense screen shows the winning answer, then the player and updated scores. Each phone reads the same room state, with timing differences possible over slower connections.

The score menu includes standings, personal stats and winning combinations for the current match. Final standings use equal ranks for tied scores. Awards use shortest average submission time, longest winning streak, highest win rate and rounds judged. Statistics include scored rounds only. Rematching resets scores and match history while keeping the group, settings and packs.

## Host tools

Open the score menu to pause, extend a timer by 30 seconds, skip a prompt, restart or end early. Open a player's name to transfer hosting, change the judge, skip a pending player or release a seat. Changing judge or skipping a prompt redeals the unscored round and preserves points. A skip must leave two possible submissions. With an answer timer, two or more submitted answers advance when time expires. If fewer are in, extend or skip. Judging time begins on the comparison screen. An expired judge timer waits for the host to extend or skip and never awards a random point.

On portrait phones, scroll the two-column hand. Tap the black question card for the full sentence. Tap cards to preview, tap again to remove, and drag numbered slots to change order or tap a slot to move it first. Lock In commits the cards. A fresh hand is dealt on roster changes that require new cards or when too few replacements remain. The player menu opens scores, seat controls and optional haptics on supported devices. Reduced motion follows system preferences.

## Room behaviour

The existing Firebase REST connection uses separate rooms/punch52-CODE records, conditional writes and retries. Card text remains in cards.js. Shared state contains player names, points, public keys, pack names, card indexes and sealed packets. Hands are encrypted for the player's browser. Each submitted combination is sealed for the judge and its author before judging. The judge's browser decrypts entries as they are revealed, or together in simultaneous mode. The game reveals shuffled combinations and the winner. The dealing browser can see the initial deal, and a judge's browser can associate submissions with authors. Room access and writes depend on your Firebase rules. Use trusted groups. This is not an authenticated anti-cheat system.

Use the same browser, origin and stored browser data to resume. An unfinished choice is kept in session storage for that tab. Reloading or returning triggers a reconnect. After 45 seconds without a host check-in, an available player can take over. After 90 seconds a missing player is marked away and keeps their seat. Their locked answer can still win. If the judge drops out for that long, or there are too few possible answers, play may pause or redeal. Removing a player explicitly can discard the round. Keep the seat if you expect them back.

From the score menu, hosts can open Recover round during active play. Refresh the room first. With two or more answers locked, close submissions early to judge those answers. If the judge cannot return to the original browser, redeal with the next judge. That discards the unscored question and answers and keeps points. Resume a paused game with three available players. A settled result survives exits. Leave gives up your own seat. The last explicit departure deletes the room. After six hours without activity the app treats the room as expired and the code can be reused. This is not scheduled database deletion.

## Verification

V5.6 simulated recovery covered host handover, missed check-ins, retained answers, early closing and judge replacement. Live Firebase, memory use, mobile touch and AirPlay still need physical testing. Local code simulations, including 48 matches and a four-client mock room, covered three to eight seats, the full pack catalogue (small sets paired with UK), encrypted hand separation, multi-answer ordering, stale turns, rematches, concurrent writes, late joins, host migration, network interruption and page reload. Before a group session, verify the deployed site on three actual phones. Test one match, refresh after submitting, lock the host phone for a minute and confirm another player can continue. Check the shortest screen in portrait and the full-prompt view. No live database changes were made during development.

## Source and counts


The supplied A Different CAH spreadsheet.xlsx provides 119 pack selections alongside six existing Punchline packs. pack-index.csv shows each set, including its number of multi-answer prompts. The site has 2,796 prompt entries and 13,898 answer entries across packs. Shared wording occurs in multiple sets. Counting once per type after folding case and spacing gives 12,159 distinct playable cards including originals.

Main editions use the marked UK, US and Canadian v3.0 columns and Australian and international v2.4 columns. Other main-deck rows are grouped separately. Themed packs and expansions combine the versions listed under each heading. Three unlabelled prompts were recovered from adjoining prompt rows. Blank runs were standardised to ___ and open questions received a trailing blank. Pick instructions are represented by the number of blanks. Empty cells, image placeholders, questions dependent on a missing picture, non-card notes, line scales, story sheets and alternative game mechanics were excluded. Some surviving text may still depend on context. Wording and variants follow the uploaded workbook rather than a separately verified retail edition.

