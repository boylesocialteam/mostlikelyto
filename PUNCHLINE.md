# Punchline v4 • 18+

## What to open

Open punchline.html in a browser with the other files beside it. Choose packs on the start screen and try a practice match with two random computer players. For multiplayer use the hosted site, invite friends with a link or four-letter code, and confirm the packs in the host lobby. UK v3.0 is the default. Clear removes all selections, + UK adds the British main deck, and Originals selects the six earlier Punchline packs.

Tap answers in reading order. Tap again to deselect. For two or three blanks, the numbers indicate where each response goes. Lock in once all blanks are filled. The judge sees the answers grouped together and awards one point to the winning combination. Punchline keeps a six-card hand. It does not implement special draw rules or other tabletop mechanics. The first player to 3, 5 or 7 wins.

Each selection needs at least one prompt and six unique answers per player. Some sets supply only one kind of card. For a small pack, add a main edition or combine several small packs. Matching wording across packs is dealt once per shuffle. A mix is drawn from the combined pool, so a large pack contributes more cards. Selecting family-labelled sets does not filter the rest of the library. All library content is available to anyone with access to the files, including adult and potentially offensive material.

## Source and counts

The supplied A Different CAH spreadsheet.xlsx provides 119 pack selections alongside six existing Punchline packs. pack-index.csv shows each set, including its number of multi-answer prompts. The site has 2,796 prompt entries and 13,898 answer entries across packs. Shared wording occurs in multiple sets. Counting once per type after folding case and spacing gives 12,159 distinct playable cards including originals.

Main editions use the marked UK, US and Canadian v3.0 columns and Australian and international v2.4 columns. Other main-deck rows are grouped separately. Themed packs and expansions combine the versions listed under each heading. Three unlabelled prompts were recovered from adjoining prompt rows. Blank runs were standardised to ___ and open questions received a trailing blank. Pick instructions are represented by the number of blanks. Empty cells, image placeholders, questions dependent on a missing picture, non-card notes, line scales, story sheets and alternative game mechanics were excluded. Some surviving text may still depend on context. Wording and variants follow the uploaded workbook rather than a separately verified retail edition.

## Install and update

For an existing v3 project, back up the current site and any custom drafts. Replace punchline.html, cards.js, library.html, library.js and import.js together. Keep your existing index.html if it already links to Punchline. The included homepage links both games. Deployment is manual. Finish previous matches before updating and refresh all phones after deployment.

Use Card library to search, edit, flag, disable or add cards. Choose a pack and Save pack CSV to export it alone. All packs exports the whole CSV. CSV and Excel imports add rows using type, pack and text in the first row. Optional fields are category, enabled and flag. Prompts take one to three ___ blanks. The supplied multi-sheet source is already converted. Use the flat exported CSV format for future imports.

Drafts stay local to the browser. Export cards.js to publish changes, replace the existing file of that name, and redeploy. Only people with website publishing access can update the live game. Back up drafts with Export cards.js before clearing browser data. Disabling a card does not remove its text from the download. Review flags include local host results for answers played five or more times without winning.

The existing Firebase database is used for multiplayer rooms under rooms/punch4-CODE. The card text is stored in cards.js, outside Firebase. Game records contain player names, pack names, card indexes and scores. The interface conceals submissions during judging, but room data is visible to anyone with database access. Use with trusted groups. Choose Leave to release a seat and pass hosting. Closing the tab holds a seat for reconnecting. The last person leaving deletes the room.
