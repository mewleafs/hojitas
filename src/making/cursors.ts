/** Shows a set of cursors (see cursors.html), and makes its zip for `pnpm cursors`. */
import { fit, readCode, readKit, Stage } from '../character/index.ts';
import { Drawn, SIDE } from '../cursors/cut.ts';
import { MOMENTS, MOVES, type Act, type Figure } from '../cursors/draw.ts';
import { ROLES } from '../cursors/files.ts';
import { HojitaFigure } from '../cursors/hojita.ts';
import { cursorSet, NAMES, pictures } from '../cursors/set.ts';

const q = new URLSearchParams(location.search);

/** How much it turns (degrees), is taller, and is over the ground (of its height), at a moment of each act. */
const wave = (u: number, n: number) => Math.sin(u * n * 2 * Math.PI);
const hop = (u: number, n: number) => Math.abs(Math.sin(u * n * Math.PI));
const MOTION: Record<Act, (u: number) => { turn?: number; tall?: number; up?: number }> = {
  rest: (u) => ({ turn: u < 0.6 ? -4 * Math.sin((u / 0.6) * 2 * Math.PI) : 0 }),
  wonder: (u) => ({ turn: 5 * wave(u, 1) }),
  sway: (u) => ({ turn: 9 * wave(u, 2), tall: 1 + 0.05 * hop(u, 4) }),
  turn: (u) => ({ up: u < 0.4 ? 0.14 * Math.sin((u / 0.4) * Math.PI) : 0, tall: u > 0.4 && u < 0.6 ? 1 - 0.08 * Math.sin((u - 0.4) * 5 * Math.PI) : 1 }),
  cheer: (u) => ({ up: 0.08 * hop(u, 4), tall: 0.96 + 0.06 * hop(u, 4) }),
  refuse: () => ({}),
  tall: (u) => ({ tall: 1.05 + 0.14 * hop(u, 2) }),
  flat: (u) => ({ tall: 0.95 - 0.14 * hop(u, 2) }),
  leanL: (u) => ({ turn: -12 - 9 * hop(u, 2) }),
  leanR: (u) => ({ turn: 12 + 9 * hop(u, 2) }),
  spread: (u) => ({ tall: 0.96 + 0.08 * hop(u, 2) }),
  greet: (u) => ({ turn: 4 * wave(u, 2) }),
};

/**
 * Somebody from finished pictures of their head and shoulders, all to one scale, handed over by
 * `scripts/make-cursors.ts`: `<act>.png`, or `<act> <number>.png` for its moments. `rest blink`: with
 * the eyes closed.
 */
class Pictures extends Drawn {
  readonly colors = { light: '#c6e377', dark: '#7fb04f' };
  private of: Map<string, HTMLCanvasElement[]>;
  constructor(of: Map<string, HTMLCanvasElement[]>) {
    super();
    this.of = of;
  }
  protected paint(c: CanvasRenderingContext2D, act: Act, u: number) {
    const list = this.of.get(act) ?? this.of.get('rest')!;
    // Once round quickly, then a while from the front.
    const way = act === 'turn' ? (u < 0.42 ? (1 - Math.cos((u / 0.42) * Math.PI)) / 2 : 0) : u;
    const from = act === 'rest' && u > 0.24 && u < 0.34 ? this.of.get('rest blink')![0] : list[Math.floor(way * list.length + 1e-6) % list.length];
    const { turn = 0, tall = 1, up = 0 } = MOTION[act](u);
    const h = 640;
    const w = (from.width / from.height) * h;
    const ground = SIDE * 0.85;
    c.save();
    // A little below the edge that cuts them, so that it stays straight.
    c.translate(SIDE / 2, ground + h * (0.07 - up));
    c.rotate((turn * Math.PI) / 180);
    c.scale(1 / Math.sqrt(tall), tall);
    c.imageSmoothingQuality = 'high';
    c.drawImage(from, -w / 2, -h, w, h);
    c.restore();
    c.clearRect(0, ground, SIDE, SIDE);
  }
}

async function hojita(code: string) {
  const kit = readKit(await (await fetch('/hojita.kit.json')).json())!;
  const read = readCode(code);
  return new HojitaFigure(new Stage(document.createElement('canvas'), kit), fit(kit, read.ok ? read.choice : []));
}

async function handed(files: Record<string, string>) {
  const of = new Map<string, HTMLCanvasElement[]>();
  for (const name of Object.keys(files).sort()) {
    const picture = new Image();
    picture.src = files[name];
    await picture.decode();
    const c = document.createElement('canvas');
    [c.width, c.height] = [picture.width, picture.height];
    c.getContext('2d')!.drawImage(picture, 0, 0);
    const act = name.replace(/ \d+$/, '');
    of.set(act, [...(of.get(act) ?? []), c]);
  }
  return new Pictures(of);
}

let figure: Figure;
const base64 = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return btoa(s);
};

function show() {
  document.querySelectorAll('section').forEach((s) => s.remove());
  const zoom = Number(q.get('zoom') ?? 1);
  const made = ROLES.map((role) => [role, (MOVES[role] ? q.has('moments') ? [0, 0.15, 0.25, 0.4, 0.7] : [0.25] : [0]).map((u) => pictures(figure, role, Math.round(u * MOMENTS) / MOMENTS))] as const);
  for (let dark = 0; dark < 2; dark++) {
    const section = document.createElement('section');
    for (const [role, moments] of made) {
      const f = document.createElement('figure');
      f.append(NAMES[role], document.createElement('br'));
      for (const sizes of moments)
        for (const { side, pixels } of sizes) {
          if (q.has('size') ? side !== Number(q.get('size')) : side > 64) continue;
          const c = document.createElement('canvas');
          c.width = c.height = side;
          c.style.width = `${side * zoom}px`;
          c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(pixels), side), 0, 0);
          f.append(c);
        }
      section.append(f);
    }
    document.body.append(section);
  }
}

Object.assign(window, {
  use: async (files: Record<string, string>) => ((figure = await handed(files)), show()),
  set: async (name: string, folder: string) => base64(await cursorSet(figure, name, folder)),
});
figure = await hojita(q.get('code') ?? '');
show();
document.body.dataset.done = '1';
