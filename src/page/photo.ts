/** A picture of a Hojita to keep: on the page's hill, or alone with nothing behind it. */
import { Life, Swing, type Stage } from '../character/index.ts';

/** Pixels each side of the picture has. */
const SIDE = 1080;
/** What it's drawn on first, larger than the picture so that its edges come out smooth; a body is a part of it that leaves room for the tallest and widest. */
const ROOM = 2048;
const BODY = 800;
const GROUND = 200;

/** The smallest box with everything drawn in it. */
function bounds(c: CanvasRenderingContext2D) {
  const { data } = c.getImageData(0, 0, ROOM, ROOM);
  let [left, top, right, bottom] = [ROOM, ROOM, 0, 0];
  for (let y = 0; y < ROOM; y++)
    for (let x = 0; x < ROOM; x++)
      if (data[(y * ROOM + x) * 4 + 3]) {
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
        bottom = y + 1;
      }
  return { left, top, w: right - left, h: bottom - top };
}

const sheet = (side: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side;
  return canvas.getContext('2d')!;
};

export function photo(stage: Stage, choice: number[], background: boolean): Promise<Blob> {
  stage.canvas.width = stage.canvas.height = ROOM;
  stage.draw([{ life: new Life(0), swing: new Swing(), t: 0, choice }], { body: BODY, ground: GROUND, left: ROOM / 2 / BODY });
  const whole = sheet(ROOM);
  whole.drawImage(stage.canvas, 0, 0);
  const { left, top, w, h } = bounds(whole);

  const to = sheet(SIDE);
  const most = SIDE * (background ? 0.74 : 0.94);
  const size = Math.min(most / w, most / h);
  let y = (SIDE - h * size) / 2;
  if (background) {
    const color = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name);
    const hill = (name: string, x: number, up: number, rx: number, ry: number) => {
      to.fillStyle = color(name);
      to.beginPath();
      to.ellipse(SIDE * x, SIDE * (up + ry), SIDE * rx, SIDE * ry, 0, 0, Math.PI * 2);
      to.fill();
    };
    to.fillStyle = color('--sky');
    to.fillRect(0, 0, SIDE, SIDE);
    hill('--far', 0.95, 0.68, 0.7, 0.4);
    hill('--hill', 0.5, 0.83, 1.1, 0.5);
    y = SIDE * 0.88 - h * size;
  }
  to.imageSmoothingQuality = 'high';
  to.drawImage(whole.canvas, left, top, w, h, (SIDE - w * size) / 2, y, w * size, h * size);
  return new Promise((ok, no) => to.canvas.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/png'));
}
