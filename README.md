# Hojitas

Viewers of [Mewleafs](https://www.twitch.tv/mewleafs) make a Hojita of their own here and see it live on stream.

This repository has the page, the renderer that draws a Hojita in a browser (also used by Leafs Live's overlay) and the shapes and colours of the parts. The page is static: no account, no server, nothing stored about anyone.

```
pnpm install
pnpm dev      # http://localhost:1440 is the page; /bench.html?n=10 shows ten at once
pnpm test
```

## Wallpapers

`descargas.html` has wallpapers for phones and PCs, ready-made and with a viewer's own Hojita. `pnpm wallpapers` paints the ready-made ones again. How it works: [docs/wallpapers.md](docs/wallpapers.md).

They are a gift for personal use: share them, but don't sell them.

## A game's parts

Parts won by watching a game being played: usually one for the first stream of it and a better one for the third, or more steps for a game played often (Guild Wars 2: 1, 3, 6, 10, 25, 50 and, for the joke, 67). A stream counts once the viewer was there half an hour while that game was on, just watching included; Leafs Live keeps that count, from the game's category on Twitch. Nothing is lost by missing a day: the parts are there every time the game is played again.

To add one, in `scripts/slots.ts`:

1. At the end of `TRACKS`: `game('minecraft', 'Minecraft', '27471')`, with the category's ID on Twitch, and its steps if they aren't 1 and 3. They are for good once the page is online.
2. Its parts at the end of their slots, with a `full` name when the short one says too little in chat (*De chumbo*: `full: 'Gorro de chumbo'`), with `needs: { track: 'minecraft', level: 1 }` and `level: 2`. Shapes inspired by the game, never its characters or its logo.
3. The same in `tests/codes.json` (`tracks`, `counts`, `games`, `options`), then `pnpm kit` and `pnpm test`.
4. The page goes online, and the new kit file goes in Leafs Live's Characters widget, both before that stream.

Nine achievements, the thirteen seasons and 28 games fit in one code; a test fails when it's full. A kit also holds at most 256 rows of colours (`readKit`): 148 with the seasonal ones and Guild Wars 2's, so a game's parts should reuse colours where they can.

**What a game's owner asks for** goes in the footer of both pages. Guild Wars 2: ArenaNet lets fans make things only if nobody pays for them, so its parts are never won with subs or bits, and wants its notice shown.

## A season's parts

Parts won by being in the stream between two days of the year, one of Leafs Live's seasonal achievements. They are in the kit all year, and on the page they are a surprise:

- Before the season's first day ever (`since`), nobody sees them, except who has them.
- From that day on everybody does, locked, with what to do for it and until when.
- After its last day they stay, locked, and say the month they come back. Who won them keeps them.

`season()` in `scripts/slots.ts` has each one: its key in Leafs Live, its name there, what to do, `since` and its days of every year. One without `since` waits for the streamer to say when it is: add both then, and `pnpm kit`. Days moved in Leafs Live aren't known here: its parts are still seen from `since` on. `?u=TODAS` shows them all, also the ones still to come: careful with it on stream. The kit is public, so the curious can find them in it.

## The code

`!hojita HJRN` in chat is a whole Hojita: a version letter, one letter for each choice, and two that notice a typo. It has no letters that are easily confused. A kit only ever adds parts at the end of its lists, so old codes keep working. `!hojita` alone answers with a code that starts with `P`: what that viewer has won. With `R` in place of `P` it's a kit with seasons or games, which pack every level in one number. The page reads it from its link (`?u=PCCF54`) or from the box, and shows which parts are open; it is only for show, Leafs Live checks each part again. `TODAS` opens everything on the page.

The format is in `src/character/code.ts`, with examples for any other reader in `tests/codes.json`.
