/**
 * The places a Hojita can stand in on a wallpaper. Each keeps its upper half calm, where a phone has
 * its clock and a desk its icons, and on a wide screen the left side too. `who` puts the Hojita there:
 * a place calls it when all behind it is painted, and then paints what is in front.
 */
import type { Painter, Where } from './paint.ts';

export interface Place {
  id: string;
  name: string;
  paint(p: Painter, who: (spot: Where) => void): void;
}

const hill: Place = {
  id: 'colina',
  name: 'Colina',
  paint(p, who) {
    const { w, h, tall } = p;
    const x = tall ? w * 0.5 : w * 0.7;
    const y = tall ? h * 0.815 : h * 0.83;
    p.all('#eaf2da');
    p.round('#f4f7e4', x + (tall ? 170 : 210), y - (tall ? 760 : 520), tall ? 210 : 165);
    p.cloud('#f8faec', tall ? 190 : w * 0.3, y - (tall ? 560 : 330), tall ? 200 : 190);
    p.cloud('#f8faec', tall ? w - 60 : w * 0.93, y - (tall ? 420 : 300), tall ? 150 : 150);
    p.land('#dbe8c1', [[-60, y - 250], [w * 0.2, y - 330], [w * 0.5, y - 235], [w * 0.8, y - 310], [w + 60, y - 260]]);
    p.land('#c3d99c', [[-60, y - 130], [w * 0.22, y - 165], [w * 0.55, y - 120], [w * 0.85, y - 215], [w + 60, y - 200]]);
    for (const [dx, dy, r] of [[0.8, -205, 40], [0.88, -222, 58], [0.95, -212, 36], [0.12, -152, 34], [0.18, -160, 48]]) {
      const [tx, ty] = [w * dx, y + dy];
      p.line('#7f9c5e', r * 0.17, (c) => (c.moveTo(tx, ty + 8), c.lineTo(tx, ty - r)));
      p.round('#a4c179', tx, ty - r * 1.5, r * 0.8, r);
      p.round('#b5cf89', tx - r * 0.16, ty - r * 1.66, r * 0.54, r * 0.7);
    }
    p.land('#24483c', [[-60, y + 95], [x - 560, y + 48], [x - 190, y - 12], [x + 190, y - 12], [x + 560, y + 48], [w + 60, y + 100]]);
    p.land('#1b382e', [[-60, h - 40], [w * 0.3, h - 105], [w * 0.7, h - 70], [w + 60, h - 120]]);
    who({ x, y: y + 12, size: tall ? 440 : 400, shadow: '#1b382e' });
    for (const [dx, dy, s] of [[-400, 60, 46], [-300, 34, 32], [330, 44, 50], [430, 78, 34], [-90, 100, 30], [180, 120, 38]]) p.grass('#3b6b57', x + dx, y + dy, s);
    for (const [dx, dy, s] of [[-345, 66, 17], [-240, 88, 13], [265, 76, 15], [395, 46, 18], [60, 132, 14], [-440, 116, 13]]) {
      p.line('#3b6b57', 5, (c) => (c.moveTo(x + dx, y + dy + 34), c.lineTo(x + dx, y + dy)));
      p.flower('#fffdf0', '#f3c95c', x + dx, y + dy, s);
    }
    if (!tall) for (const [dx, dy, s] of [[-760, 118, 40], [-900, 142, 30], [-1010, 128, 44]]) p.grass('#3b6b57', x + dx, y + dy, s);
  },
};

/** Trunks that go up out of the picture, one behind another the darker the nearer. */
function trunks(p: Painter, color: string, foot: number, list: [number, number][]) {
  for (const [x, wide] of list)
    p.fill(color, (c) => {
      c.moveTo(x - wide * 0.95, foot + 30);
      c.quadraticCurveTo(x - wide * 0.5, foot - 40, x - wide * 0.46, foot - 260);
      c.lineTo(x - wide * 0.4, -20);
      c.lineTo(x + wide * 0.4, -20);
      c.lineTo(x + wide * 0.46, foot - 260);
      c.quadraticCurveTo(x + wide * 0.5, foot - 40, x + wide, foot + 30);
    });
}

