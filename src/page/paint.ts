/**
 * What the wallpapers are painted with: flat shapes in the manner of the page's hill, and Hojitas on
 * them. The short side is always 1000, so the same place fits a phone, a wide screen and what is
 * between them.
 */
import { Life, Swing, type Stage } from '../character/index.ts';

type Keys = Parameters<Life['key']>[1];

export interface Figure {
  choice: readonly number[];
  keys?: Keys;
  /** One of its faces: `blink` (eyes closed), `happy`, `content`. */
  face?: string;
}

export interface Where {
  /** Its feet, and how high its body is. */
  x: number;
  y: number;
  size: number;
  /** Degrees it lies or leans, round its feet. */
  turn?: number;
  /** The light of the place, laid over its colours. */
  light?: string;
  /** The colour of what it stands on, darker: its shadow. */
  shadow?: string;
}

const TAU = Math.PI * 2;
/** What a body and all that can grow on it and jump with it takes, in body heights. */
const ROOM = 2.6;
const GROUND = 0.28;

export class Painter {
  readonly c: CanvasRenderingContext2D;
  /** The picture's size with a short side of 1000. */
  readonly w: number;
  readonly h: number;
  readonly tall: boolean;
  private scale: number;
  private stage: Stage;
  private seed = 7;
  private most: number;

  /** `most`: pixels each side of what one Hojita is drawn on has at most. More is smoother, and too much for a phone. */
  constructor(to: HTMLCanvasElement, stage: Stage, most = 2048) {
    this.most = most;
    this.c = to.getContext('2d')!;
    this.stage = stage;
    this.scale = Math.min(to.width, to.height) / 1000;
    this.w = to.width / this.scale;
    this.h = to.height / this.scale;
    this.tall = this.h > this.w;
    this.c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.c.lineCap = this.c.lineJoin = 'round';
    this.c.imageSmoothingQuality = 'high';
  }

  /** Chance that is the same each time. */
  chance(from = 0, to = 1) {
    this.seed = (this.seed * 48271) % 2147483647;
    return from + (this.seed / 2147483647) * (to - from);
  }

  all(color: string) {
    this.c.fillStyle = color;
    this.c.fillRect(0, 0, this.w, this.h);
  }

  fill(color: string, draw: (c: CanvasRenderingContext2D) => void) {
    this.c.fillStyle = color;
    this.c.beginPath();
    draw(this.c);
    this.c.fill();
  }

  line(color: string, width: number, draw: (c: CanvasRenderingContext2D) => void) {
    this.c.strokeStyle = color;
    this.c.lineWidth = width;
    this.c.beginPath();
    draw(this.c);
    this.c.stroke();
  }

  round(color: string, x: number, y: number, rx: number, ry = rx, turn = 0) {
    this.fill(color, (c) => c.ellipse(x, y, rx, ry, turn, 0, TAU));
  }

  /** Moved, turned and sized, only for what is drawn in there. */
  at(x: number, y: number, turn: number, size: number, draw: (c: CanvasRenderingContext2D) => void) {
    this.c.save();
    this.c.translate(x, y);
    this.c.rotate((turn * Math.PI) / 180);
    this.c.scale(size, size);
    draw(this.c);
    this.c.restore();
  }

  /** Drawn only inside that shape. */
  inside(shape: (c: CanvasRenderingContext2D) => void, draw: () => void) {
    this.c.save();
    this.c.beginPath();
    shape(this.c);
    this.c.clip();
    draw();
    this.c.restore();
  }

  /** Ground whose edge goes softly through these points, and all below it. */
  land(color: string, points: [number, number][]) {
    this.fill(color, (c) => {
      c.moveTo(-60, this.h + 60);
      this.along(c, points, true);
      c.lineTo(this.w + 60, this.h + 60);
    });
  }

