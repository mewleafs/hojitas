/** The viewer's own Hojita as a wallpaper. Loaded when somebody first looks at one: the page opens without it. */
import type { Stage } from '../character/index.ts';
import { Painter } from './paint.ts';
import { PLACES } from './places.ts';
import type { Stance } from './poses.ts';

export { PLACES };
export type Kind = 'movil' | 'pc';

/** In pixels: of the screen they are looking at when it is one of those, so that nothing is cut off. */
export function sizeOf(kind: Kind): [number, number] {
  const [short, long] = [Math.min(screen.width, screen.height), Math.max(screen.width, screen.height)];
  const phone = matchMedia('(pointer: coarse)').matches && short < 600;
  const between = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  if (kind === 'movil') return [1440, Math.round(1440 * (phone ? between(long / short, 1.6, 2.4) : 13 / 6))];
  if (phone) return [2560, 1440];
  const high = Math.round(between(screen.height * devicePixelRatio, 1440, 2160));
  return [Math.round(high * between(screen.width / screen.height, 1.25, 2.4)), high];
}

export function paint(to: HTMLCanvasElement, stage: Stage, choice: readonly number[], stance: Stance, place: number) {
  const p = new Painter(to, stage);
  PLACES[place].paint(p, (spot) => p.hojita({ choice, keys: stance.keys }, spot));
}
