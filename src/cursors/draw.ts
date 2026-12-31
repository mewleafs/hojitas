/**
 * What is on each cursor of a set: the thing that points (an arrow, a hand, a line), always clear and
 * always in the same place, and a figure beside it that goes along with what the pointer is doing.
 * Everything is on a sheet of 32 × 32, the size most screens show a pointer in.
 */
import type { Role, Spot } from './files.ts';

/** How the figure stands. */
export type Act = 'rest' | 'wonder' | 'sway' | 'turn' | 'cheer' | 'refuse' | 'tall' | 'flat' | 'leanL' | 'leanR' | 'spread' | 'greet';

/** Somebody who can be on the cursors. */
export interface Figure {
  /** Theirs, for the leaves, the pencil and the like. */
  colors: { light: string; dark: string };
  /** Them in that act, `u` of the way through it (0 to 1), ending as it begins. Always the same scale; `near`: only their upper part. */
  picture(act: Act, u: number, near: boolean): Cut;
}
/** A part of a canvas. */
export interface Cut {
  from: HTMLCanvasElement;
  x: number;
  y: number;
  w: number;
  h: number;
}

const INK = '#1d3a2f';
const CREAM = '#fffdf0';
const RED = '#d8483b';

export const SPOTS: Record<Role, Spot> = {
  Arrow: [1.5, 1.5], Help: [1.5, 1.5], AppStarting: [1.5, 1.5], Wait: [16, 16], Crosshair: [16, 16], IBeam: [16, 17], NWPen: [1.5, 1.5], No: [9, 9],
  SizeNS: [16, 16], SizeWE: [16, 16], SizeNWSE: [16, 16], SizeNESW: [16, 16], SizeAll: [16, 16], UpArrow: [9, 1.5], Hand: [6.6, 1.5], Pin: [6.6, 1.5], Person: [6.6, 1.5],
};
/**
 * How many sixtieths of a second each moment of an act is shown; roles that aren't here are still:
 * what is written or aimed with has to be. The arrow is looked at all day, so it rests for four seconds in between.
 */
const STEADY = Array<number>(24).fill(5);
export const MOVES: Partial<Record<Role, number[]>> = {
  Arrow: [240, ...Array<number>(15).fill(5)],
  ...Object.fromEntries((['Help', 'AppStarting', 'Wait', 'No', 'SizeNS', 'SizeWE', 'SizeNWSE', 'SizeNESW', 'SizeAll', 'UpArrow', 'Hand', 'Person'] as const).map((r) => [r, STEADY])),
};
/** Moments in a whole act. */
export const MOMENTS = STEADY.length;

/** Where the figure is: its middle, its feet and the room it has. */
interface Room {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Beside an arrow or a hand. */
const BESIDE: Room = { x: 21.4, y: 31.8, w: 21, h: 22.6 };

export class Sheet {
  private c: CanvasRenderingContext2D;
  private figure: Figure;
  /** How wide a line is. */
  private line: number;

  constructor(c: CanvasRenderingContext2D, figure: Figure, line: number) {
    Object.assign(c, { lineJoin: 'round', lineCap: 'round', imageSmoothingQuality: 'high' });
    this.c = c;
    this.figure = figure;
    this.line = line;
  }

  draw(role: Role, u = 0) {
    const { c } = this;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    c.scale(c.canvas.width / 32, c.canvas.height / 32);
    this[role](u);
  }

  /** Filled, with a line round all of it together. */
  private shape(paths: Path2D[], fill: string, line = this.line) {
    const { c } = this;
    Object.assign(c, { strokeStyle: INK, lineWidth: line * 2, fillStyle: fill });
    for (const p of paths) c.stroke(p);
    for (const p of paths) c.fill(p);
  }

