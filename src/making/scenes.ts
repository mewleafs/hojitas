/** The ready-made wallpapers: the page's places with more Hojitas in them, and places only these have. */
import type { Kit } from '../character/index.ts';
import type { Figure, Painter, Where } from '../page/paint.ts';
import { PLACES } from '../page/places.ts';

export interface Scene {
  id: string;
  name: string;
  /** What is on it, for whoever can't see it. */
  about: string;
  paint(p: Painter): void;
}

/** As the page shows them. */
const ORDER = ['todas', 'barca', 'bajo-tierra', 'cucu', 'planeta', 'bosque', 'lluvia', 'primavera', 'verano', 'otono', 'nieve'];

type Parts = Record<string, string>;
const UP = { aL: 98, aR: 98 };
const DOWN = { aL: 12, aR: 12 };
/** Eyes closed, arms down, sunk a little into itself. */
const ASLEEP: Omit<Figure, 'choice'> = { face: 'blink', keys: { aL: -22, aR: -22, sq: 0.95 } };

/** Only what grows on its head: all that isn't the same without it. */
function plant(p: Painter, who: Figure, bare: Figure, size: number) {
  const c = p.alone(who, size);
  const { width, height } = c.canvas;
  const all = c.getImageData(0, 0, width, height);
  const without = p.alone(bare, size).getImageData(0, 0, width, height).data;
  for (let i = 0; i < without.length; i += 4) if (Math.abs(all.data[i] - without[i]) + Math.abs(all.data[i + 1] - without[i + 1]) + Math.abs(all.data[i + 2] - without[i + 2]) < 24 && without[i + 3]) all.data[i + 3] = 0;
  c.putImageData(all, 0, 0);
  return c;
}

