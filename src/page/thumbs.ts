/** Small pictures of the options, each one the viewer's own Hojita with that part on. */
import { fit, Life, Stage, Swing, type Kit } from '../character/index.ts';
import { standing, type Stance } from './poses.ts';
import { reach } from './reach.ts';

/** How close each slot is looked at: how much of the picture's height a body is, and where it looks, from the slot's own place. The rest is shown whole. */
const CLOSE: Record<string, { body: number; up: number }> = {
  hat: { body: 1.05, up: 0.02 },
  face: { body: 1.5, up: 0 },
  extra: { body: 1.5, up: 0 },
  detail: { body: 1.5, up: 0 },
  neck: { body: 1.1, up: 0.08 },
};

export class Thumbs {
  readonly stage: Stage;
  private kit: Kit;
  private life = new Life(0);

  constructor(kit: Kit) {
    this.kit = kit;
    this.stage = new Stage(document.createElement('canvas'), kit);
  }

  draw(to: HTMLCanvasElement, slot: number, choice: number[]) {
    const places = this.places(choice);
    const id = this.kit.slots[slot].id;
    const near = CLOSE[id];
    if (near) this.picture(to, this.life, choice, near.body, places[id].at[2] + near.up);
    else this.whole(to, this.life, choice, 0.55);
  }

  /** All of it, standing like that. */
  stand(to: HTMLCanvasElement, stance: Stance, choice: number[]) {
    this.whole(to, standing(stance), choice, 0.48, stance.keys.sq ?? 1, stance.keys.z ?? 0);
  }

  private places(choice: number[]) {
    const { kit } = this;
    const at = kit.slots.findIndex((s) => s.options[0].part?.outline);
    return kit.slots[at].options[fit(kit, choice)[at]].part!.places!;
  }

  /** The body and what grows on it, in one size for all, smaller only when what it wears reaches further. */
  private whole(to: HTMLCanvasElement, life: Life, choice: number[], size: number, squash = 1, up = 0) {
    const { growth } = this.places(choice);
    const { side, top } = reach(this.kit, choice);
    const high = Math.max(growth.at[2] + 0.6 * growth.size, top) * squash + up;
    this.picture(to, life, choice, Math.min(size, 0.96 / (high + 0.06), 0.48 / side), high / 2);
  }

  /** A body is so much of the picture's height; `middle` is how far above its feet the picture's middle is. */
  private picture(to: HTMLCanvasElement, life: Life, choice: number[], size: number, middle: number) {
    const { stage } = this;
    const px = Math.round(to.clientWidth * Math.min(devicePixelRatio || 1, 3));
    if (!px) return;
    const canvas = stage.canvas;
    if (canvas.width !== px || canvas.height !== px) canvas.width = canvas.height = px;
    const body = px * size;
    stage.draw([{ life, swing: new Swing(), t: 0, choice }], { body, ground: px / 2 - middle * body, left: px / 2 / body });
    to.width = to.height = px;
    to.getContext('2d')!.drawImage(canvas, 0, 0);
  }
}
