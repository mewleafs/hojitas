/**
 * How a character moves: each move writes keys for a few channels, and the leaves swing after the
 * body on springs. The same moves as `hojita_life.py` in the character workshop, worked out live.
 */
export const REST = { x: 0, z: 0, sq: 1, lean: 0, pitch: 0, yaw: 0, aL: 0, aR: 0, fL: 0, fR: 0, lx: 0, ly: 0, droop: 0, grow: 1, stem: 1 };
export type Channel = keyof typeof REST;
export type Pose = Record<Channel, number>;
type Keys = Partial<Pose>;
const CHANNELS = Object.keys(REST) as Channel[];
/** Seconds of a dance's step. */
export const BEAT = 0.5;

export class Life {
  private keys = Object.fromEntries(CHANNELS.map((c) => [c, [[0, REST[c]]]])) as unknown as Record<Channel, [number, number][]>;
  private faces: [number, string][] = [[0, 'calm']];
  private blinks: number[] = [];
  /** Seconds so far: where the next move begins. */
  t = 0;
  private x: number;

  constructor(x = 0) {
    this.x = x;
    this.keys.x = [[0, x]];
  }

  key(dt: number, v: Keys) {
    for (const c of Object.keys(v) as Channel[]) this.keys[c].push([this.t + dt, v[c]!]);
    return this;
  }
  face(dt: number, f: string) {
    this.faces.push([this.t + dt, f]);
    return this;
  }
  blink(...dts: number[]) {
    for (const d of dts) this.blinks.push(this.t + d);
    return this;
  }
  end(dt: number) {
    for (const c of CHANNELS) this.keys[c].push([this.t + dt, this.keys[c].at(-1)![1]]);
    this.t += dt;
    return this;
  }

