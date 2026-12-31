/** A Hojita of any choice on the cursors. Its face is the one they chose, in every act. */
import { basesOf, fit, Life, Swing, type Stage } from '../character/index.ts';
import { Drawn, SIDE } from './cut.ts';
import type { Act } from './draw.ts';

/** Seconds of an act, once through. */
const LONG = 2;
/** Beside an arrow only their upper part is seen: arms inside the body, so that the face is as large as it can be. */
const HOLD = { aL: -38, aR: -38 };
type Keys = Parameters<Life['key']>[1];
/** From one to the other and back, `n` times in an act. */
const between = (from: Keys, to: Keys, n = 2) => (life: Life) => {
  for (let i = 0; i < n; i++) life.key((i * LONG) / n, from).key(((i + 0.5) * LONG) / n, to);
  life.key(LONG - 0.001, from);
};
/** One act, written once through: it ends as it begins. */
const ACTS: Record<Act, (life: Life) => void> = {
  // The arrow's: a look to the side and a blink, over in half the time.
  rest: (life) => life.key(0, { ...HOLD, lean: 0, sq: 1 }).key(0.35, { lean: -9, sq: 1.03 }).key(0.8, { lean: 6, sq: 0.98 }).key(1.15, { lean: 0, sq: 1 }).blink(0.5),
  wonder: between({ ...HOLD, lean: 13 }, { ...HOLD, lean: -9 }, 1),
  sway: (life) => {
    life.key(0, { ...HOLD, lean: 0, sq: 0.94 });
    for (let n = 0; n < 4; n++) life.key(n * 0.5, { lean: 0, sq: 0.94 }).key(n * 0.5 + 0.25, { lean: n % 2 ? 15 : -15, sq: 1.04 });
    life.key(LONG - 0.001, { lean: 0, sq: 0.94 });
  },
  turn: (life) => {
    life.key(0, { yaw: 0, aL: 0, aR: 0 }).key(0.2, { yaw: 0, aL: 20, aR: 20 }).key(0.45, { aL: 85, aR: 85 }).key(0.85, { yaw: 360, aL: 85, aR: 85 }).key(1.15, { aL: 0, aR: 0 });
    life.hop(0, 0.3, 0.6).key(LONG - 0.002, { yaw: 360 }).key(LONG - 0.001, { yaw: 0 });
  },
  cheer: between({ aL: 72, aR: 72, sq: 0.95 }, { aL: 104, aR: 104, sq: 1.06 }, 4),
  refuse: between({ ...HOLD, yaw: -32 }, { ...HOLD, yaw: 32 }, 3),
  tall: between({ aL: 112, aR: 112, sq: 1.06 }, { aL: 118, aR: 118, sq: 1.26 }),
  flat: between({ aL: 66, aR: 66, sq: 0.84 }, { aL: 74, aR: 74, sq: 0.68 }),
  leanL: between({ aL: 60, aR: 105, lean: -14 }, { aL: 66, aR: 112, lean: -26 }),
  leanR: between({ aL: 105, aR: 60, lean: 14 }, { aL: 112, aR: 66, lean: 26 }),
  spread: between({ aL: 70, aR: 70, sq: 0.97 }, { aL: 96, aR: 96, sq: 1.03 }),
  greet: between({ aL: 0, aR: 78, lean: -7 }, { aL: 0, aR: 112, lean: -7 }, 4),
};
/** On the canvas: a body, and the ground, with room round them. */
const BODY = 470;
const GROUND = 180;
/** So far under the middle of the face the near picture ends, in body heights. */
const UNDER = 0.17;

/** The act a few times over, so that the leaves already swing as they will at the end of it. */
function moving(act: Act) {
  const life = new Life(0);
  for (let i = 0; i < 3; i++) {
    ACTS[act](life);
    life.end(LONG);
  }
  return life;
}

export class HojitaFigure extends Drawn {
  private stage: Stage;
  private choice: readonly number[];
  private lives = new Map<Act, Life>();
  /** Where the near picture ends, in body heights over the ground. */
  private chest: number;
  readonly colors: { light: string; dark: string };

  constructor(stage: Stage, choice: readonly number[]) {
    super();
    this.stage = stage;
    this.choice = choice;
    const { kit } = stage;
    const at = kit.slots.findIndex((s) => s.options[0].part?.outline);
    this.chest = kit.slots[at].options[fit(kit, choice)[at]].part!.places!.face.at[2] - UNDER;
    const { body, limbs } = basesOf(kit, choice);
    this.colors = { light: body, dark: limbs };
  }

  protected paint(c: CanvasRenderingContext2D, act: Act, u: number, near: boolean) {
    let life = this.lives.get(act);
    if (!life) this.lives.set(act, (life = moving(act)));
    const swing = new Swing();
    const t = LONG * (2 + u);
    // From its beginning: a swing catches up on half a second at most.
    for (let s = 0; s < t; s += 0.4) swing.to(life, s);
    const { canvas } = this.stage;
    if (canvas.width !== SIDE || canvas.height !== SIDE) canvas.width = canvas.height = SIDE;
    this.stage.draw([{ life, swing, t, choice: this.choice }], { body: BODY, ground: GROUND, left: SIDE / 2 / BODY });
    c.drawImage(canvas, 0, 0);
    if (near) c.clearRect(0, SIDE - GROUND - BODY * this.chest, SIDE, SIDE);
  }
}
