# Hojitas

The page where viewers make their own Hojita (the little sprout that stands for Mewleafs' community), and the renderer that draws them. One character with parts to choose, not many characters.

**Status:** the renderer, the default Hojita and a test page (`bench.html`). There is no editor yet: see [docs/BACKLOG.md](docs/BACKLOG.md).

## How it fits together

| Project | Its part |
|---|---|
| `../character-workshop` | Models the parts in Blender (`recipes/mewleafs/pets`, `docs/pets.md`) |
| this one | The kit file, the renderer, the page for viewers, the code they copy |
| `../leafs-live` | Reads the code in chat, keeps each viewer's choice, checks unlocks, draws them on stream |

- **No server and no sign-in.** The page makes a short code; the viewer pastes `!hojita <code>` in chat, which says who they are. Unlocks are counted and checked by Leafs Live, never by the page: a link may say what somebody has, but nobody gains anything by editing it.
- `src/character` is the renderer: plain WebGL 2, no dependency, one canvas. **Leafs Live has a copy** (`node scripts/sync_characters.mjs` there): change it here, run the tests, then copy. It must not import anything outside its folder.
- `public/hojita.kit.json` is made by `pnpm kit` from the workshop's export; never edit it by hand. Coordinates are Blender's.
- A kit is public: only shapes made by the workshop's recipes, nothing from bought assets.
- Leafs Live is for any streamer, so the format is called `character-kit` and nothing in it says Hojita.

## Rules

- The page is in Spanish first, with English.
- It must work on a phone: most viewers will open it from the Twitch app.
- Checks: `pnpm typecheck`, `pnpm test`, and look at `bench.html`.
- This repository is public: no names, addresses or paths of the user, no Claude co-author.