  /** A soft line through points. */
  along(c: CanvasRenderingContext2D, p: [number, number][], go = false) {
    if (go) c.lineTo(...p[0]);
    else c.moveTo(...p[0]);
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b, d, e] = [p[i - 1] ?? p[i], p[i], p[i + 1], p[i + 2] ?? p[i + 1]];
      c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
    }
  }

  /** A leaf from its stem at that point, with one half in shade. */
  leaf(color: string, shade: string, x: number, y: number, long: number, turn: number, wide = 0.42) {
    this.at(x, y, turn, long, () => {
      this.fill(color, (c) => (c.moveTo(0, 0), c.bezierCurveTo(0.18, -wide, 0.72, -wide * 0.95, 1, 0), c.bezierCurveTo(0.72, wide * 0.95, 0.18, wide, 0, 0)));
      this.fill(shade, (c) => (c.moveTo(0, 0), c.bezierCurveTo(0.18, wide, 0.72, wide * 0.95, 1, 0), c.quadraticCurveTo(0.5, 0.06, 0, 0)));
    });
  }

  /** Blades of grass that spread from one point. */
  grass(color: string, x: number, y: number, size: number, blades = 5) {
    this.fill(color, (c) => {
      for (let i = 0; i < blades; i++) {
        const way = (i / (blades - 1) - 0.5) * 2;
        const high = size * (1 - 0.45 * Math.abs(way));
        const foot = x + way * size * 0.2;
        c.moveTo(foot - size * 0.09, y + size * 0.1);
        c.quadraticCurveTo(foot - size * 0.07 + way * size * 0.08, y - high * 0.55, foot + way * size * 0.48, y - high);
        c.quadraticCurveTo(foot + size * 0.07 + way * size * 0.08, y - high * 0.45, foot + size * 0.09, y + size * 0.1);
      }
    });
  }

  flower(petals: string, heart: string, x: number, y: number, size: number, n = 5) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU - TAU / 4;
      this.round(petals, x + Math.cos(a) * size * 0.55, y + Math.sin(a) * size * 0.55, size * 0.46);
    }
    this.round(heart, x, y, size * 0.34);
  }

  cloud(color: string, x: number, y: number, size: number) {
    this.inside(
      (c) => c.rect(x - size, y - size, size * 2, size),
      () => {
        for (const [dx, dy, r] of [[-0.72, 0.2, 0.2], [-0.34, 0.27, 0.3], [0.2, 0.34, 0.44], [0.68, 0.2, 0.24]]) this.round(color, x + dx * size, y - dy * size, r * size);
        this.fill(color, (c) => c.rect(x - size * 0.72, y - size * 0.24, size * 1.4, size * 0.24));
      },
    );
  }

  mushroom(cap: string, spots: string, stem: string, x: number, y: number, size: number, turn = 0) {
    this.at(x, y, turn, size, () => {
      this.fill(stem, (c) => (c.moveTo(-0.17, 0.04), c.quadraticCurveTo(-0.1, -0.4, -0.14, -0.7), c.lineTo(0.14, -0.7), c.quadraticCurveTo(0.1, -0.4, 0.19, 0.04)));
      this.inside(
        (c) => (c.moveTo(-0.56, -0.56), c.bezierCurveTo(-0.52, -1.2, 0.52, -1.2, 0.56, -0.56), c.quadraticCurveTo(0, -0.42, -0.56, -0.56)),
        () => {
          this.fill(cap, (c) => c.rect(-1, -2, 2, 2));
          for (const [dx, dy, r] of [[-0.24, -0.84, 0.1], [0.14, -0.93, 0.075], [0.32, -0.68, 0.085], [-0.02, -0.66, 0.055]]) this.round(spots, dx, dy, r, r * 0.85);
        },
      );
    });
  }

  pine(color: string, x: number, y: number, size: number) {
    this.fill(color, (c) => {
      for (const [top, foot, wide] of [[1, 0.58, 0.2], [0.8, 0.32, 0.29], [0.56, 0.05, 0.38]]) {
        c.moveTo(x, y - size * top);
        c.quadraticCurveTo(x + size * wide * 0.35, y - size * (foot + 0.12), x + size * wide, y - size * foot);
        c.quadraticCurveTo(x, y - size * (foot - 0.06), x - size * wide, y - size * foot);
        c.quadraticCurveTo(x - size * wide * 0.35, y - size * (foot + 0.12), x, y - size * top);
      }
      c.rect(x - size * 0.035, y - size * 0.1, size * 0.07, size * 0.14);
    });
  }

  /** Four points, drawn in at its sides. */
  star(color: string, x: number, y: number, size: number) {
    this.fill(color, (c) => {
      c.moveTo(x, y - size);
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) c.quadraticCurveTo(x, y, x + dx * size, y + dy * size);
    });
  }

  hojita(who: Figure, where: Where) {
    const { x, y, size, light, shadow } = where;
    const lift = who.keys?.z ?? 0;
    if (shadow) this.round(shadow, x + size * 0.02, y - size * 0.012, size * (0.36 - lift * 0.3), size * (0.06 - lift * 0.05));
    this.put(this.alone(who, size, light), where);
  }

  /** What `alone` gave, there. */
  put(c: CanvasRenderingContext2D, { x, y, size, turn = 0 }: Where) {
    this.at(x, y, turn, size, (to) => to.drawImage(c.canvas, -ROOM / 2, GROUND - ROOM, ROOM, ROOM));
  }

  /** One with nothing behind it, for a body that high. */
  alone(who: Figure, size: number, light?: string) {
    const { stage, scale } = this;
    // Twice as large where it can be, so that its edges come out smooth.
    const side = Math.min(this.most, Math.round(size * scale * ROOM * 2));
    const body = side / ROOM;
    stage.canvas.width = stage.canvas.height = side;
    const life = new Life(0).key(0, who.keys ?? {}).face(0, who.face ?? 'calm');
    stage.draw([{ life, swing: new Swing(), t: 0, choice: who.choice }], { body, ground: GROUND * body, left: ROOM / 2 });
    const copy = document.createElement('canvas');
    copy.width = copy.height = side;
    const c = copy.getContext('2d')!;
    c.drawImage(stage.canvas, 0, 0);
    if (light) {
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = light;
      c.fillRect(0, 0, side, side);
      // That filled the empty part too.
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(stage.canvas, 0, 0);
    }
    return c;
  }
}
