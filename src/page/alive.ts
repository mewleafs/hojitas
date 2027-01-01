/** One character on a canvas, living on its own: it breathes, blinks, now and then looks around, and is happy when asked. */
import { Life, mix, Stage, Swing, type Actor, type Kit } from '../character/index.ts';

/** Body heights it needs above its feet and to the sides, at least: nearly all of them, so that it keeps its size while parts are tried on. */
const TALL = 1.7;
const WIDE = 1.9;
/** Pixels a body is high at most: larger than that it is only big, not nicer. */
const MOST = 300;

export class Alive {
  private stage: Stage;
  private actor: Actor;
  private canvas: HTMLCanvasElement;
  private kit: Kit;
  private tall = TALL;
  private wide = WIDE;
  private still = matchMedia('(prefers-reduced-motion: reduce)');
  private glad = false;
  private rests = 0;
  private last = 0;
  private raf = 0;
  /** CSS pixels at the top that belong to the title. */
  top = 0;

  constructor(canvas: HTMLCanvasElement, kit: Kit) {
    this.canvas = canvas;
    this.kit = kit;
    this.stage = new Stage(canvas, kit);
    this.actor = { life: new Life(0).idle(0.4), swing: new Swing(), t: 0 };
    if (!this.still.matches) this.actor.life.wave();
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => (this.stage.build(), this.wake()));
    new ResizeObserver(() => this.wake()).observe(canvas);
    this.still.addEventListener('change', () => this.wake());
  }

  /** Changes in place and stands still for a while, so what changed is easy to see. */
  wear(choice: number[]) {
    this.glad = false;
    this.rests = 0;
    this.actor.choice = choice;
    // A firework on a pumpkin is higher than that, and would be over the title.
    const { position } = mix(this.kit, choice).body;
    let [side, top] = [0, 0];
    for (let i = 0; i < position.length; i += 3) {
      side = Math.max(side, Math.abs(position[i]));
      top = Math.max(top, position[i + 2]);
    }
    this.tall = Math.max(TALL, top + 0.05);
    this.wide = Math.max(WIDE, side * 2 + 0.06);
    this.wake();
  }
  /** A hop of joy, as soon as it's done with what it's doing. */
  cheer() {
    this.glad = true;
  }

  private wake() {
    if (!this.raf) this.raf = requestAnimationFrame((now) => ((this.last = now), this.frame(now)));
  }

  private frame(now: number) {
    this.raf = 0;
    const { actor, canvas } = this;
    const scale = Math.min(devicePixelRatio || 1, 3);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * scale)) canvas.width = Math.round(w * scale);
    if (canvas.height !== Math.round(h * scale)) canvas.height = Math.round(h * scale);
    // From the bottom of the canvas to its feet: page.css knows, the hill is there.
    const ground = parseFloat(getComputedStyle(canvas).getPropertyValue('--ground'));
    const body = Math.max(40, Math.min((h - ground - this.top) / this.tall, w / this.wide, MOST));
    // A hidden page stops asking for frames: it goes on from where it was.
    if (!this.still.matches) actor.t += Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (actor.t >= actor.life.t) this.next();
    this.stage.draw([actor], { body: body * scale, ground: ground * scale, left: w / 2 / body });
    if (!this.still.matches) this.raf = requestAnimationFrame((n) => this.frame(n));
  }

  private next() {
    const { life } = this.actor;
    if (this.glad) {
      this.glad = false;
      this.rests = 0;
      life.happy();
    } else if (++this.rests % 40 === 0) life.look();
    else if (this.rests % 5 === 0) life.blink(0.05).end(0.3);
    else life.end(0.3);
  }
}
