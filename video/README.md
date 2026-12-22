# Vertical videos

`record.mjs` opens a real calculator in a phone-sized browser, types the numbers from
`ideas.json`, and saves a 12–14 second 1080x1920 MP4 plus a caption file for each idea.
No voice. The music is original, synthesized by `music.mjs` (no licence needed), and its drop lands on the final number.

The video fills the whole screen. On phones, Instagram, TikTok and YouTube cover its top, bottom and right edge with
their own buttons and text, so the hook and the numbers stay inside `SAFE` in `record.mjs`: 250 px free at the top and
320 px at the bottom.

Add an idea: copy an entry in `ideas.json`, change `path`, `intro` (the big number of the first second), `hook`, `hook2`, `question` (closes the video), the `steps`
(`type` fills an input, `select` picks an option), `focus` (what gets highlighted) and
`reveal.out` (a `data-out` name on the page; `{name}` in `sub` inserts another one).

Run locally: `npm run build && npx serve -l 5055 dist`, then `node video/record.mjs`.
Or on GitHub: Actions > Vertical videos > Run workflow.