  private who(act: Act, room: Room, { u = 0, near = false } = {}) {
    const { c } = this;
    const { from, x, y, w, h } = this.figure.picture(act, u, near);
    // As it is on the sheet, to put a line round it.
    const k = c.canvas.width / 32;
    const scale = Math.min((room.w - 2 * this.line) / w, (room.h - 2 * this.line) / h);
    const own = document.createElement('canvas');
    own.width = own.height = c.canvas.width;
    const o = own.getContext('2d')!;
    o.imageSmoothingQuality = 'high';
    o.scale(k, k);
    o.translate(room.x, room.y - this.line);
    o.drawImage(from, x, y, w, h, (-w * scale) / 2, -h * scale, w * scale, h * scale);
    const dark = document.createElement('canvas');
    dark.width = dark.height = own.width;
    const d = dark.getContext('2d')!;
    d.drawImage(own, 0, 0);
    d.globalCompositeOperation = 'source-in';
    d.fillStyle = INK;
    d.fillRect(0, 0, dark.width, dark.height);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < 32; i++) c.drawImage(dark, Math.cos((i * Math.PI) / 16) * this.line * k, Math.sin((i * Math.PI) / 16) * this.line * k);
    c.drawImage(own, 0, 0);
    c.restore();
  }

  private pointer() {
    this.shape([new Path2D('M1.9 1.9 V18.2 L5.9 14.7 L8.5 20.4 L11.3 19.1 L8.7 13.6 L13.9 13.2 Z')], CREAM);
  }
  private hand() {
    const { c } = this;
    const bar = (x: number, y: number, w: number, h: number, r: number) => {
      const p = new Path2D();
      p.roundRect(x, y, w, h, r);
      return p;
    };
    const thumb = new Path2D('M5.4 15.6 L3.2 12.9 A1.5 1.5 0 0 0 .9 14.9 L5.6 21 Z');
    this.shape([bar(5.1, 1.9, 3, 13, 1.5), bar(8.1, 8.2, 2.8, 7, 1.4), bar(10.9, 9, 2.7, 7, 1.35), bar(13.6, 10.2, 2.3, 7, 1.15), bar(5.1, 11.5, 10.8, 10, 3.2), thumb], CREAM);
    Object.assign(c, { strokeStyle: INK, lineWidth: this.line * 0.7 });
    c.stroke(new Path2D('M8.1 9.4 V13 M10.9 10.4 V13 M13.6 11.4 V13'));
  }
  /** An arrow's head at the end of a way, `far` from the middle. */
  private head(turn: number, far = 13.9, size = 5) {
    const at = (x: number, y: number) => `${16 + x * Math.cos(turn) - y * Math.sin(turn)} ${16 + x * Math.sin(turn) + y * Math.cos(turn)}`;
    return new Path2D(`M${at(far, 0)} L${at(far - size, -size * 0.95)} L${at(far - size, size * 0.95)} Z`);
  }
  private heads(turns: number[], far?: number, size?: number) {
    this.shape(turns.map((t) => this.head((t * Math.PI) / 180, far, size)), CREAM);
  }
  private leaf(x: number, y: number, turn: number, long: number, wide = 0.42) {
    const p = new Path2D();
    p.addPath(new Path2D(`M0 0 C${long * 0.25} ${-long * wide} ${long * 0.8} ${-long * wide} ${long} 0 C${long * 0.75} ${long * wide * 0.7} ${long * 0.25} ${long * wide * 0.7} 0 0 Z`), new DOMMatrix().translate(x, y).rotate(turn));
    return p;
  }

