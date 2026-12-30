# HANDOFF-TO-CHATGPT · Game Night Roulette

## 1. Versions, files and commands

- Base: Game Night v8.9. Build: Game Night v9.0. Wheel: 9.1.1, supplied and unmodified.
- Changed: `index.html` (Roulette tile, game list entry, Quick Play and help text), `README.md`.
- Added: `roulette.html`, `roulette-tv.html`, `credits.js`, `roulette/` (`engine.js`, `table.js`, `net.js`, `wheel.js`, `tv.js`, `phone.js`, `ui.js`, `shared.js`, `practice.js`, `cover.js`, `style.css`), `tv/` (supplied wheel and bridge), `tests/`, this file.
- Every other v8.9 file is byte-identical. There are no runtime dependencies, so there is no lockfile.
- Start: `python3 -m http.server 8080` in the site root, then open `http://localhost:8080/roulette-tv.html` and choose **Preview with computer players**. This needs no Firebase and shows every TV phase.
- Test: `node --test tests/engine.test.mjs`, `node tests/e2e.mjs`, `node tests/practice.mjs`.

## 2. Existing components reused

| From | Reused in Roulette |
|---|---|
| `property-wars.html` | Room code format, ETag conditional writes, server clock offset, tab resume, host takeover after 45 s, away after 35 s, wake lock, animal tokens and QR generator (copied unchanged), crown, entry page order, dialogs, buttons, podium and awards pattern |
| `property-wars-tv.html` | TV-created room with no seat, lobby layout, Create room / Show this room |
| `higher-or-lower.html`, `higher-or-lower-tv.html` | Compared for joining, TV pairing, retry of the same submission after a lost reply, reuse of expired codes |
| `index.html` | Tile markup, artwork style, Join room, Quick Play, How to play |

## 3. TV integration

- TV page: `roulette-tv.html`. Iframe: `tv/Game-Night-Roulette-v9.1.1.html?tv`. Bridge: `tv/roulette-bridge.js`, unmodified, wrapped by `roulette/wheel.js`.
- One iframe stays mounted from room creation to exit. It is remounted only for a rematch, to clear its local history, or after a load failure.
- Clock: `now() = Date.now() + offset`. The offset comes from the Firebase `Date` header and is corrected only when it is more than 1.2 s out.
- Fullscreen: use the parent's **Full screen** button at bottom right. The wheel's own button enlarges only the iframe, which hides all Game Night overlays.
- Sound: the parent is silent. All audio comes from the wheel. The parent calls `unlockAudio()` from **Enable sound** and again after a remount.

| Phase | Time | Parent overlay |
|---|---|---|
| Waiting room | until start | Full lobby over a dimmed wheel |
| Introduction | 7 s | Title and rules |
| Place your bets | host setting, 30 s default | Left panel, 1.5–20% across. Clock at bottom right |
| Betting countdown | last 10 s | Same, clock turns ruby |
| Bets locked | 4.2 s before `startAt` | Centre banner, removed at `startAt` |
| Spin | 12.25 s | None |
| Reveal | 1.5 s | None. The wheel's badge is the reveal |
| Winnings | 4.2 s | Left panel |
| Standings | 3.8 s | Left panel |
| Final results | until rematch | Full overlay with podium |

The brief suggested six seconds of results. This build uses 9.5 s in total so reveal, winnings and standings can each be read with eight players. Change `TIME` in `roulette/engine.js`.

## 4. Records (anonymised)

Locked spin, written by whichever connected device first saves the lock. The conditional write means only one can. `result` is drawn once with rejection-sampled `crypto.getRandomValues`.

```json
{"phase":"spin","spin":{"id":"SESSION/3","n":3,"result":17,"lockedAt":1800000000000,"startAt":1800000004200,"endAt":1800000016450}}
```

Public reveal and settlement, saved together in one write at or after `endAt`:

```json
{"phase":"results","settled":"SESSION/3","history":[[1,8],[2,31],[3,17]],
 "last":{"n":3,"result":17,"at":1800000016500,"rows":[{"id":"PLAYER_A","st":"in","stake":30,"gross":400,"net":370,"bal":1370,"rank":1,"was":2}]}}
```

- Duplicates: each stake is held under a round key that can be held and settled once. `settled` blocks a second settlement. Repeating the same slip is accepted without a second charge.
- The animation callback is never used for credits. The next step happens on the saved deadline.
- Late TV: during a spin the bridge catches up from `startAt`. After it, the parent shows the official badge, plus an "Earlier results" row above the wheel's own list holding only results that frame did not draw.
- Late player: joins at the next betting window with the opening credits.
- Trust limit: there is no server. The result is readable in the room record after bets lock, and a modified client could write false data. Do not describe this as cheat-proof.

