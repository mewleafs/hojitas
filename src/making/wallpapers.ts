/** Paints the ready-made wallpapers: to look at one (see wallpapers.html), and for `pnpm wallpapers`. */
import { readKit, Stage } from '../character/index.ts';
import { Painter } from '../page/paint.ts';
import { PLACES } from '../page/places.ts';
import { scenes } from './scenes.ts';

const kit = readKit(await (await fetch('/hojita.kit.json')).json())!;
const stage = new Stage(document.createElement('canvas'), kit);
const SIZES = { movil: [1440, 3120], pc: [3840, 2160] } as const;
type Kind = keyof typeof SIZES;
const SCENES = scenes(kit);

function make(id: string, kind: Kind, own = false) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = SIZES[kind];
  const p = new Painter(canvas, stage, 4096);
  if (own) PLACES.find((o) => o.id === id)!.paint(p, (spot) => p.hojita({ choice: [] }, spot));
  else SCENES.find((o) => o.id === id)!.paint(p);
  return canvas;
}

Object.assign(window, {
  scenes: SCENES.map(({ id, name, about }) => ({ id, name, about })),
  wallpaper: (id: string, kind: Kind) => make(id, kind).toDataURL('image/png'),
});

const q = new URLSearchParams(location.search);
const own = q.has('own');
if (q.has('kind')) for (const id of q.get('name')?.split(',') ?? (own ? PLACES : SCENES).map((o) => o.id)) document.body.append(make(id, q.get('kind') as Kind, own));
document.body.dataset.done = '1';