  private Arrow(u: number) {
    this.who('rest', BESIDE, { near: true, u });
    this.pointer();
  }
  private Help(u: number) {
    const { c } = this;
    this.who('wonder', { ...BESIDE, h: 19.6 }, { near: true, u });
    this.pointer();
    const mark = new Path2D('M18.6 4.6 C18.6 .9 24.6 .9 24.6 4.5 C24.6 6.9 21.6 6.6 21.6 9');
    const dot = new Path2D('M21.6 12 V12.01');
    for (const [color, wide] of [[INK, 2.1 + this.line * 2], [this.figure.colors.light, 2.1]] as const) {
      Object.assign(c, { strokeStyle: color, lineWidth: wide });
      (c.stroke(mark), c.stroke(dot));
    }
  }
  private AppStarting(u: number) {
    this.who('sway', BESIDE, { near: true, u });
    this.pointer();
  }
  private Wait(u: number) {
    this.who('turn', { x: 16, y: 31.6, w: 31.4, h: 31.2 }, { u });
  }
  private Crosshair() {
    const p = new Path2D('M16 2.5 V12.5 M16 19.5 V29.5 M2.5 16 H12.5 M19.5 16 H29.5');
    for (const [color, wide] of [[INK, 1.6 + this.line * 2], [CREAM, 1.6]] as const) {
      Object.assign(this.c, { strokeStyle: color, lineWidth: wide });
      this.c.stroke(p);
    }
    this.shape([new Path2D('M16 15.95 V16.05')], CREAM, 0.9);
    this.shape([this.leaf(18.6, 13.4, -45, 8)], this.figure.colors.light, this.line * 0.9);
  }
  /** A stem with two leaves. */
  private IBeam() {
    const stem = new Path2D('M16 8.5 V28 M13 28.3 H19');
    for (const [color, wide] of [[INK, 1.5 + this.line * 2], [CREAM, 1.5]] as const) {
      Object.assign(this.c, { strokeStyle: color, lineWidth: wide });
      this.c.stroke(stem);
    }
    this.shape([this.leaf(16, 9.2, -28, 8.6), this.leaf(16, 9.2, 208, 8.6, -0.42)], this.figure.colors.light, this.line * 0.95);
  }
  private NWPen() {
    this.who('rest', BESIDE, { near: true });
    this.shape([new Path2D('M1.9 1.9 L8 4.2 L17 13.2 L13.2 17 L4.2 8 Z')], this.figure.colors.light);
    this.shape([new Path2D('M1.9 1.9 L8 4.2 L4.2 8 Z')], CREAM, this.line * 0.8);
    this.c.fillStyle = INK;
    this.c.fill(new Path2D('M1.6 1.6 L4.6 2.8 L2.8 4.6 Z'));
  }
  private No(u: number) {
    const { c } = this;
    this.who('refuse', BESIDE, { near: true, u });
    const ring = new Path2D('M15.4 9 A6.4 6.4 0 1 1 2.6 9 A6.4 6.4 0 1 1 15.4 9 M4.5 4.5 L13.5 13.5');
    for (const [color, wide] of [[INK, 2.7 + this.line * 2], [CREAM, 2.7 + this.line * 0.5], [RED, 2.7]] as const) {
      Object.assign(c, { strokeStyle: color, lineWidth: wide });
      c.stroke(ring);
    }
  }
  private SizeNS(u: number) {
    this.who('tall', { x: 16, y: 26.4, w: 20, h: 21.6 }, { u });
    this.heads([-90, 90], 14.2, 4.6);
  }
  private SizeWE(u: number) {
    this.who('flat', { x: 16, y: 25, w: 21.4, h: 20 }, { u });
    this.heads([0, 180], 14.2, 4.6);
  }
  private SizeNWSE(u: number) {
    this.who('leanL', { x: 16, y: 26.4, w: 22, h: 21 }, { u });
    this.heads([45, 225], 18.4, 5.2);
  }
  private SizeNESW(u: number) {
    this.who('leanR', { x: 16, y: 26.4, w: 22, h: 21 }, { u });
    this.heads([-45, 135], 18.4, 5.2);
  }
  private SizeAll(u: number) {
    this.who('spread', { x: 16, y: 25.6, w: 19.4, h: 19.4 }, { u });
    this.heads([0, 90, 180, 270], 14.3, 4.2);
  }
  private UpArrow(u: number) {
    this.who('cheer', BESIDE, { near: true, u });
    this.shape([new Path2D('M9 1.9 L15.4 9 H11.2 V20 H6.8 V9 H2.6 Z')], CREAM);
  }
  private Hand(u: number) {
    this.who('cheer', { ...BESIDE, x: 22, w: 20 }, { near: true, u });
    this.hand();
  }
  private Pin() {
    this.hand();
    this.shape([new Path2D('M23.4 31 C18.6 25.4 17 23.4 17 20.4 A6.4 6.4 0 0 1 29.8 20.4 C29.8 23.4 28.2 25.4 23.4 31 Z')], this.figure.colors.dark);
    this.shape([new Path2D('M25.7 20.4 A2.3 2.3 0 1 1 21.1 20.4 A2.3 2.3 0 1 1 25.7 20.4 Z')], CREAM, 0);
  }
  private Person(u: number) {
    this.who('greet', BESIDE, { near: false, u });
    this.hand();
  }
}
