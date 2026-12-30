# Game Night v9.4

## Race Day

Kingswood Park now has named meetings, an opening programme, going and a feature race. Each horse has consistent speed, stamina, jumping, ground preference and consistency ratings. Five simulated runs are generated for this card. The latest figure is on the right. Form contributes 34% of the rating. Race suitability, ground and consistency make up the rest. The best rated horse gets the shortest price in that race's price list. The draw remains random and weighted by those odds. The names are real but none of these numbers represent real-world form.

The TV shows players beside their runners during the race. The phone pins your horses above the field. Existing racing URLs and database paths still work.

## Roulette

New players start on Quick. A saved Table choice takes priority. The TV lists confirmed selections for the 4.2 seconds after betting closes. Long lists show a count for additional bets. The list disappears when the wheel begins spinning.

## Property Wars

The game shuffles seats before each match. Order reverses after each round, so the player who ends a round starts the next. The host keeps control. Auto chooses 16 rounds for two players, 12 for three, 10 for four and 8 for five to eight. The host can override this.

Fixed matches start with one rent-free round. Houses cost £150 and count for £120 each. Upgrading four houses to a hotel costs £200 and changes the improvement value from £480 to £720. The base property price still counts in full. Compulsory bills and rent can take cash below zero by up to half the total base price of your properties. Debt counts against wealth and incoming funds pay it off first. Buying and building still require cash. Last Player Standing keeps its original elimination and valuation rules.

# Game Night · Change log

## 9.3 · Horse Racing

- New game: `racing.html` for phones and `racing-tv.html` for the TV, with six kinds of race at Kingswood Park.
- Win, place, each way and forecast bets, four race programmes, standings, awards and rematches. Offline practice against the computer on a phone.
- A recorded British race commentator who calls each race from what is on screen.
- Homepage: a Horse Racing tile, and Quick Play, Join room and help now include it.
- Roulette and the other games are unchanged from v9.2.

# Game Night Roulette · Change log

## 9.2 · Phone betting

- The betting screen is now one fixed page: a slim header, the table, then chips and buttons. The table has its own space, so the last row is never covered. On short screens it scrolls inside its own frame.
- Turn the phone on its side for a full casino layout with the controls beside it. Tablets have their own sizes.
- Quick bets: red, black, odd, even, low, high, dozens, columns and single numbers as large buttons. It shares the same slip and credits as the table, and your choice is remembered on that phone.
- Drag a chip onto the table. Drop it on a line or corner for a split, street, corner or six line. Tapping still does everything.
- Redrawn chips. Balances of 4,000 or more swap the 5 chip for a 1,000.
- The slip opens and closes above the chips, with plus and minus for each bet. It shows total stake, best return and best profit, adding up every bet that wins on the same number.
- After confirming, a map shows what each of the 37 numbers would do for you. The result screen marks the winning number on it.
- Results show profit or loss, stake, amount returned, each bet, and your place with any change.
- Previous rounds: open Results to look back at any round, your bets and what each one did. Kept on that phone until the tab is closed.
- Light vibration on taps, which can be turned off in the menu. Phones that do not allow websites to vibrate stay still.
- Sit out moves to the main button and appears when there are no chips down.

## 9.1.6 · New dealer

- A more natural British female dealer, designed in VoiceStudio, replaces the 9.1.5 voice. She is for non-commercial use only: see ASSETS-AND-LICENCES.md.
- All 123 lines are rewritten to sound like a person at a table, for example "Seventeen, black, odd and low." Numbers are no longer read as separate one-word sentences.
- Less processing on her voice, so its natural rise and fall is kept.
- The wheel is unchanged and still numbered 9.1.5.

## 9.1.5 · Sound and dealer

- A British female dealer with 124 prerecorded lines: greeting, place your bets, last bets, no more bets, every number with its colour, odd or even, high or low, straight-up wins, change of leader, final spin, winner and thanks. Lines rotate, so the same take is not used twice running.
- She closes betting once, never again as the spin starts, and calls the number only after the ball has settled in the picture.
- New sounds for the ball rolling and slowing, brass deflectors, pocket separators, wood, rotor, chips, payouts, final five seconds, closing bell, winning number, straight-up win and finale. Every knock comes from the real collision in the simulation, at its real strength.
- Sound settings on the TV: overall, wheel and chips, dealer, room, and dealer on or off. They are remembered on that device. Keys: M mutes, D turns the dealer on or off.
- Sound belongs to the page rather than the wheel, so it carries on through rematches, new rooms and a wheel reload. The first tap or key press anywhere turns it on. If the browser is still blocking it, a large Turn on sound button shows.
- The classic wheel keeps its own wheel sound. It follows mute but not the volume sliders.
- Phones stay silent. Practice on a phone is unchanged.

## 9.1.4 · Cinematic TV broadcast

- Four camera sequences: master to pocket, low across the rail, overhead, and slow orbit. Consecutive rounds never repeat one. There are no cuts. The ball is tracked as it drops, held in close-up while it settles, then framed with the winning number.
- The rim is slightly lower so the ball is never hidden on the near side.
- Betting: title transition, player readiness ticks, total credits on the table, larger clock and a final five-second countdown. Individual stakes and selections are not shown before betting closes.
- "No more bets" transition, then nothing at all over the spin.
- The winning number appears over the close-up once the ball has come to rest, with colour, odd or even, high or low. Zero shows only Green.
- Winnings and standings share one large board readable with eight players. Profit or loss is separate from the stake and the amount returned. Sat out, broke even and straight-up wins are marked. Balances count up or down, then players move to their new places. Ties share a position.
- Finale: podium, winner, net result for everyone, joint winners and six awards. New awards: Biggest comeback, Longest streak, Best straight up.
- The results screen now lasts 12 seconds instead of 9.5, so eight players can be read.
- Lobby and introduction use a low view of the wheel.

## 9.1.3 · High-fidelity 3D wheel

- New real-time 3D wheel (`tv/Game-Night-Roulette-v9.1.3.html`). Lacquered walnut bowl in jointed sections, brass inlays, faceted deflectors, recessed pockets with metal separators, turned brass turret, ivory ball and wool felt.
- Brass reflects the actual wheel around it. Shade in the bowl is measured from the wheel's own shape. The ball has a true contact shadow and film-style motion blur at speed.
- The ball is now a physics simulation: rolling, sliding, deflectors, separators, pocket. It is never nudged, slowed or snapped. The rotor has 37 identical pockets, so the simulated run is chosen first and the rotor is positioned so the pocket it fell into carries the official number.
- Each spin id gives its own launch speed, rotor speed, deflector contact and settling. Every display shows the same fall. Runs are never chosen by looking at bets or at the result.
- The ball no longer jumps from the old pocket to the track. The dealer collects it when betting opens and launches it at the spin.
- Impact sounds now follow the ball's real collisions. Other sounds are unchanged until 9.1.5.
- The 9.1.2 wheel remains as **Classic wheel** in the TV controls, or with `?wheel=classic`. The TV switches to it by itself if 3D graphics are missing, fail or run too slowly, and picks up the same spin.
- Resolution steps down automatically before that happens.
- Spin length, room timing, bets, wallets and payouts are unchanged.

## 9.0.1 · Wheel 9.1.2

ChatGPT's renderer update. See ROULETTE-UPDATE.md.

## 9.0

Multiplayer framework, phone betting and TV integration.