const night: Place = {
  id: 'bosque',
  name: 'Bosque de noche',
  paint(p, who) {
    const { w, h, tall } = p;
    const x = tall ? w * 0.5 : w * 0.68;
    const y = tall ? h * 0.81 : h * 0.82;
    p.all('#143029');
    const r = tall ? 560 : 520;
    p.round('#1a3b32', x, y - 260, r * 1.35);
    p.round('#21493d', x, y - 240, r);
    p.round('#2b5a49', x, y - 220, r * 0.66);
    trunks(p, '#1b3d33', y - 60, tall ? [[150, 60], [330, 42], [700, 50], [880, 66]] : [[90, 60], [330, 44], [520, 64], [760, 46], [980, 56], [1440, 54], [1620, 70]]);
    p.land('#1b3d33', [[-60, y - 90], [w * 0.3, y - 70], [w * 0.65, y - 85], [w + 60, y - 100]]);
    trunks(p, '#112a24', y, tall ? [[40, 120], [965, 130]] : [[200, 130], [640, 96], [1735, 150]]);
    p.land('#112a24', [[-60, y - 20], [w * 0.25, y + 6], [w * 0.6, y - 14], [w + 60, y - 30]]);
    // What glows lights the ground round it.
    const lamps: [number, number, number, number][] = tall ? [[190, 30, 150, -8], [300, 62, 92, 6], [812, 44, 118, 7]] : [[x - 390, 34, 140, -8], [x - 275, 66, 88, 6], [x + 330, 48, 120, 7]];
    for (const [mx, my, s] of lamps) p.round('#1f4a3d', mx, y + my, s * 1.5, s * 0.34);
    who({ x, y: y + 34, size: tall ? 430 : 385, light: '#e0ebdf', shadow: '#0a1c18' });
    for (const [mx, my, s, turn] of lamps) {
      p.c.globalAlpha = 0.16;
      p.round('#dcf0a0', mx, y + my - s * 0.75, s * 1.05);
      p.c.globalAlpha = 1;
      p.mushroom('#dcf0a0', '#fffdf0', '#f1f3cf', mx, y + my, s, turn);
    }
    for (const [dx, dy, s] of [[-300, 110, 50], [-60, 130, 38], [240, 118, 56], [420, 90, 40], [-430, 78, 40]]) p.grass('#0a1c18', x + dx, y + dy + 20, s);
    p.land('#0a1c18', [[-60, y + 150], [w * 0.3, y + 130], [w * 0.7, y + 146], [w + 60, y + 120]]);
    for (let i = 0; i < (tall ? 17 : 24); i++) {
      const [fx, fy, s] = [p.chance(40, w - 40), y - p.chance(120, tall ? 1150 : 620), p.chance(4, 8)];
      // None in its face.
      if (Math.abs(fx - x) < 330 && fy > y - 760) continue;
      p.c.globalAlpha = 0.18;
      p.round('#dcf0a0', fx, fy, s * 3.2);
      p.c.globalAlpha = 1;
      p.round('#eaf7b8', fx, fy, s);
    }
  },
};

const planet: Place = {
  id: 'planeta',
  name: 'Tu planeta',
  paint(p, who) {
    const { w, h, tall } = p;
    const x = tall ? w * 0.5 : w * 0.68;
    const y = tall ? h * 0.72 : h * 0.66;
    const r = tall ? 560 : 520;
    p.all('#262b52');
    for (let i = 0; i < (tall ? 80 : 75); i++) p.round(i % 4 ? '#6d74a8' : '#f4f1da', p.chance(0, w), p.chance(0, h), p.chance(1.6, i % 4 ? 3.4 : 4.4));
    for (const [sx, sy, s] of tall ? [[180, 0.33, 19], [830, 0.2, 24], [905, 0.5, 15], [90, 0.56, 17]] : [[260, 0.26, 20], [700, 0.16, 15], [940, 0.7, 18], [1690, 0.42, 16], [120, 0.62, 14]]) p.star('#fbf3c0', sx, h * sy, s);
    // Another one, far away, with a ring that goes round it.
    const [fx, fy, f] = tall ? [790, y - 640, 74] : [x + 400, y - 470, 66];
    const ring = (half: number) =>
      p.at(fx, fy, -18, f, () => p.line('#e9c6d2', 0.13, (c) => c.ellipse(0, 0, 1.75, 0.42, 0, half, half + Math.PI)));
    ring(Math.PI);
    p.inside(
      (c) => c.arc(fx, fy, f, 0, 7),
      () => (p.round('#e79fae', fx, fy, f), p.round('#c9808f', fx + f * 0.55, fy + f * 0.5, f * 1.05, f * 1.02), p.round('#f0b4bf', fx - f * 0.14, fy - f * 0.2, f * 0.84)),
    );
    ring(0);
    const cy = y + r;
    p.round('#2f3666', x, cy, r + 120);
    p.round('#394178', x, cy, r + 58);
    /** On the edge of the planet, so many degrees from its top. */
    const edge = (a: number, draw: (c: CanvasRenderingContext2D) => void) => p.at(x + Math.sin((a * Math.PI) / 180) * r, cy - Math.cos((a * Math.PI) / 180) * r, a, 1, draw);
    for (const [a, s] of [[-35, 150], [-43, 105], [47, 130]]) edge(a, () => p.pine('#5f8f62', 0, 12, s));
    edge(33, () => p.mushroom('#e79fae', '#fbe6e6', '#fbf3dc', 0, 8, 80, 5));
    p.inside(
      (c) => c.arc(x, cy, r, 0, 7),
      () => {
        p.round('#8fbf73', x, cy, r + 5);
        p.round('#a9d486', x - 70, cy - 60, r * 0.98);
        for (const [a, down, s] of [[-24, 150, 62], [18, 210, 84], [44, 120, 46], [-52, 130, 50], [-6, 330, 60], [-62, 330, 80]]) {
          const [kx, ky] = [x + Math.sin((a * Math.PI) / 180) * (r - down), cy - Math.cos((a * Math.PI) / 180) * (r - down)];
          p.round('#7fb067', kx, ky, s, s * 0.62, (a * Math.PI) / 180);
          p.round('#92c477', kx + s * 0.06, ky + s * 0.1, s * 0.84, s * 0.46, (a * Math.PI) / 180);
        }
      },
    );
    for (const a of [-27, -20, 22, 39, 56, -55]) edge(a, () => p.grass('#8fbf73', 0, 8, 36));
    who({ x, y: y + 16, size: tall ? 370 : 330, light: '#f2efff', shadow: '#7fb067' });
    for (const [a, s] of [[-15, 15], [15.5, 13], [-31, 12]]) edge(a, () => (p.line('#7fb067', 5, (c) => (c.moveTo(0, 6), c.lineTo(0, -26))), p.flower('#fffdf0', '#f3c95c', 0, -28, s)));
  },
};

