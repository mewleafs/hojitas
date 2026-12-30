/** Small pictures of the options, each one the viewer's own Hojita with that part on. */
import { fit, Life, Stage, Swing, type Kit } from '../character/index.ts';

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
    const { stage, kit } = this;
    const px = Math.round(to.clientWidth * Math.min(devicePixelRatio || 1, 3));
    if (!px) return;
    const canvas = stage.canvas;
    if (canvas.width !== px) canvas.width = canvas.height = px;
    const at = kit.slots.findIndex((s) => s.options[0].part?.outline);
    const places = kit.slots[at].options[fit(kit, choice)[at]].part!.places!;
    const id = kit.slots[slot].id;
    const near = CLOSE[id];
    // Whole: the body and what grows on it, in the middle.
    const middle = near ? places[id].at[2] + near.up : (places.growth.at[2] + 0.6 * places.growth.size) / 2;
    const body = px * (near?.body ?? 0.55);
    stage.draw([{ life: this.life, swing: new Swing(), t: 0, choice }], { body, ground: px / 2 - middle * body, left: px / 2 / body });
    to.width = to.height = px;
    to.getContext('2d')!.drawImage(canvas, 0, 0);
  }
}
