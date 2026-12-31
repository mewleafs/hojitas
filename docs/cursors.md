# Cursors for Windows

On the downloads page, under the wallpapers: a set with the viewer's own Hojita and one with the first one. Each is a zip of 17 pointers, most of them moving, with an `Instalar.inf`. It is made in the viewer's browser when they click, in about 7 seconds: nothing is stored here.

| | |
|---|---|
| `src/cursors/files.ts` | The files: `.cur`, `.ani`, the installer, the zip. Knows nothing of what is drawn |
| `src/cursors/draw.ts` | What is on each pointer, on a sheet of 32 × 32: the thing that points and a figure beside it. Where it points is in `SPOTS`, which ones move in `MOVES` |
| `src/cursors/cut.ts`, `hojita.ts` | The figure: how a Hojita of any choice stands and moves in each act |
| `src/cursors/set.ts` | A whole set: names of the files, the sizes, `LEEME.txt` |
| `src/page/cursors.ts` | The section on the page |

```
pnpm cursors <file.zip> "<name>" <folder in Windows> [H… code]    a set as a file
pnpm cursors <file.png> x x [H… code] --look                      a picture of all of them
```

To look at them while changing something: `pnpm dev`, then `/cursors.html?code=H…&size=32&zoom=3` (`moments` shows several of the moving ones).

## What makes a good one

- **What points comes first**: an arrow stays an arrow, always in the same place, and the figure never covers its tip.
- **32 pixels is what most people see.** There only a face close up is recognised, so beside an arrow only the upper part is shown, cut under the face wherever that is on the body. Lines are wider in the two small sizes.
- **It has to read on white and on black**: light shapes with a dark line.
- **The arrow rests** for four seconds between its moves, and what one aims or writes with doesn't move at all.
- The face is always the one they chose, as in every pose.
- Try it with a wide body, a tall hat and wings: `HHHHDDCDFHR`, `HDFCJMHCH2W`, `HGDCKTCCDG4`, `HJGNGHFHH6`.

## What Windows wants

- Several sizes in one file: it takes the one that fits the screen and the size chosen in the settings. Still ones have 32, 48, 64, 96 and 128 pixels.
- **Moving ones stop at 96**: with 128 as a fifth size Windows 11 refuses the whole file without saying why (`MOST` in `files.ts`).
- The installer copies to `C:\Windows\Cursors`, so it asks for permission. It adds the set to the list in the mouse settings and changes nothing until it is chosen there. Plain letters only.
- Tried on Windows 11: every file loads at every size. The whole installation too (2026-12-31): Install, the permission, the files in `C:\Windows\Cursors`, the scheme in the list and the mouse settings opened by themselves; with the scheme's paths set and the pointers reloaded, all 17 are in use. Choosing it by hand in that window was not tried, nor Windows 10.

On a phone there is nothing to install, so the section offers a link to send to one's PC, with their Hojita in it.