const rain: Place = {
  id: 'lluvia',
  name: 'Bajo la lluvia',
  paint(p, who) {
    const { w, h, tall } = p;
    const x = tall ? w * 0.52 : w * 0.7;
    const y = tall ? h * 0.83 : h * 0.85;
    const size = tall ? 370 : 310;
    /** Where the great leaf is, over the tallest hat. */
    const top = y - size * 1.98;
    p.all('#a9c5c4');
    p.land('#9ab9b8', [[-60, y - 330], [w * 0.25, y - 380], [w * 0.6, y - 300], [w + 60, y - 390]]);
    p.land('#86a9a7', [[-60, y - 150], [w * 0.3, y - 190], [w * 0.7, y - 140], [w + 60, y - 200]]);
    p.land('#4d7568', [[-60, y - 25], [w * 0.35, y - 46], [w * 0.75, y - 38], [w + 60, y - 55]]);
    const wide = size * 1.36;
    const roof = (c: CanvasRenderingContext2D) => {
      c.moveTo(x - wide, top + size * 0.2);
      c.bezierCurveTo(x - wide * 0.72, top - size * 0.42, x + wide * 0.42, top - size * 0.5, x + wide * 0.86, top - size * 0.02);
      c.bezierCurveTo(x + wide * 0.94, top + size * 0.05, x + wide * 0.98, top + size * 0.14, x + wide * 1.1, top + size * 0.26);
      c.bezierCurveTo(x + wide * 0.62, top + size * 0.1, x - wide * 0.4, top + size * 0.02, x - wide, top + size * 0.2);
    };
    const drops = (n: number, color: string, long: number, thick: number) => {
      for (let i = 0; i < n; i++) {
        const [dx, dy] = [p.chance(-40, w + 40), p.chance(-40, y - 20)];
        // Dry under the leaf.
        if (dy > top - 60 && dx > x - wide * 0.94 - (dy - top) * 0.16 && dx < x + wide * 1.02 - (dy - top) * 0.16) continue;
        p.line(color, thick, (c) => (c.moveTo(dx, dy), c.lineTo(dx - long * 0.16, dy + long)));
      }
    };
    drops(tall ? 70 : 90, '#bdd4d2', 46, 4);
    // Its stem comes up beside the Hojita.
    const foot = x + size * 0.98;
    p.line('#3c6350', 24, (c) => (c.moveTo(foot + 26, y + 34), c.bezierCurveTo(foot + 70, y - size, foot + 20, top + size * 0.5, x + size * 0.42, top + size * 0.02)));
    p.line('#568668', 11, (c) => (c.moveTo(foot + 22, y + 30), c.bezierCurveTo(foot + 65, y - size, foot + 15, top + size * 0.5, x + size * 0.42, top + size * 0.02)));
    p.fill('#6da267', roof);
    p.inside(roof, () => {
      p.fill('#86b975', (c) => (c.moveTo(x - wide, top + size * 0.2), c.bezierCurveTo(x - wide * 0.3, top - size * 0.16, x + wide * 0.5, top - size * 0.16, x + wide * 1.1, top + size * 0.26), c.lineTo(x + wide, top - size), c.lineTo(x - wide, top - size)));
      for (const [a, b] of [[-0.62, -0.86], [-0.28, -0.5], [0.08, -0.12], [0.42, 0.3], [0.72, 0.68]])
        p.line('#a3cd8b', 6, (c) => (c.moveTo(x + a * wide, top - size * 0.03 + Math.abs(a) * 26), c.quadraticCurveTo(x + (a + b) * 0.5 * wide, top - size * 0.24, x + b * wide, top - size * 0.5)));
      p.line('#a3cd8b', 9, (c) => (c.moveTo(x - wide, top + size * 0.2), c.bezierCurveTo(x - wide * 0.3, top - size * 0.16, x + wide * 0.5, top - size * 0.16, x + wide * 1.1, top + size * 0.26)));
    });
    for (const [dx, dy, s] of [[-1.0, 0.36, 13], [1.1, 0.42, 11], [-0.98, 0.66, 9]]) p.fill('#e4f0ec', (c) => (c.moveTo(x + dx * wide, top + size * dy - s * 2.2), c.quadraticCurveTo(x + dx * wide + s * 1.3, top + size * dy, x + dx * wide, top + size * dy + s), c.quadraticCurveTo(x + dx * wide - s * 1.3, top + size * dy, x + dx * wide, top + size * dy - s * 2.2)));
    for (const [px, py, r] of tall ? [[180, 130, 130], [790, 205, 170]] : [[x - 620, 60, 150], [x - 980, 96, 110], [x + 300, 100, 120]]) {
      p.round('#86a9a7', px, y + py, r, r * 0.2);
      p.line('#bdd4d2', 4, (c) => (c.ellipse(px - r * 0.2, y + py, r * 0.36, r * 0.07, 0, 0, 7), c.moveTo(px + r * 0.62, y + py + 4), c.ellipse(px + r * 0.44, y + py + 4, r * 0.18, r * 0.035, 0, 0, 7)));
    }
    who({ x: x - size * 0.05, y: y + 14, size, light: '#e6f1ee', shadow: '#3c6155' });
    for (const [dx, dy, s] of [[-1.25, 0.06, 46], [-0.95, 0.12, 34], [0.86, 0.13, 52], [1.12, 0.1, 40], [-1.6, 0.2, 38], [0.3, 0.3, 32]]) p.grass('#3c6155', x + dx * size, y + dy * size, s);
    drops(tall ? 34 : 44, '#d8e7e4', 70, 5);
  },
};

