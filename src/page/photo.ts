/** A picture of a Hojita to keep: on the page's hill, or alone with nothing behind it. */
import { Swing, type Stage } from '../character/index.ts';
import { standing, type Stance } from './poses.ts';
import { sign } from './sign.ts';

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

export async function photo(stage: Stage, choice: number[], stance: Stance, background: boolean): Promise<Blob> {
  stage.canvas.width = stage.canvas.height = ROOM;
  stage.draw([{ life: standing(stance), swing: new Swing(), t: 0, choice }], { body: BODY, ground: GROUND, left: ROOM / 2 / BODY });
  const whole = sheet(ROOM);
  whole.drawImage(stage.canvas, 0, 0);
  const { left, top, w, h } = bounds(whole);

  const to = sheet(SIDE);
  const most = SIDE * (background ? 0.74 : 0.94);
  // How high it is over the hill.
  const lift = background ? (stance.keys.z ?? 0) * BODY : 0;
  const size = Math.min(most / w, most / (h + lift));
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
    if (lift) {
      to.fillStyle = color('--hill-deep');
      to.beginPath();
      to.ellipse(SIDE / 2 + (ROOM / 2 - left - w / 2) * size, SIDE * 0.875, BODY * 0.24 * size, BODY * 0.045 * size, 0, 0, Math.PI * 2);
      to.fill();
    }
    y = SIDE * 0.88 - (h + lift) * size;
  }
  to.imageSmoothingQuality = 'high';
  to.drawImage(whole.canvas, left, top, w, h, (SIDE - w * size) / 2, y, w * size, h * size);
  // Alone it's for stickers and profiles.
  if (background) await sign(to.canvas);
  return fileOf(to.canvas);
}

/** Not `toBlob`: browsers leave it for when they have nothing else to do, up to a second later. */
export const fileOf = async (canvas: HTMLCanvasElement): Promise<Blob> => (await fetch(canvas.toDataURL('image/png'))).blob();
