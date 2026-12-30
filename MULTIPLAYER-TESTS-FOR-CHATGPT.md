# Multiplayer test handover, v9.2

Please run the remaining browser tests on `Game-Night-v9.2.zip` and report the results. Do not deploy, and do not change live Firebase data. The tests use an in-memory stand-in for Firebase and block every request to the real one.

## Set up

Needs Node 22 or later.

```
unzip Game-Night-v9.2.zip && cd Game-Night-v9.2
mkdir ../pw && (cd ../pw && npm init -y && npm i playwright && npx playwright install chromium)
export PLAYWRIGHT_FROM="$(cd ../pw && pwd)/"
```

The slash at the end of `PLAYWRIGHT_FROM` matters.

## Run

```
node tests/e2e.mjs            all 15, in real time, roughly 15 minutes
node tests/e2e.mjs 15         one test, by its number
node tests/wheel3d.browser.mjs
```

01 to 04 have passed on v9.2. **05 to 15 are outstanding.** Failures save screenshots to `/tmp/fail-<test>-<player>.png`.

| Test | What it proves |
|---|---|
| 05 | Unconfirmed chips are not played. A round with no bets skips the wheel |
| 06, 07, 10 | TV reload, lost TV and hidden tab all show the official result |
| 08, 09 | Phone refresh, new player mid-round, host loss, Firebase outage |
| 11 | A broken wheel never stalls a round |
| 12 | Pause, end, rematch, leave |
| 13 | Ten rounds with eight players: every balance, tie and rank |
| 14 | The other games and the homepage still work |
| 15 | TV figures match the room. Bets stay private until betting closes |

## Look closely at 15

It failed once in two runs on v9.1.4, unable to click `[data-a=menu]:visible` on a phone as betting opened. The phone then had two menu buttons that swapped. v9.2 shows one at a time. Please run it at least five times.

## Things to know

- Without a graphics card the 3D wheel runs at a few frames a second and changes to the classic wheel by itself. That is expected.
- On a slow machine a failure may be timing. Run that test alone before treating it as a fault.
- `roulette/engine.js` decides and pays results. The wheel only shows them. Please do not move any payout into the wheel or its completion event.
- Please report any fault with the test number, message and screenshot before changing code, and do not loosen a test to make it pass.