const autumn: Place = {
  id: 'otono',
  name: 'Otoño',
  paint(p, who) {
    const { w, h, tall } = p;
    const x = tall ? w * 0.48 : w * 0.7;
    const y = tall ? h * 0.82 : h * 0.83;
    p.all('#fbe6c0');
    p.round('#fcd99a', x + (tall ? 60 : 40), y - (tall ? 470 : 330), tall ? 420 : 390);
    p.round('#f9c878', x + (tall ? 60 : 40), y - (tall ? 470 : 330), tall ? 335 : 310);
    p.land('#f0bd84', [[-60, y - 210], [w * 0.3, y - 290], [w * 0.62, y - 200], [w + 60, y - 270]]);
    for (const [dx, dy, s, dark] of [[0.06, -205, 92, 0], [0.17, -232, 128, 1], [0.29, -246, 84, 0], [0.8, -196, 112, 1], [0.9, -214, 150, 0], [1, -222, 110, 1]] as const) {
      const [tx, ty] = [w * dx, y + dy];
      p.line('#a9623c', s * 0.1, (c) => (c.moveTo(tx, ty + 14), c.lineTo(tx, ty - s * 0.7)));
      p.round(dark ? '#d9763f' : '#e79a4c', tx, ty - s * 0.95, s * 0.44, s * 0.6);
      p.round(dark ? '#e58a50' : '#f1b062', tx - s * 0.1, ty - s * 1.04, s * 0.28, s * 0.42);
    }
    p.land('#d98b50', [[-60, y - 60], [w * 0.28, y - 120], [w * 0.66, y - 70], [w + 60, y - 130]]);
    p.land('#8f4a30', [[-60, y + 24], [w * 0.3, y - 14], [w * 0.7, y - 4], [w + 60, y + 30]]);
    p.land('#743925', [[-60, h - 70], [w * 0.35, h - 40], [w * 0.75, h - 110], [w + 60, h - 60]]);
    const colors: [string, string][] = [['#e79a4c', '#d17f38'], ['#d9663c', '#bd5230'], ['#f3c25c', '#dca744'], ['#b9502f', '#9d4026']];
    const heap = (n: number, from: number, to: number, high: number) => {
      for (let i = 0; i < n; i++) {
        const u = p.chance(-1, 1);
        const [a, b] = colors[Math.floor(p.chance(0, 3.99))];
        p.leaf(a, b, x + u * to, y + from - p.chance(0, high) * (1 - u * u), p.chance(54, 84), p.chance(0, 360), 0.38);
      }
    };
    heap(tall ? 70 : 64, 44, tall ? 470 : 480, 92);
    who({ x, y: y + 16, size: tall ? 440 : 390, light: '#fff6e6' });
    heap(tall ? 58 : 54, 66, tall ? 410 : 420, 46);
    for (const [lx, ly, s, turn, c] of tall
      ? [[150, 0.42, 62, 30, 1], [860, 0.35, 74, 130, 0], [690, 0.24, 48, 200, 2], [260, 0.54, 50, 100, 2], [905, 0.56, 56, 60, 3], [80, 0.62, 44, 160, 0]]
      : [[330, 0.3, 54, 30, 1], [720, 0.2, 46, 130, 0], [560, 0.52, 58, 200, 2], [170, 0.62, 44, 100, 3], [900, 0.4, 50, 60, 0], [1690, 0.26, 56, 140, 1], [1600, 0.5, 40, 20, 2]])
      p.leaf(...colors[c], lx, h * ly, s, turn, 0.38);
  },
};

