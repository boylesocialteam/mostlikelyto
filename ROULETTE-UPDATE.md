# Game Night 9.0.1 · Wheel 9.1.2

## Installation

Use one package. For an existing 8.9 or Claude 9.0 site, merge the contents of the update folder into the existing site root. Keep other game files, custom packs and Firebase configuration. For a fresh installation use the full site. Both include the phone page, TV page and all required Roulette files. Finish active rooms before updating and refresh both devices afterwards. The old wheel file can remain unused.

Open roulette-tv.html on the hosted site. Start Preview with computer players to check the TV locally without live rooms. For multiplayer, create a room and join on two phones. Use fictional credits only. No database rules, wallet logic or timing changes were made. The client-managed trust limitations in README.md still apply.

## TV changes

The same iframe handles each rematch. The renderer exposes reset(), clearResult(), setHistory(numbers), audioState() and announce(cue) on window.RouletteTV. The bridge cancels pending starts on reset. Only settled results feed the last six numbers, newest first, including repeats and zero. The winner badge fades over 300 ms when betting reopens. The parent restores history after refresh and retains the official result fallback if the frame misses a spin.

The TV uses ?tv&controls=0. Use the parent full screen, sound and dealer buttons. Move the pointer or tap the TV to show the controls between spins. Dealer speech is optional and depends on browser speech support. Enable sound if prompted. A running audio context cannot verify volume, speaker routing or AirPlay latency. Phone practice keeps the wheel controls.

## Verification

Run node --test tests/*.test.mjs on Node 24. The renderer suite uses browser and audio mocks. The browser tests in tests/e2e.mjs and tests/practice.mjs require Playwright with Chromium. The late TV test now checks the restored wheel history. The original handoff's browser passes apply to 9.0 only.

Before deployment test a real two-phone room, including a repeated number, a TV reload mid-spin, rematch, early lock, sound unlock and dealer calls. Check both Safari and Chrome and test AirPlay on the target TV. Confirm credits agree with the phones after reconnecting. Do not use renderer callbacks to settle bets.
