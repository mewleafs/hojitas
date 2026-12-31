# Wallpapers

On a page of their own, `descargas.html`: with the viewer's own Hojita first, then the ready-made ones in groups. A gift for viewers: personal use, not for selling.

| | |
|---|---|
| `src/page/paint.ts` | What they are painted with: flat shapes like the page's hill, and Hojitas. The short side of a picture is always 1000, so a place fits every screen |
| `src/page/places.ts` | Six places for the viewer's own Hojita, with any pose |
| `src/page/sign.ts` | The streamer's channel, small, on every picture with a background; one without has none, for stickers and profiles |
| `src/page/wallpaper.ts` | Their size (that of the screen they are on, when it is the kind they asked for), loaded only when needed |
| `descargas.html`, `src/page/downloads.ts`, `wallpapers.json` | The page, and the ready-made ones on it, in groups. The first page's link brings their Hojita along (`#H…`), for browsers that remember nothing |
| `src/page/photo-box.ts` | The box to choose place and pose, there; on the first page the same box makes pictures only |
| `src/making/scenes.ts` | The ready-made ones: who stands where, and places only they have. Not part of the page |
| `public/fondos` | `<id>-movil.png` 1440 x 3120, `<id>-pc.png` 3840 x 2160, and in `vista` the small ones the page shows. A test checks that files and list agree |

```
pnpm wallpapers [name]...          paints them again, all or only those (needs Chrome or Edge, no window opens)
pnpm wallpapers:add <folder>       puts a set of finished pictures on the page, as a group of its own above the others
```

To look at one while changing it: `pnpm dev`, then `/wallpapers.html?kind=movil&name=bosque` (`kind=pc`; `own` for the six places).

**A set of finished pictures**: a folder with `movil/<id>.png`, `pc/<id>.png` (the sizes above) and `list.json`: `{ "name": "...", "items": [{ "id": "...", "name": "...", "about": "what is on it" }] }`. The same name again replaces the set. They are put there as they are, so sign them before. Everything in it is public with the next push.

## What makes a good one

- **Calm where things go over it**: the upper half on a phone (clock, icons), the left on a PC. The Hojita stands low in the middle, or right of the middle, above the taskbar.
- **Tried with many**: tall hats, wings, wide bodies, somebody who jumps. `light` lays the light of the place over a Hojita; too strong and pink turns grey.
- Nothing falls over a face: snow, petals and fireflies leave it out or are painted before.
- Large, the corners of the meshes show: a body of 700 to 750 at most.
- Flat colours keep a PNG at 200 to 600 KB, even in 4K. A gradient or a texture makes it many times that.

## Downloads

`download` works in browsers. Browsers inside apps may do nothing with it: so the picture itself is a plain link that opens it, to hold it down, and a line on phones says so. The viewer's own is a `blob:` address, which those browsers refuse more often; there it is the picture in the box that is held down, or "Compartir". Not tried in the Twitch app yet.

The first page loads none of this. On the downloads page the small pictures come when somebody scrolls near them.

**Another kind of thing** (a set of cursors for Windows is the next idea): a `section` of its own in `descargas.html`, beside the wallpapers, with an `h2`. Once there are two, links to them go under the title.