const snow: Place = {
  id: 'nieve',
  name: 'Nieve',
  paint(p, who) {
    const { w, h, tall } = p;
    const x = tall ? w * 0.52 : w * 0.69;
    const y = tall ? h * 0.82 : h * 0.83;
    p.all('#8fa9cb');
    p.round('#9bb3d2', tall ? 300 : 420, h * (tall ? 0.42 : 0.33), tall ? 250 : 215);
    p.round('#eef2f4', tall ? 300 : 420, h * (tall ? 0.42 : 0.33), tall ? 150 : 128);
    p.land('#a9bedb', [[-60, y - 330], [w * 0.2, y - 400], [w * 0.5, y - 300], [w * 0.8, y - 420], [w + 60, y - 350]]);
    const pines = (color: string, top: string, foot: number, list: [number, number][]) => {
      for (const [px, s] of list) {
        p.pine(color, px, y + foot, s);
        p.inside((c) => c.rect(px - s, y + foot - s * 1.1, s * 2, s * 0.27), () => p.pine(top, px, y + foot, s));
      }
    };
    pines('#7893bb', '#b9cbe2', -190, tall ? [[60, 210], [170, 270], [300, 200], [760, 230], [880, 300], [985, 220]] : [[80, 200], [200, 260], [330, 190], [620, 220], [760, 280], [900, 200], [1500, 230], [1640, 290], [1760, 220]]);
    p.land('#c9d8e9', [[-60, y - 170], [w * 0.3, y - 215], [w * 0.7, y - 170], [w + 60, y - 220]]);
    pines('#4f6d92', '#dfe8f2', -90, tall ? [[95, 330], [905, 380]] : [[170, 330], [380, 240], [1640, 390]]);
    p.land('#eef4f8', [[-60, y - 60], [w * 0.28, y - 96], [w * 0.62, y - 30], [w + 60, y - 84]]);
    // The way it came.
    for (let i = 0; i < 7; i++) p.round('#c9d8e9', x - 210 - i * 62, y + 30 + Math.sin(i * 0.9) * 10 + (i % 2) * 22, 21, 10, -0.2);
    who({ x, y: y + 14, size: tall ? 430 : 385, light: '#f3f5ff', shadow: '#c3d3e6' });
    p.land('#dce7f1', [[-60, h - 80], [w * 0.3, h - 120], [w * 0.7, h - 50], [w + 60, h - 100]]);
    for (let i = 0; i < (tall ? 90 : 100); i++) {
      const [sx, sy, s] = [p.chance(0, w), p.chance(0, h), p.chance(3, 9)];
      // None in a face.
      if (Math.abs(sx - x) < 400 && sy > y - 480 && sy < y + 30) continue;
      p.round('#ffffff', sx, sy, s);
    }
  },
};

export const PLACES: Place[] = [hill, night, planet, rain, autumn, snow];