export function scenes(kit: Kit): Scene[] {
  const as = (parts: Parts, more: Omit<Figure, 'choice'> = {}): Figure => ({
    choice: kit.slots.map((s) => {
      const n = parts[s.id] ? s.options.findIndex((o) => o.id === parts[s.id]) : 0;
      if (n < 0) throw new Error(`no ${s.id} ${parts[s.id]}`);
      return n;
    }),
    ...more,
  });
  const place = (id: string, about: string, them: (p: Painter, spot: Where) => void): Scene => {
    const one = PLACES.find((o) => o.id === id)!;
    return { id, name: one.name, about, paint: (p) => one.paint(p, (spot) => them(p, spot)) };
  };

  const all: Scene[] = [
    {
      id: 'cucu',
      name: 'Cucú',
      about: 'Dos Hojitas, una rosa y grande y otra azul y pequeña, se asoman por abajo.',
      paint(p) {
        const { w, h, tall } = p;
        const x = tall ? w * 0.44 : w * 0.7;
        p.all('#fbe3df');
        p.round('#f8d3d0', x, h + 40, tall ? 860 : 760);
        p.hojita(as({ color: 'blossom', face: 'lashes' }, { keys: { lean: -4, aL: 30, aR: 30 } }), { x, y: h + (tall ? 130 : 230), size: tall ? 730 : 740 });
        p.hojita(as({ color: 'dew', body: 'mochi', growth: 'clover' }, { keys: { lean: 5, ...UP } }), tall ? { x: 845, y: h + 20, size: 350 } : { x: x - 520, y: h + 50, size: 390 });
      },
    },
    {
      id: 'todas',
      name: 'Todas',
      about: 'Muchas Hojitas distintas, muy juntas, saludan desde abajo.',
      paint(p) {
        const { w, h, tall } = p;
        p.all('#f6eec2');
        const crowd: Figure[] = [
          as({ color: 'lilac', hat: 'crown', growth: 'bare', face: 'cheeky' }, { keys: DOWN }),
          as({ growth: 'sunflower' }, { keys: UP, face: 'happy' }),
          as({ color: 'maple', body: 'round', growth: 'maple', neck: 'scarf' }),
          as({ color: 'blossom', body: 'drop', growth: 'flower', face: 'shiny' }, { keys: { aR: 104, lean: -5 } }),
          as({ color: 'dew', body: 'mochi', growth: 'fern', face: 'grumpy' }, { keys: DOWN }),
          as({ color: 'sun', hat: 'acorn', growth: 'leaves', face: 'kitty' }, { keys: { aL: 104, lean: 5 } }),
          as({ body: 'bean', growth: 'clover', extra: 'glasses' }),
          as({ color: 'lilac', body: 'mochi', growth: 'bud', face: 'sleepy' }, { keys: DOWN }),
          as({ color: 'blossom', hat: 'mushroom', growth: 'bare', detail: 'freckles' }, { keys: UP, face: 'happy' }),
          as({ color: 'dew', body: 'drop', hat: 'beanie', growth: 'bare', neck: 'scarf' }, { keys: { aR: 104, lean: -5 } }),
          as({ color: 'sun', body: 'round', growth: 'leaves', face: 'duck' }, { keys: { aL: 40, aR: 40 } }),
          as({ color: 'maple', hat: 'ears', growth: 'leaves', face: 'cheerful', pattern: 'belly' }, { keys: UP }),
          as({ hat: 'flowers', growth: 'leaves', face: 'lashes', neck: 'collar' }, { keys: DOWN }),
          as({ color: 'lilac', body: 'drop', growth: 'leaves', extra: 'heartglasses' }, { keys: { aL: 104, lean: 6 } }),
          as({ color: 'sun', body: 'mochi', growth: 'sunflower', face: 'laugh' }, { keys: UP }),
          as({ color: 'blossom', body: 'bean', hat: 'nightcap', growth: 'bare', face: 'sleepy' }, { keys: DOWN }),
        ];
        const size = tall ? 270 : 235;
        const rows = tall ? 5 : 3;
        const step = size * 0.86;
        for (let r = 0; r < rows; r++) {
          const y = h - (rows - 1 - r) * size * 0.56 + size * 0.34;
          const far = rows - 1 - r;
          const many = Math.ceil(w / step) + 1;
          for (let i = 0; i < many; i++) {
            const x = (i - (r % 2 ? 0.5 : 0)) * step + (tall ? 70 : 30);
            p.hojita(crowd[(i + r * 7) % crowd.length], { x, y: y + ((i * 7 + r * 3) % 5) * 7, size: size * (1 - 0.012 * far) });
          }
        }
      },
    },
    place('bosque', 'Una Hojita con gorro de seta en el bosque, de noche, entre setas que brillan y luciérnagas.', (p, s) => {
      p.hojita(as({ color: 'blossom', hat: 'mushroom', growth: 'bare', face: 'shiny' }, { keys: { aL: 20, aR: 20, lean: -3 } }), s);
    }),
    {
      id: 'barca',
      name: 'Siesta en la barca',
      about: 'Una Hojita duerme en media nuez que flota en un lago, de noche, con la luna reflejada.',
      paint(p) {
        const { w, h, tall } = p;
        const x = tall ? w * 0.5 : w * 0.68;
        const shore = tall ? h * 0.6 : h * 0.52;
        const y = tall ? h * 0.8 : h * 0.79;
        p.all('#2d4468');
        const [mx, mr] = tall ? [690, 120] : [w * 0.36, 100];
        const my = shore - (tall ? 520 : 290);
        p.round('#385279', mx, my, mr * 1.75);
        p.round('#f7efd0', mx, my, mr);
        p.round('#e9dfb8', mx - mr * 0.3, my + mr * 0.2, mr * 0.2);
        p.round('#e9dfb8', mx + mr * 0.34, my - mr * 0.26, mr * 0.13);
        p.round('#e9dfb8', mx + mr * 0.26, my + mr * 0.44, mr * 0.1);
        for (let i = 0; i < 34; i++) {
          const [sx, sy] = [p.chance(0, w), p.chance(0, shore - 220)];
          if (Math.hypot(sx - mx, sy - my) > mr * 2) p.round('#c9d3e2', sx, sy, p.chance(1.8, 4.2));
        }
        p.land('#25395a', [[-60, shore - 90], [w * 0.2, shore - 150], [w * 0.45, shore - 70], [w * 0.8, shore - 170], [w + 60, shore - 110]]);
        for (let px = 10; px < w; px += p.chance(46, 84)) p.pine('#1d2e4a', px, shore + 10, p.chance(90, 190));
        p.fill('#1d2e4a', (c) => c.rect(0, shore - 8, w, 40));
        // The lake, and the moon in it.
        p.fill('#35517a', (c) => c.rect(0, shore + 6, w, h));
        p.fill('#2f4a72', (c) => c.rect(0, shore + (h - shore) * 0.45, w, h));
        const band = (color: string, bx: number, by: number, half: number, thick: number) => p.fill(color, (c) => c.roundRect(bx - half, by - thick / 2, half * 2, thick, thick / 2));
        for (const [dy, half, off] of [[50, 100, 0], [84, 74, 18], [118, 86, -14], [156, 50, 10], [194, 62, -4], [238, 34, 12], [286, 40, -8]]) if (shore + dy < h - 40) band('#dcd9c4', mx + off, shore + dy, half, 13);
        for (let i = 0; i < 20; i++) band('#4a6891', p.chance(0, w), p.chance(shore + 40, h - 30), p.chance(20, 70), 6);
        const s = tall ? 400 : 330;
        // Its own light on the water, and the boat.
        p.round('#253c60', x, y + s * 0.1, s * 1.06, s * 0.15);
        const inner = (c: CanvasRenderingContext2D) => c.ellipse(x, y - s * 0.2, s * 0.86, s * 0.15, 0, 0, 7);
        p.fill('#5e3b2a', inner);
        p.hojita(as({ color: 'sprout', body: 'round', hat: 'nightcap', growth: 'bare', face: 'classic' }, { face: 'blink', keys: { aL: 25, aR: 25, lean: 9 } }), { x: x - s * 0.06, y: y - s * 0.06, size: s * 0.9, turn: 3, light: '#d5dcf0' });
        const hull = (c: CanvasRenderingContext2D) => {
          c.moveTo(x - s * 0.88, y - s * 0.21);
          c.quadraticCurveTo(x, y - s * 0.0, x + s * 0.88, y - s * 0.21);
          // Only as far down as the water comes.
          c.bezierCurveTo(x + s * 0.83, y - s * 0.04, x + s * 0.71, y + s * 0.07, x + s * 0.54, y + s * 0.145);
          c.quadraticCurveTo(x, y + s * 0.185, x - s * 0.54, y + s * 0.145);
          c.bezierCurveTo(x - s * 0.71, y + s * 0.07, x - s * 0.83, y - s * 0.04, x - s * 0.88, y - s * 0.21);
        };
        p.fill('#a9713f', hull);
        p.inside(hull, () => {
          p.round('#8c5a33', x + s * 0.2, y + s * 0.3, s * 1.0, s * 0.27);
          for (const k of [-0.55, -0.22, 0.12, 0.46]) p.line('#7a4c2b', s * 0.014, (c) => (c.moveTo(x + k * s, y - s * 0.12), c.quadraticCurveTo(x + k * s * 1.02 + 6, y + s * 0.02, x + k * s * 0.62, y + s * 0.2)));
        });
        p.line('#c98d55', s * 0.035, (c) => (c.moveTo(x - s * 0.88, y - s * 0.21), c.quadraticCurveTo(x, y - s * 0.0, x + s * 0.88, y - s * 0.21)));
        for (const [dx, dy, half] of [[-0.4, 0.2, 0.3], [0.45, 0.22, 0.26], [0, 0.29, 0.44], [-0.75, 0.3, 0.12], [0.78, 0.33, 0.14]]) band('#5f7da6', x + dx * s, y + dy * s, half * s, 7);
        // Water lilies.
        for (const [lx, ly, r, f] of tall ? [[150, y + 190, 88, 1], [300, y + 262, 58, 0], [868, y + 232, 80, 1]] : [[x - 640, y + 70, 84, 1], [x - 520, y + 130, 56, 0], [x + 440, y + 120, 76, 1], [180, y - 60, 60, 0]]) {
          p.round('#253c60', lx, ly + 9, r * 1.04, r * 0.3);
          p.fill('#5d9a78', (c) => (c.moveTo(lx, ly), c.ellipse(lx, ly, r, r * 0.29, 0, -0.5, Math.PI * 2 - 0.95), c.closePath()));
          if (f) {
            for (const a of [-62, -30, 30, 62, 0]) p.leaf(a ? '#f3c3d2' : '#fbdfe7', a ? '#e2a5b9' : '#f3c3d2', lx - r * 0.2, ly - 2, r * (a ? 0.52 : 0.6), a - 90, 0.3);
          }
        }
        const zs = tall ? [[0.52, -1.32, 40], [0.68, -1.54, 54], [0.88, -1.82, 70]] : [[0.56, -1.2, 34], [0.74, -1.42, 46], [0.96, -1.68, 60]];
        for (const [dx, dy, z] of zs)
          p.at(x + dx * s, y + dy * s, 8, z, () => p.line('#f7efd0', 0.17, (c) => (c.moveTo(-0.32, -0.4), c.lineTo(0.32, -0.4), c.lineTo(-0.32, 0.4), c.lineTo(0.32, 0.4))));
      },
    },
    {
      id: 'bajo-tierra',
      name: 'Bajo tierra',
      about: 'Desde arriba parecen plantas, pero debajo de la tierra duermen tres Hojitas.',
      paint(p) {
        const { w, h, tall } = p;
        const top = tall ? h * 0.6 : h * 0.44;
        p.all('#fdf0d5');
        p.round('#fbe2b4', tall ? 250 : w * 0.24, top - 40, tall ? 230 : 200);
        p.round('#f9d28f', tall ? 250 : w * 0.24, top - 40, tall ? 160 : 140);
        p.land('#cfdca4', [[-60, top - 60], [w * 0.3, top - 90], [w * 0.7, top - 40], [w + 60, top - 100]]);
        const edge: [number, number][] = [[-60, top + 6], [w * 0.25, top - 6], [w * 0.55, top + 8], [w * 0.8, top - 4], [w + 60, top + 6]];
        p.land('#7da35a', edge);
        p.land('#7a4a33', edge.map(([a, b], i) => [a, b + 34 + (i % 2) * 12]));
        p.land('#69402d', [[-60, top + 230], [w * 0.3, top + 200], [w * 0.7, top + 240], [w + 60, top + 205]]);
        p.land('#573425', [[-60, h - 190], [w * 0.35, h - 150], [w * 0.7, h - 200], [w + 60, h - 140]]);
        for (let i = 0; i < (tall ? 26 : 40); i++) {
          const [sx, sy, r] = [p.chance(0, w), p.chance(top + 100, h - 20), p.chance(7, 20)];
          p.round(i % 3 ? '#8d5a40' : '#a87657', sx, sy, r * 1.3, r, p.chance(0, 3));
        }
        const size = tall ? 250 : 225;
        const them: [Parts, string, number, number][] = [
          [{ color: 'maple', body: 'round', growth: 'clover' }, '#c9743a', tall ? 185 : w * 0.5, 0.8],
          [{ color: 'lilac', growth: 'leaves' }, '#9f8bcb', tall ? 505 : w * 0.67, 1.35],
          [{ color: 'blossom', body: 'drop', growth: 'bud' }, '#d995a5', tall ? 822 : w * 0.84, 0.7],
        ];
        for (const [parts, stem, x, deep] of them) {
          const y = top + size * (1.2 + deep * 0.6);
          const up = top - size * 0.2;
          // Where the plant begins.
          const tip = x + size * (parts.growth === 'clover' ? 0 : 0.022);
          // A round room each.
          p.round('#4a2b1f', x, y - size * 0.44, size * 0.64, size * 0.68);
          p.round('#3f2419', x, y + size * 0.05, size * 0.42, size * 0.1);
          // Its stem is as long as it takes to come out above, where only the plant is seen.
          const way = (c: CanvasRenderingContext2D) => (c.moveTo(x, y - size * 0.6), c.bezierCurveTo(x, y - size * 1.25, tip, up + size * 0.4, tip, up));
          p.line('#4d4035', size * 0.092, way);
          p.line(stem, size * 0.06, way);
          p.hojita(as({ ...parts, growth: 'bare' }, ASLEEP), { x, y, size, light: '#f6e3d3' });
          p.put(plant(p, as({ ...parts, body: 'sprout' }), as({ ...parts, body: 'sprout', growth: 'bare' }), size), { x, y: up + size * 0.97, size });
        }
        for (const [dx, s] of tall ? [[60, 44], [330, 36], [380, 52], [660, 40], [940, 50]] : [[80, 40], [230, 52], [520, 38], [760, 46], [1040, 40], [1340, 44], [1700, 50]]) p.grass('#5f8545', dx, top + 14, s);
      },
    },
    place('lluvia', 'Dos Hojitas se resguardan de la lluvia debajo de una hoja enorme.', (p, s) => {
      p.hojita(as({ color: 'dew', body: 'drop', growth: 'leaves' }, { face: 'happy', keys: { yaw: 18, lean: 7, aL: 82, aR: -12 } }), { ...s, x: s.x - s.size * 0.4, size: s.size * 0.94 });
      p.hojita(as({ color: 'sun', body: 'bean', growth: 'bud' }, { face: 'happy', keys: { yaw: -18, lean: -7, aL: -12, aR: 82 } }), { ...s, x: s.x + s.size * 0.36, size: s.size * 0.94 });
    }),
    place('planeta', 'Una Hojita saluda desde su planeta, muy pequeño, entre estrellas.', (p, s) => {
      p.hojita(as({ color: 'sun', growth: 'leaves', neck: 'scarf' }, { keys: { aR: 102, lean: -7 }, face: 'content' }), s);
    }),
    {
      id: 'primavera',
      name: 'Primavera',
      about: 'Tres Hojitas en la rama de un cerezo en flor.',
      paint(p) {
        const { w, h, tall } = p;
        p.all('#dff0ee');
        p.cloud('#edf7f5', tall ? 760 : w * 0.24, tall ? h * 0.36 : h * 0.3, tall ? 210 : 190);
        p.cloud('#edf7f5', tall ? 170 : w * 0.5, tall ? h * 0.5 : h * 0.17, tall ? 170 : 130);
        const y = tall ? h * 0.79 : h * 0.77;
        const from = tall ? w + 60 : w + 60;
        const bark = '#7a5548';
        const branch: [number, number][] = tall
          ? [[from, y + 130], [820, y + 62], [560, y + 20], [300, y + 6], [90, y - 40], [-40, y - 110]]
          : [[from, y + 150], [w * 0.86, y + 60], [w * 0.7, y + 18], [w * 0.55, y + 4], [w * 0.42, y - 34], [w * 0.33, y - 100]];
        const thick = [96, 74, 54, 38, 24, 9];
        for (let i = 0; i < branch.length - 1; i++)
          for (let k = 0; k <= 24; k++) {
            const u = k / 24;
            const [a, b, d, e] = [branch[i - 1] ?? branch[i], branch[i], branch[i + 1], branch[i + 2] ?? branch[i + 1]];
            const at = (j: 0 | 1) => 0.5 * (2 * b[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * u ** 3);
            p.round(bark, at(0), at(1) + 12, (thick[i] + (thick[i + 1] - thick[i]) * u) / 2);
          }
        const twigs: [number, number, number, number][] = tall ? [[700, y + 60, 640, y + 250], [180, y - 10, 90, y + 130], [900, y + 100, 985, y - 90]] : [[w * 0.8, y + 60, w * 0.75, y + 190], [w * 0.48, y, w * 0.44, y + 110], [w * 0.93, y + 90, w * 0.975, y - 90]];
        for (const [a, b, c, d] of twigs) p.line(bark, 20, (q) => (q.moveTo(a, b), q.quadraticCurveTo(a, (b + d) / 2, c, d)));
        const bloom = (x0: number, y0: number, spread: number, n: number) => {
          for (let i = 0; i < n; i++) {
            const [a, r] = [p.chance(0, 6.28), Math.sqrt(p.chance()) * spread];
            const pale = p.chance() < 0.5;
            p.flower(pale ? '#fbdbe2' : '#f5bccb', pale ? '#e58ba3' : '#fbeef0', x0 + Math.cos(a) * r, y0 + Math.sin(a) * r * 0.72, p.chance(22, 36));
          }
        };
        for (const [, , c, d] of twigs) bloom(c, d, 78, 15);
        const [tx, ty] = branch.at(-1)!;
        bloom(tx + 40, ty + 10, 92, 18);
        // Behind them, so that none lands on a face.
        for (let i = 0; i < (tall ? 26 : 30); i++) p.leaf('#f5bccb', '#efa9bc', p.chance(0, w), p.chance(tall ? h * 0.3 : 60, h), p.chance(18, 30), p.chance(0, 360), 0.5);
        const s = tall ? 270 : 265;
        const spots: [Figure, number, number][] = tall
          ? [
              [as({ color: 'blossom', body: 'mochi', growth: 'flower', face: 'shiny' }, { keys: { aL: -8, aR: -8 } }), 225, y + 8],
              [as({ color: 'sprout', hat: 'flowers' }, { keys: { aL: 98, aR: 98, z: 0.16 }, face: 'happy' }), 505, y + 10],
              [as({ color: 'lilac', body: 'drop', growth: 'bud', face: 'cheerful' }, { keys: { aL: 20, aR: 20, lean: -5 } }), 772, y + 42],
            ]
          : [
              [as({ color: 'blossom', body: 'mochi', growth: 'flower', face: 'shiny' }, { keys: DOWN }), w * 0.55, y],
              [as({ color: 'sprout', hat: 'flowers' }, { keys: { aL: 98, aR: 98, z: 0.16 }, face: 'happy' }), w * 0.69, y + 8],
              [as({ color: 'lilac', body: 'drop', growth: 'bud', face: 'cheerful' }, { keys: { aL: 20, aR: 20, lean: -5 } }), w * 0.83, y + 40],
            ];
        for (const [who, x, foot] of spots) p.hojita(who, { x, y: foot, size: s });
        bloom(tall ? 980 : w - 20, y + 120, 110, 22);
        bloom(tall ? 385 : w * 0.62, y + 42, 34, 5);
      },
    },
    {
      id: 'verano',
      name: 'Verano',
      about: 'Una Hojita con gafas de sol navega sobre una hoja, delante de un sol enorme que se pone en el mar.',
      paint(p) {
        const { w, h, tall } = p;
        const x = tall ? w * 0.5 : w * 0.68;
        const sea = tall ? h * 0.64 : h * 0.58;
        const r = tall ? 370 : 340;
        p.all('#ffcf9f');
        p.fill('#ffbe8c', (c) => c.rect(0, sea - (tall ? 620 : 330), w, h));
        p.fill('#ffab7e', (c) => c.rect(0, sea - (tall ? 270 : 150), w, h));
        p.inside((c) => c.rect(0, 0, w, sea), () => (p.round('#ffe0a6', x, sea - 40, r * 1.2), p.round('#fff0c0', x, sea - 40, r)));
        for (const [cx, cy, s] of tall ? [[120, sea - 300, 150], [900, sea - 520, 130]] : [[w * 0.12, sea - 90, 150], [w * 0.38, sea - 210, 120], [w * 0.96, sea - 240, 120]]) p.cloud('#ffd9b8', cx, cy, s);
        p.fill('#3f8f97', (c) => c.rect(0, sea, w, h));
        const wave = (color: string, y: number, high: number, long: number, off: number) =>
          p.fill(color, (c) => {
            // Hollows that meet in soft crests.
            c.moveTo(off - long, h + 20);
            c.lineTo(off - long, y);
            for (let k = off - long; k < w + long; k += long) c.bezierCurveTo(k + long * 0.22, y + high, k + long * 0.78, y + high, k + long, y);
            c.lineTo(w + long * 2, h + 20);
          });
        const band = (color: string, bx: number, by: number, half: number, thick: number) => p.fill(color, (c) => c.roundRect(bx - half, by - thick / 2, half * 2, thick, thick / 2));
        for (const [dy, half, off] of [[16, 330, 0], [44, 270, 22], [74, 300, -30], [106, 200, 12], [140, 226, -14]]) band('#ffdca3', x + off, sea + dy, half, 12);
        wave('#358089', sea + (tall ? 190 : 130), 22, 210, 40);
        const y = sea + (tall ? 330 : 235);
        const s = tall ? 380 : 320;
        // A leaf as a board.
        p.leaf('#8fc06a', '#6fa556', x + s * 1.02, y + s * 0.06, s * 2.05, 178, 0.075);
        p.line('#6fa556', s * 0.05, (c) => (c.moveTo(x + s * 1.0, y + s * 0.06), c.quadraticCurveTo(x + s * 1.2, y + s * 0.02, x + s * 1.28, y - s * 0.12)));
        p.hojita(as({ color: 'maple', body: 'round', growth: 'fern', extra: 'shades' }, { keys: { aL: 70, aR: 96, lean: -6 } }), { x: x - s * 0.02, y: y + s * 0.06, size: s, light: '#fff0e0', shadow: '#5b9149' });
        wave('#2b6d78', y + s * 0.13, 34, 250, x % 250);
        for (const [dx, dy, half] of [[-0.9, 0.36, 0.2], [0.5, 0.42, 0.28], [-0.2, 0.56, 0.16], [1.2, 0.36, 0.12]]) band('#4f9aa1', x + dx * s, y + dy * s, half * s, 8);
        wave('#225a66', y + s * 0.78, 40, 300, 80);
      },
    },
    place('otono', 'Tres Hojitas juegan en un montón de hojas secas.', (p, s) => {
      p.hojita(as({ color: 'sun', body: 'drop', growth: 'maple' }, { keys: UP, face: 'happy' }), { ...s, x: s.x - s.size * 0.72, y: s.y + s.size * 0.04, size: s.size * 0.6 });
      p.hojita(as({ color: 'maple', hat: 'acorn', growth: 'leaves', neck: 'scarf' }, { keys: { aL: 98, aR: 98, z: 0.36, lean: 8 }, face: 'happy' }), { ...s, y: s.y - s.size * 0.08, size: s.size * 0.82 });
      p.hojita(as({ color: 'sprout', growth: 'fern', face: 'amazed' }, { keys: { aL: 98, aR: 20, lean: -5 } }), { ...s, x: s.x + s.size * 0.76, y: s.y + s.size * 0.05, size: s.size * 0.62 });
    }),
    place('nieve', 'Dos Hojitas muy abrigadas pasean por la nieve con luna llena.', (p, s) => {
      p.hojita(as({ color: 'dew', hat: 'beanie', growth: 'leaves', neck: 'scarf', face: 'cheerful' }, { keys: { aL: 104, aR: 24, lean: 6 } }), { ...s, x: s.x - s.size * 0.18 });
      p.hojita(as({ color: 'blossom', body: 'mochi', growth: 'holly', neck: 'scarf' }, { keys: DOWN }), { ...s, x: s.x + s.size * 0.6, y: s.y + 26, size: s.size * 0.52 });
    }),
  ];
  return ORDER.map((id) => all.find((s) => s.id === id)!);
}
