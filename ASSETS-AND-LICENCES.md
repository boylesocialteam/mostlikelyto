# Roulette assets and licences

| Item | Source | Licence | Cost |
|---|---|---|---|
| Three.js r188, `tv/vendor/three.js` | threejs.org, trimmed to the parts used | MIT, `tv/vendor/THREE-LICENSE.txt` | Free |
| Wheel geometry, wood, brass, felt, lighting | Generated in code, `tv/wheel3d/` | Original to this project | Free |
| Wheel, ball, chip, bell and music sounds | Generated in code, `tv/audio/foley.js` | Original to this project | Free |
| Dealer voice, `tv/audio/dealer-c/` | A computer-generated voice, not a recording or copy of a real person: designed in VoiceStudio with the OmniVoice engine | **Non-commercial use only** (the OmniVoice model is CC-BY-NC). Replace it before using Game Night commercially | Free |
| Room murmur, `tv/audio/room.mp3` | Kokoro-82M, 35 overlapping computer-generated voices, `tools/room.py` | Model under Apache 2.0 | Free |
| Backup dealer voice | The device's own British voice, only if a recording will not load | Provided by the device | Free |
| Numerals and titles | Times New Roman and Georgia from the device | Not bundled | Free |

There are no downloaded images, 3D models, sound recordings or fonts, and nothing loads from another website. The voice models themselves are not included: the website only plays the finished files.

# Horse Racing assets and licences

**Attribution required (CC BY 4.0). Keep this credit wherever the game is published:**
- Horse mesh and base animation: "Horse Walk", "Horse Trot" and "Horse Run" by Amitesh Nandan (creatureanimator), https://sketchfab.com/creatureanimator, licensed under https://creativecommons.org/licenses/by/4.0/
  - https://sketchfab.com/3d-models/horse-walk-93b53ddcec414592842753d1819f3133
  - https://sketchfab.com/3d-models/horse-trot-7e24b8c46d284b519d416035e6445903
  - https://sketchfab.com/3d-models/horse-run-b7421fcc3b9b4065b2b330a3bc7e9a79
  - Changes made: combined, re-rigged, re-timed, subdivided, re-textured, tail and dock replaced, muscle shapes, mane and tack added.

- Race Day commentator (v9.4.1). Generated locally with VoiceStudio and OmniVoice using the synthetic Race caller D voice. The same reference was used for all 622 names, 201 phrases and eight reserve number calls. The recordings were trimmed, levelled and encoded for playback.

**Non-commercial use only.** This project uses the same OmniVoice model as the Roulette dealer. See the dealer attribution above. A separate licence or replacement recordings would be needed for commercial use.

**No attribution required (CC0):**
- Human base mesh, body shapes, weights, skins, hair, shoes, hats and casual clothes: MakeHuman system assets
- Crowd suits, dresses, hats and hair: MakeHuman community packs suits01, dress01, hats01 and hair01 (toigo, Aethelraed, Jujube, cortu and others), released CC0 at files.makehumancommunity.org
- Sky and light probe: Poly Haven, "JE Gray Park"
- Turf textures: ambientCG, Grass001 and Grass004

**Typeface:** Barlow Condensed, The Barlow Project Authors, SIL Open Font License 1.1

**Code:** three.js (MIT)
**Tools:** Blender 5 (cloth simulation of the racing silks, rendering of the crowd, trees and hedge, all of which were made for this game)

**Trackside boards (`boards.webp`):** made for this game. All sponsors are invented; any likeness to a real business is accidental. Lettering drawn with fonts under the SIL Open Font License: Alfa Slab One, Lobster, Archivo Black, Bungee, Abril Fatface, Fredoka, Righteous, Josefin Sans, Black Ops One, DM Serif Display, Barlow Condensed.

**Horse names:** real racehorse names gathered from the public sources listed in `HORSES.csv`. No connection with, or endorsement by, their owners is implied.

**Jockeys and trainers:** real people, matched to each horse from race results and horse profiles where they could be found. The `Match` column in `HORSES.csv` says which pairings were looked up, which were not, and which are stand-ins. They are used only as names on a racecard for made-up races. No connection with, or endorsement by, anyone named is implied, and the game makes no comment on anyone’s riding or training. To change or remove a name, edit `racing/course/connections.js`.

**Page sounds (`racing/foley.js`):** generated in code. The ticket and payout sounds were made for Race Day and the rest are copied from Roulette. **Cover art and avatars (`racing/avatars.js`):** drawn for this project.

**Galloping runners (`racing/gallop.webp`):** pictures of this game's own 3D horses, so the horse model credit above applies to them too.

## Race Day v9.11.0
The 400 additional Jump name clips use the same synthetic Race caller D reference with the local VoiceStudio OmniVoice engine. The same non-commercial restriction applies. Race results are historical pairings. All in-game performances are simulated.
