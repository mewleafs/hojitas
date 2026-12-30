# Backlog

Work top to bottom. Leafs Live's side is in its own `docs/BACKLOG.md` (H1 to H5).

- **C3 · The page**: built, with nine tabs (6 colours, 5 bodies, 6 things that grow, hat, eyes, glasses, scarf, wings, spots), *random* and *copy my code*. Left: the streamer's yes to its look, and a try on a real phone, inside the Twitch app too. New parts from the workshop are added at the end of `scripts/slots.ts`, then `pnpm kit`.
- **C4 · Unlocks on the page** (agreed 2026-12-30, with Leafs Live's H4). All of today's parts stay free; only new ones are locked. In two steps:
  1. **What each part needs** goes in `scripts/slots.ts`, and so in the kit file, the one list the page and Leafs Live both read: a track and a level, such as *Racha 3*. Everybody sees every part; a locked one has a padlock and says how to win it, can be tried on, and the copy button says what is missing instead of giving a code. `!hojita` alone answers with the viewer's own link, which carries their ID and what they have, so it works at once; the page remembers it on that device.
  2. **Always up to date, and the optional Twitch login**: Leafs Live itself keeps a small `unlocks.json` in this repository, on a branch of its own (`data`) with one commit that is replaced each time, so there is no history and the page isn't deployed again. The page finds the viewer in it by the ID in their link, or by their Twitch login (no permissions asked, in the browser only). Only viewers who used `!hojita` are in it, with no names; it is public all the same, so they can ask to be taken out and the page says so.
  - Leafs Live always checks the code again: nothing the page, the link or the JSON says counts there.
  - Needs from the streamer, for step 2: a Twitch app with the page's address, and a GitHub token for this repository only, entered in Leafs Live.
- **C5 · Publish**: `.github/workflows/publish.yml` tests, builds and puts the page online on every push to `main`, at the address the kit says (`page` in `scripts/make-kit.ts`), which Leafs Live posts in chat. Left: the first push, when the streamer says so.
