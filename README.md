# Hojitas

Viewers of [Mewleafs](https://www.twitch.tv/mewleafs) make a Hojita of their own here and see it live on stream.

This repository has the page, the renderer that draws a Hojita in a browser (also used by Leafs Live's overlay) and the shapes and colours of the parts. The page is static: no account, no server, nothing stored about anyone.

```
pnpm install
pnpm dev      # http://localhost:1440 is the page; /bench.html?n=10 shows ten at once
pnpm test
```

## Wallpapers

Under the page are wallpapers for phones and PCs, and the box with the picture of a viewer's own Hojita makes them of it too. `pnpm wallpapers` paints the ready-made ones again. How it works: [docs/wallpapers.md](docs/wallpapers.md).

They are a gift for personal use: share them, but don't sell them.

## The code

`!hojita HJRN` in chat is a whole Hojita: a version letter, one letter for each choice, and two that notice a typo. It has no letters that are easily confused. A kit only ever adds parts at the end of its lists, so old codes keep working. `!hojita` alone answers with a code that starts with `P`: what that viewer has won. The page reads it from its link (`?u=PCCF54`) or from the box, and shows which parts are open; it is only for show, Leafs Live checks each part again. `TODAS` opens everything on the page.

The format is in `src/character/code.ts`, with examples for any other reader in `tests/codes.json`.
