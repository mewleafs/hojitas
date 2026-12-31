/** What figures for the cursors have in common: a canvas they are drawn on, and the part of it an act takes. */
import type { Act, Cut, Figure } from './draw.ts';

/** Pixels each side of it has. */
export const SIDE = 1200;

export abstract class Drawn implements Figure {
  abstract readonly colors: { light: string; dark: string };
  private boxes = new Map<string, Omit<Cut, 'from'>>();
  private seen: CanvasRenderingContext2D;

  constructor() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIDE;
    this.seen = canvas.getContext('2d', { willReadFrequently: true })!;
  }

  /** On `c`, which is empty: always in the same place and at the same scale. */
  protected abstract paint(c: CanvasRenderingContext2D, act: Act, u: number, near: boolean): void;

  private at(act: Act, u: number, near: boolean) {
    this.seen.clearRect(0, 0, SIDE, SIDE);
    this.paint(this.seen, act, u, near);
    return this.seen;
  }

  picture(act: Act, u: number, near: boolean): Cut {
    const key = act + near;
    let box = this.boxes.get(key);
    if (!box) {
      // Of all its moments together, so that it keeps its size and its place.
      let [left, top, right, bottom] = [SIDE, SIDE, 0, 0];
      for (let i = 0; i < 12; i++) {
        const { data } = this.at(act, i / 12, near).getImageData(0, 0, SIDE, SIDE);
        for (let y = 0; y < SIDE; y += 2)
          for (let x = 0; x < SIDE; x += 2)
            if (data[(y * SIDE + x) * 4 + 3] > 20) {
              left = Math.min(left, x);
              right = Math.max(right, x + 2);
              top = Math.min(top, y);
              bottom = Math.max(bottom, y + 2);
            }
      }
      this.boxes.set(key, (box = { x: left, y: top, w: right - left, h: bottom - top }));
    }
    return { from: this.at(act, u, near).canvas, ...box };
  }
}