## 5. Renderer version and requests

SHA-256 of the wheel in this build: `be7066b2cc36f4c95c2706cfba4ea912bd3f83a8ec1f2dbdff8e5ef80befe749`. It matches the supplied `SHA256.txt`.

Nothing below blocks this build. In priority order:

1. `RouletteTV.reset()`. Call `reset()` when a rematch starts. Expected: clear LAST SPINS and the winner badge and return to idle within one frame, keeping audio unlocked. Reason: today the iframe must be reloaded, which can lose the audio permission on Safari.
2. `RouletteTV.clearResult()`. Call at the start of each betting phase. Expected: fade the winner badge in about 300 ms and keep LAST SPINS. Reason: the previous WINNER stays on screen for the whole next betting window.
3. `?tv&controls=0`, or make the wheel's fullscreen button act on the parent page. Reason: its fullscreen button hides every overlay.
4. `RouletteTV.setHistory([17, 0, 32])`, newest first, called once after load. Expected: fill LAST SPINS without animation. Reason: one history list after a TV refresh instead of two.
5. `RouletteTV.audioState()` returning `'locked' | 'on' | 'muted'`. Reason: lets the parent hide **Enable sound** only when sound really works.
6. Optional: `RouletteTV.announce('place-bets' | 'last-call' | 'no-more-bets')`, called at betting start, ten seconds left and lock. Reason: dealer lines for phases outside the spin. If the wheel already speaks at the start of a spin, avoid a repeat.

## 6. Test matrix

Browser: Chromium via Playwright on Linux, software rendering, local Firebase stand-in. Evidence is `tests/` unless stated.

| Check | Result | Evidence |
|---|---|---|
| 1. TV creates, phones join, one host, no TV seat | PASS | e2e 01 |
| 1. Phone-created room pairs with TV | PASS | e2e 02 |
| 1. Artwork and layout at 375×667, 390×844, 1280×720, 1920×1080 | PASS | Screenshots at the first three. The 1920×1080 run was functional, viewed scaled down |
| 2. Confirm, sit out, early start, duplicate, stale, late, over budget | PASS | engine, e2e 03 and 04 |
| 2. Timeout, all pass, zero funds, new player mid-round | PASS | engine, e2e 05 and 08 |
| 2. Repeat and double without enough credits | PASS | e2e 04 |
| 3. Supplied payout examples, all 157 selections, adjacency, 3–4 split refused | PASS | engine |
| 3. 10,000 random rounds, credits conserved | PASS | engine |
| 4. TV reload five seconds into a spin | PASS | e2e 06 |
| 4. Late TV, TV lost mid-spin | PASS | e2e 07 |
| 4. Phone reconnect, closed tab | PASS | e2e 08 |
| 4. Host loss, connection outage | PASS | e2e 09. Host age was simulated |
| 4. Hidden tab | PASS | e2e 10. Visibility was simulated |
| 4. Missing callback, failed frame load | PASS | e2e 11 |
| 5. Ten rounds, eight players, ties, ranks | PASS | e2e 13 |
| 5. Rematch, exit, one iframe only, none after exit | PASS | e2e 12 |
| 5. Property Wars, Higher or Lower, home navigation | PASS | e2e 14. Smoke tests only |
| 6. Phone and TV agree on credits | PASS | e2e 03 |
| Audible sound, dealer voice, audio sync | NOT RUN | No audio output here |
| Live Firebase permissions and latency | NOT RUN | Live services were not contacted |
| Safari on Mac or iPhone, desktop Chrome, physical phones | NOT RUN | |
| AirPlay, Apple TV, smart TV browsers | NOT RUN | |

## 7. Known issues

Framework, for Claude:
- Client-managed trust model, as in section 4.
- Phones and TV poll, so a phone can show a result up to about a second after the TV.
- A phone locked for over 35 seconds shows as Away until it is woken. Confirmed bets are safe.
- Portrait TVs get a rotate message, not a dedicated layout.

Renderer, for ChatGPT:
- Previous winner badge stays through the next betting phase (request 2).
- Own fullscreen button hides overlays (request 3).
- Audio after an iframe reload needs checking on Safari (requests 1 and 5).

## 8. Attachments

`roulette-evidence/full-round.mp4` runs from betting through to the next round, TV beside phone. It has no audio track, because the recorder does not capture sound. The same folder has screenshots of the tile, lobby, betting table, reveal and scoreboard. Room codes shown came from a local test database.
