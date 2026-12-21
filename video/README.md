# Vertical videos

`record.mjs` opens a real calculator in a phone-sized browser, types the numbers from
`ideas.json`, and saves a 10–12 second 1080x1920 MP4 plus a caption file for each idea.
No voice. The music is original, synthesized by `music.mjs` (no licence needed), and its drop lands on the final number.

Instagram, TikTok and YouTube cover the top, the bottom and the sides of the video with their own buttons and text.
Everything that matters stays inside `SAFE` in `record.mjs`: 290 px free at the top, 440 px at the bottom, 130 px on each side.

Add an idea: copy an entry in `ideas.json`, change `path`, `hook`, `hook2`, the `steps`
(`type` fills an input, `select` picks an option), `focus` (what gets highlighted) and
`reveal.out` (a `data-out` name on the page; `{name}` in `sub` inserts another one).

Run locally: `npm run build && npx serve -l 5055 dist`, then `node video/record.mjs`.
Or on GitHub: Actions > Vertical videos > Run workflow.