  /** Down, up in an arc, down with a squash that dies away; `x` further along. `quick` settles sooner, for a hop with another right after it. */
  hop(dt: number, high = 0.3, long = 0.42, x = 0, soft = 1, quick = false) {
    this.key(dt, { sq: 1, z: 0 }).key(dt + 0.14, { sq: 1 - 0.2 * soft, z: 0 }).key(dt + 0.22, { sq: 1 + 0.14 * soft });
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      this.key(dt + 0.2 + long * u, { z: high * 4 * u * (1 - u), ...(x ? { x: this.x + x * u } : {}) });
    }
    const e = dt + 0.2 + long;
    this.key(e - 0.03, { sq: 1 + 0.08 * soft }).key(e + 0.07, { sq: 1 - 0.19 * soft }).key(e + 0.18, { sq: 1 + 0.07 * soft });
    if (quick) this.key(e + 0.28, { sq: 1 });
    else this.key(e + 0.29, { sq: 1 - 0.03 * soft }).key(e + 0.4, { sq: 1 });
    this.x += x;
    return this;
  }

  /** Hops to `x`, turned the way it goes, and faces the viewer again. */
  hopTo(x: number, stride = 0.62) {
    const way = x - this.x;
    const n = Math.max(1, Math.round(Math.abs(way) / stride));
    const yaw = Math.sign(way) * 34;
    this.key(0, { yaw: 0 }).key(0.16, { yaw });
    for (let i = 0; i < n; i++) {
      this.key(0.1, { aL: 0, aR: 0 }).key(0.36, { aL: 48, aR: 48 }).key(0.66, { aL: 0, aR: 0 });
      this.hop(0, 0.2, 0.34, way / n, 0.7, true);
      this.end(0.82);
    }
    this.key(0, { yaw }).key(0.22, { yaw: 0 });
    return this.end(0.25);
  }
  idle(d = 1.2) {
    return this.blink(0.45).end(d);
  }
  look() {
    this.key(0.1, { lx: 0, ly: 0, yaw: 0, lean: 0 }).key(0.4, { lx: -13, ly: -3, yaw: -9, lean: -4 }).key(1.05, { lx: -13, ly: -3, yaw: -9, lean: -4 }).blink(1.08);
    this.key(1.45, { lx: 13, ly: -7, yaw: 9, lean: 4 }).key(2.05, { lx: 13, ly: -7, yaw: 9, lean: 4 }).blink(2.05).key(2.4, { lx: 0, ly: 0, yaw: 0, lean: 0 });
    return this.end(2.5);
  }
  wave() {
    this.face(0.18, 'content').key(0.08, { aR: 0, lean: 0, sq: 1 }).key(0.38, { aR: 102, lean: -7, sq: 1.03 });
    for (let i = 0; i < 6; i++) this.key(0.58 + 0.19 * i, { aR: i % 2 ? 106 : 76 });
    this.key(1.55, { lean: -7 }).key(1.72, { aR: 92 }).key(2.05, { aR: 0, lean: 0, sq: 1 }).face(1.75, 'calm');
    return this.end(2.15);
  }
  happy() {
    this.face(0.12, 'happy').key(0.05, { aL: 0, aR: 0 }).key(0.3, { aL: 95, aR: 95 }).hop(0.05, 0.34);
    this.key(0.72, { aL: 62, aR: 62 }).key(1.0, { aL: 100, aR: 100 }).hop(1.08, 0.26);
    this.key(1.7, { aL: 60, aR: 60 }).key(2.03, { aL: 78, aR: 78, lean: 6 }).key(2.28, { lean: -5 }).key(2.58, { aL: 0, aR: 0, lean: 0 }).face(2.43, 'calm');
    return this.end(2.68);
  }

  /** Side to side with an arm up, half a second a step (`BEAT`). */
  dance(steps = 8) {
    this.face(0.1, 'happy').key(0, { lean: 0, yaw: 0, aL: 0, aR: 0, sq: 1, z: 0 });
    for (let i = 0; i < steps; i++) {
      const way = i % 2 ? 1 : -1;
      const a = i * BEAT;
      this.key(a + 0.12, { sq: 0.9, z: 0 }).key(a + 0.3, { sq: 1.06, z: 0.06, lean: 15 * way, yaw: 16 * way, aL: way > 0 ? 45 : 108, aR: way > 0 ? 108 : 45 });
      this.key(a + 0.48, { sq: 1, z: 0 });
    }
    const e = steps * BEAT;
    this.key(e, { lean: 15 * (steps % 2 ? -1 : 1), yaw: 16 * (steps % 2 ? -1 : 1) }).key(e + 0.3, { lean: 0, yaw: 0, aL: 0, aR: 0 }).face(e + 0.2, 'calm');
    return this.end(e + BEAT);
  }
  /** Three jumps, each higher. */
  jump() {
    this.face(0.1, 'happy').key(0.05, { aL: 0, aR: 0 });
    let a = 0;
    for (const high of [0.25, 0.4, 0.62]) {
      const long = 0.34 + high * 0.3;
      this.key(a + 0.14, { aL: 20, aR: 20 }).key(a + 0.2 + long / 2, { aL: 105, aR: 105 }).hop(a, high, long, 0, 1, true);
      a += long + 0.5;
    }
    this.key(a, { aL: 20, aR: 20 }).key(a + 0.3, { aL: 0, aR: 0 }).face(a + 0.15, 'calm');
    return this.end(a + 0.35);
  }
  /** Round once in the air, and back the other way. */
  spin() {
    this.face(0.1, 'happy').key(0, { yaw: 0, aL: 0, aR: 0 });
    for (const [a, from, to] of [[0, 0, 360], [1.25, 360, 0]]) {
      this.key(a + 0.14, { yaw: from, aL: 15, aR: 15 }).key(a + 0.35, { aL: 80, aR: 80 }).key(a + 0.86, { yaw: to, aL: 80, aR: 80 }).key(a + 1.1, { aL: 0, aR: 0 });
      this.hop(a, 0.34, 0.6, 0, 1, true);
    }
    return this.face(2.4, 'calm').end(2.5);
  }
  /** Close to whoever is on that side (1: the right), arms round them, swaying; and back. The other one does the same the other way. */
  hug(way: 1 | -1, near = 0.12) {
    const x = this.x;
    const arms = { aL: 58, aR: 58, fL: 0, fR: 0, [way > 0 ? 'aL' : 'aR']: 82 };
    this.face(0.3, 'happy').key(0, { x, yaw: 0, lean: 0, aL: 0, aR: 0, sq: 1 }).key(0.3, { yaw: 26 * way, aL: 85, aR: 85, x }).key(0.75, { x: x + near * way, lean: 9 * way, sq: 0.97, ...arms });
    for (let i = 0; i < 4; i++) this.key(1.15 + i * 0.4, { lean: 9 * way + (i % 2 ? -5 : 5), sq: i % 2 ? 0.96 : 1.03 });
    this.key(2.5, { x: x + near * way, yaw: 26 * way, lean: 9 * way, sq: 1, ...arms }).key(2.95, { x, yaw: 0, lean: 0, aL: 0, aR: 0 }).face(2.8, 'content').face(3.2, 'calm');
    return this.end(3.25);
  }

  at(c: Channel, t: number): number {
    const l = this.keys[c];
    let lo = 0;
    let hi = l.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (l[m][0] <= t) lo = m + 1;
      else hi = m;
    }
    if (lo === 0) return l[0][1];
    if (lo === l.length) return l[lo - 1][1];
    const [a, u] = l[lo - 1];
    const [b, v] = l[lo];
    const q = (t - a) / Math.max(b - a, 1e-6);
    return u + (v - u) * q * q * (3 - 2 * q);
  }
  pose(t: number): Pose {
    return Object.fromEntries(CHANNELS.map((c) => [c, this.at(c, t)])) as Pose;
  }
  faceAt(t: number): string {
    let f = 'calm';
    for (const [at, name] of this.faces) if (at <= t) f = name;
    return f === 'calm' && this.blinks.some((b) => t >= b && t - b < 0.12) ? 'blink' : f;
  }
}

