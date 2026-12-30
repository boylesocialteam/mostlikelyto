# v9.4 checks

All 76 Node tests passed. Local browser previews checked homepage artwork and title, Quick as the initial view, Roulette selections at lock and a clear spin, Race Day's 3D paddock, programme and avatar tracker, and four-player Auto practice at 10 rounds. Final text and artwork edge adjustments were made afterwards.

2,000 four-player and 2,000 eight-player games used the practice upgrade strategy, buying whenever affordable, with ties split. Win shares by starting seat ranged from 23.75% to 26.58% at four players and 11.6% to 13.63% at eight. These are samples with computer decisions, not guarantees of equal results.

The separate headless Chrome runner aborted on launch. Live Firebase rooms, physical devices and AirPlay were not tested for this release.

## Previous results

# Game Night 9.3 merged release

68 of 68 Node tests passed, including simulated homepage TV switching, all eight phone and TV links, Racing room-code routing, race rules and the v9.2 integration suite. Racing scripts passed syntax checks. The TV app and assets match the supplied v2.5 play build. Property Wars, Roulette and Firebase settings are unchanged from the integrated v9.2 build.

The local environment blocked the HTTP listener. The browser results below are from the supplied Racing build. Live Firebase, physical phones, television playback and AirPlay remain unverified for this merge.

## Supplied Racing test history

# Test results for v9.3

Recorded 30 December 2026. Only tests that were actually run are listed as passed.

| Test | Result |
|---|---|
| `node --test tests/*.test.mjs`: all rules, including 15 for Horse Racing | 64 of 64 passed |
| `tests/racing-e2e.mjs` 01: rooms, hosting, settings, phone-made room pairs with a TV | Passed |
| 02: a full three-race match on three phones, with a lost reply, a TV refresh mid-race, a phone dropping out, every payout and a rematch | Passed |
| 03: the 3D TV runs the saved race and reports the saved result | Passed |
| `tests/e2e.mjs` 14: homepage and every other game still open and play | Passed. Its game count was changed from 7 to 8 |
| `tests/e2e.mjs` 03: Roulette bet and payout | Passed |
| Commentary: 1,200 written races | No overlapping lines, no winner named early. In 38 lines the named leader was about half a length or more behind when spoken |

These ran in Chromium with simulated phones and an in-memory stand-in for Firebase. The machine has no graphics card, so test 03 ran at low quality and a few frames a second.

## Not tested

Real frame rate, Safari, real iPhones, AirPlay, the live Firebase database, and how the commentary sounds by ear.

---

# Test results for v9.2

Recorded 30 December 2026. Only tests that were actually run are listed as passed.

## Run on the final v9.2 code

| Test | Result |
|---|---|
| `node --test tests/*.test.mjs`: rules, payouts, awards, table geometry, camera, ball physics, dealer timing | 49 of 49 passed |
| `tests/phone.browser.mjs`: 16 screen sizes in both views, finger dragging, shared slip, remembered choice, confirm to result, looking back | 36 of 36 passed |
| `tests/sound.browser.mjs`: levels, clipping, dealer recordings, wheel sound timing | 6 of 6 passed |
| `tests/practice.mjs`: phone practice and TV preview, no database requests | Passed |

These ran in Chromium with simulated phones, not on real ones.

## Multiplayer, `tests/e2e.mjs`

The v9.2 run was stopped on request, to be completed by ChatGPT.

| Test | On v9.2 |
|---|---|
| 01 TV room, 02 phone room, 03 lost reply and double tap, 04 change bets and funds | Passed |
| 05 to 15 | **Not run on v9.2** |

On v9.1.4, tests 01 to 14 passed (03 after its selector was updated). Test 15 passed once and failed once there, unable to click the phone's menu button. That version had two menu buttons that swapped as betting opened. v9.2 shows only one, which should remove the cause, but this has not been confirmed.

## Also not run on v9.2

- `tests/wheel3d.browser.mjs`, last passed on v9.1.4. Since then the wheel's picture has not changed, but its sound connection has.

## Not tested

Safari, real iPhones or iPads, AirPlay, HDMI, how it sounds by ear, vibration on a real phone, and the live Firebase database.
