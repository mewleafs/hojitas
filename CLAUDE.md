# Hojitas

The page where viewers make their own Hojita (the little sprout that stands for Mewleafs' community), and the renderer that draws them. One character with parts to choose, not many characters.

**Status:** the renderer, the code format and the page with every part, online at `hojitas.mewleafs.com`. `bench.html` is the renderer's test page. What's next: [docs/BACKLOG.md](docs/BACKLOG.md).

## How it fits together

| Project | Its part |
|---|---|
| `../character-workshop` | Models the parts in Blender (`recipes/mewleafs/pets`, `docs/pets.md`) |
| this one | The kit file, the renderer, the page for viewers, the code they copy |
| `../leafs-live` | Reads the code in chat, keeps each viewer's choice, checks unlocks, draws them on stream |

- **No server and no sign-in.** The page makes a short code; the viewer pastes `!hojita <code>` in chat, which says who they are. Unlocks are counted and checked by Leafs Live, never by the page: a link may say what somebody has, but nobody gains anything by editing it.
- `src/character` is the renderer: plain WebGL 2, no dependency, one canvas. **Leafs Live has a copy** (`node scripts/sync_characters.mjs` there): change it here, run the tests, then copy. It must not import anything outside its folder.
- `public/hojita.kit.json` is made by `pnpm kit` from the workshop's export (`../character-workshop/output/other/mewleafs/pets/parts`, one file a part); never edit it by hand. The options, their names and their order are in `scripts/slots.ts`. Coordinates are Blender's.
- **Parts** are made once, on the body `sprout`; `src/character/mix.ts` moves them onto the other bodies. The workshop's `fit` in `fit_check.mjs` is the same sum: change both or neither. A part can have a `way` of its own (`sit`, for tall hats).
- **Outlines** are the far side of each mesh, moved a little to the front. A mesh thinner than that has to be in `THIN` (`scripts/make-kit.ts`), or its outline covers it, and only faces drawn counter-clockwise are seen: a new part can look right in Blender and wrong here, so look at it in the browser.
- The code (`src/character/code.ts`) is read by Leafs Live's Rust too, with the same examples (`tests/codes.json`, copied by the same script). **Only add options and slots at the end of a kit's lists**: a code stores positions, and a test freezes the order.
- **Links**: `?u=P…` opens what was won and `?h=H…` a Hojita to go on changing (the bot's link has both); `#H…` only shows somebody's, from the share button. `?u=TODAS` opens everything, on the page only.
- `public/card.png` is the picture of shared links, a screenshot of `card.html` (how is written in it): make it again when the first Hojita changes.
- **Poses** (`src/page/poses.ts`) are only for the picture people keep (`photo-box.ts`): they aren't in the code, so Leafs Live knows nothing of them. A pose moves the body, never the face: it has to look right with every face.
- **Two pages**: `index.html` makes the Hojita, `descargas.html` has all there is to download (their own Hojita as a wallpaper too). Whatever people take home goes there, each kind in a section.
- **Wallpapers**: [docs/wallpapers.md](docs/wallpapers.md) before changing one or adding a set. `src/page/places.ts` has the places for the viewer's own Hojita, `src/making/scenes.ts` the ready-made ones; `pnpm wallpapers` writes their files, never by hand.
- **Cursors for Windows**: [docs/cursors.md](docs/cursors.md). Made in the viewer's browser (`src/cursors`), so a new part is on them by itself.
- **Parts to win**: an option's `needs` in `scripts/slots.ts` is the only place that says it. **A new part that locks something**: add it there, `pnpm kit`, and tell the streamer to add the new kit file in Leafs Live's widget, or it is locked on the page and unknown on stream. Never lock what is already free (a test checks it).
- **A season's parts** (user, 2027-01-01): `season()` in `scripts/slots.ts`, how in README.md. Nobody sees one on the page before its first day (`src/page/seasons.ts`), and who won it keeps it for good.
- **A game's parts** (Recuerdos, user 2027-01-01): `game()` in `scripts/slots.ts`, how in README.md. Never "drops" on the page: that's Twitch's trademark, and it sounds like something inside the game.
- A kit is public: only shapes made by the workshop's recipes, nothing from bought assets.
- Leafs Live is for any streamer, so the format is called `character-kit` and nothing in it says Hojita.

## Rules

- Sub emotes and badges are what subscribers pay for: never as a free download.
- The page is in Spanish only (the streamer's content is).
- It must work on a phone: most viewers will open it from the Twitch app.
- **A push to `main` puts the page online** (`.github/workflows/publish.yml`): a request to publish the specified changes covers that deployment. Keep previews local otherwise.
- Checks: `pnpm typecheck`, `pnpm test`, and look at `bench.html`.
- `local/` is ignored by git: pictures and notes that aren't for the page. Nothing from it is copied elsewhere in here, and `git status` is read before every commit of pictures.
- This repository is public: no names, addresses or paths of the user, no Claude co-author.