const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
const STEP = 1 / 240;

/** The leaves: a pendulum for the stem (two ways) and one for how far the leaves hang, pushed by how the body moves. */
export class Swing {
  a = 0;
  b = 0;
  c = 0;
  private va = 0;
  private vb = 0;
  private vc = 0;
  private t = 0;

  /** Up to `t` seconds of `life`. A page that was asleep catches up on the last half second only. */
  to(life: Life, t: number) {
    if (t - this.t > 0.5) this.t = t - 0.5;
    const e = 0.012;
    const wa = 2 * Math.PI * 2.1;
    const wb = 2 * Math.PI * 2.7;
    const acc = (f: (t: number) => number, m: number) => clamp((f(this.t - e) - 2 * f(this.t) + f(this.t + e)) / e ** 2, m);
    while (this.t < t) {
      const x = acc((u) => life.at('x', u), 30);
      const z = acc((u) => life.at('z', u) + 0.9 * (life.at('sq', u) - 1), 60);
      const lean = acc((u) => life.at('lean', u), 2500);
      const turn = acc((u) => life.at('yaw', u) * 0.3 + life.at('lx', u), 2500);
      const pitch = acc((u) => life.at('pitch', u), 2500);
      this.va += STEP * (-wa * wa * this.a - 0.32 * wa * this.va - 0.88 * lean - 110 * x);
      this.a = clamp(this.a + STEP * this.va, 34);
      this.vb += STEP * (-wb * wb * this.b - 0.3 * wb * this.vb + 75 * z);
      this.b = clamp(this.b + STEP * this.vb, 34);
      this.vc += STEP * (-wa * wa * this.c - 0.4 * wa * this.vc - 0.6 * pitch - 0.04 * Math.abs(turn));
      this.c = clamp(this.c + STEP * this.vc, 34);
      this.t += STEP;
    }
  }
}

export interface BoneTurn {
  /** Degrees round x, y and z. */
  r?: [number, number, number];
  m?: [number, number, number];
  s?: [number, number, number];
}

/** What a pose does to each bone; `t` is for breathing and wind. */
export function boneTurns(v: Pose, swing: Swing, t: number): Record<string, BoneTurn> {
  const breath = Math.sin((2 * Math.PI * t) / 1.9);
  const wind = Math.sin((2 * Math.PI * t) / 2.6);
  const sq = v.sq * (1 + 0.01 * breath);
  const fat = sq ** -0.62;
  const d = v.droop * 46 + swing.b;
  const g: [number, number, number] = [v.grow, v.grow, v.grow];
  return {
    root: { m: [v.x, 0, v.z], s: [fat, fat, sq], r: [0, 0, v.yaw] },
    head: { r: [v.pitch, v.lean, 0] },
    face: { m: [0, -0.0016 * Math.max(0, v.ly), 0], r: [v.ly * 0.8, 0, v.lx] },
    armL: { r: [0, v.aL + 2 * breath, v.fL] },
    armR: { r: [0, -v.aR - 2 * breath, -v.fR] },
    stalk: { r: [swing.c + 1.5 * wind, swing.a + 2.5 * wind, 0], s: [1, 1, v.stem] },
    leafL: { r: [0, -d - 2.5 * wind, 0], s: g },
    leafR: { r: [0, d - 2.5 * wind, 0], s: g },
  };
}
