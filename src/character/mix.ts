/**
 * Puts a character together from the parts somebody chose. A part is made once, on the first body,
 * and goes along with any other by one of these sums (the workshop's `fit_check.mjs`):
 *   stand  as it is, moved and sized: what grows on the head, what is on the back
 *   lay    keeps its shape seen from the front, its depth follows the skin: eyes and mouth, glasses
 *   wrap   goes round with the skin, the same distance from it: hat, scarf, dots
 *   sit    a part's own way: keeps its shape, as wide and as high as the head asks for: a tall hat,
 *          which `wrap` tears because all that is high above a head is nearest to its one top point
 */
import { unpack, type Kit, type Outline, type PackedMesh, type Part, type Place, type Point } from './kit.ts';
import { fit } from './parts.ts';

export interface Shape {
  position: Float32Array<ArrayBuffer>;
  normal: Int8Array<ArrayBuffer>;
  /** As in the kit, with the row's place in `Mix.rows`. */
  paint: Uint8Array<ArrayBuffer>;
  bones: Uint8Array<ArrayBuffer>;
  weights: Uint8Array<ArrayBuffer>;
  index: Uint16Array<ArrayBuffer>;
}

export interface Mix {
  body: Shape;
  faces: Record<string, Shape>;
  /** Where each of the kit's bones is, at rest. */
  bones: Point[];
  /** The kit's rows of colours it uses. */
  rows: number[];
}

type Move = (x: number, y: number, z: number, out: Point) => void;

/** The value at `x` of a line through (xs, ys); xs rise. */
function on(xs: number[], ys: number[], x: number): number {
  let lo = 0;
  let hi = xs.length - 1;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[hi]) return ys[hi];
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (xs[m] <= x) lo = m;
    else hi = m;
  }
  return ys[lo] + ((ys[hi] - ys[lo]) * (x - xs[lo])) / (xs[hi] - xs[lo] || 1);
}

/** A body's radius and middle by height, from where the skin has turned up. */
function side(o: Outline) {
  const from = o.z.findIndex((z) => z > 0.02);
  let top = 0;
  return { z: o.z.slice(from).map((z) => (top = Math.max(top, z))), r: o.r.slice(from), middle: o.middle.slice(from) };
}

/** How much higher than on the first body `a` a slot's part that goes its own way (`sit`) is on `b`. */
const taller = (a: Part, b: Part, slot: string) => Math.max(0.75, (b.outline!.z.at(-1)! - b.places![slot].at[2]) / (a.outline!.z.at(-1)! - a.places![slot].at[2]));

/** How far what is worn in slot `on` lifts what stands on it: with a hat that goes its own way, to the same place on its top. */
function lifted(a: Part, b: Part, on: string, under?: Part): number {
  if (!under?.lift) return 0;
  const at = b.places![on];
  if (under.way !== 'sit') return under.lift * at.size;
  return at.at[2] + (a.places!.growth.at[2] + under.lift - a.places![on].at[2]) * taller(a, b, on) - b.places!.growth.at[2];
}

/** Moves points of a slot's part from the first body `a` onto `b`. */
export function mover(deep: number, a: Part, b: Part, slot: string, lift: number, way: Place['way'] | 'sit' = b.places![slot].way): Move {
  const A = a.places![slot];
  const B: Place = b.places![slot];
  const k = B.size;
  if (way === 'stand')
    return (x, y, z, out) => {
      out[0] = B.at[0] + k * (x - A.at[0]);
      out[1] = B.at[1] + k * (y - A.at[1]);
      out[2] = B.at[2] + lift + k * (z - A.at[2]);
    };
  const oa = a.outline!;
  const ob = b.outline!;
  const sa = side(oa);
  const sb = side(ob);
  if (way === 'sit') {
    const ra = on(sa.z, sa.r, A.at[2]);
    const rb = on(sb.z, sb.r, B.at[2]);
    const high = taller(a, b, slot);
    return (x, y, z, out) => {
      const r = Math.hypot(x, y / deep);
      const f = r < ra ? rb / ra : (rb + r - ra) / r;
      const h = z - A.at[2];
      out[2] = B.at[2] + (h > 0 ? h * high : h);
      out[0] = on(sb.z, sb.middle, out[2]) + x * f;
      out[1] = y * f;
    };
  }
  if (way === 'lay') {
    const front = (s: typeof sa, x: number, z: number) => -deep * Math.sqrt(Math.max(on(s.z, s.r, z) ** 2 - (x - on(s.z, s.middle, z)) ** 2, 0));
    return (x, y, z, out) => {
      const X = B.at[0] + k * x;
      const Z = B.at[2] + k * (z - A.at[2]);
      out[1] = front(sb, X, Z) + k * (y - front(sa, x, z));
      out[0] = X;
      out[2] = Z;
    };
  }
  const n = oa.r.length;
  const step = oa.along[1];
  return (x, y, z, out) => {
    const w = y / deep;
    const r = Math.hypot(x, w);
    const turn = Math.atan2(w, x);
    let j = 0;
    let near = Infinity;
    for (let q = 0; q < n; q++) {
      const d = (r - oa.r[q]) ** 2 + (z - oa.z[q]) ** 2;
      if (d < near) {
        near = d;
        j = q;
      }
    }
    // Along the skin and away from it, from the nearest of the outline's points.
    const way = Math.max(0, Math.min(oa.along[n - 1], oa.along[j] - (r - oa.r[j]) * oa.nz[j] + (z - oa.z[j]) * oa.nr[j]));
    const g = Math.min(n - 2, Math.floor(way / step));
    const mix = (l: number[]) => l[g] + (l[g + 1] - l[g]) * (way / step - g);
    const away = ((r - mix(oa.r)) * mix(oa.nr) + (z - mix(oa.z)) * mix(oa.nz)) * k;
    const s = way - A.along!;
    const to = Math.max(0, Math.min(ob.along[ob.along.length - 1], B.along! + s * (s > 0 ? B.up! : B.down!)));
    const Z = on(ob.along, ob.z, to) + away * on(ob.along, ob.nz, to);
    const R = Math.max(0, on(ob.along, ob.r, to) + away * on(ob.along, ob.nr, to));
    out[0] = on(sb.z, sb.middle, Z) + R * Math.cos(turn);
    out[1] = R * Math.sin(turn) * deep;
    out[2] = Z;
  };
}

/** A mesh of the kit as numbers. */
export function open(m: PackedMesh): Shape {
  const q = new Uint16Array(unpack(m.position).buffer);
  const position = Float32Array.from(q, (v, i) => m.box.min[i % 3] + (v / 65535) * m.box.size[i % 3]);
  return { position, normal: new Int8Array(unpack(m.normal).buffer), paint: unpack(m.paint), bones: unpack(m.bones), weights: unpack(m.weights), index: new Uint16Array(unpack(m.index).buffer) };
}

/** How far to each side a normal is worked out from. */
const NEAR = 0.004;

/** The same shape on another body, its normals turned with the skin. */
function moved(s: Shape, move: Move, turns: boolean): Shape {
  const position = new Float32Array(s.position.length);
  const normal = new Int8Array(s.normal);
  const p: Point = [0, 0, 0];
  const ends: Point[] = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = [s.position[i], s.position[i + 1], s.position[i + 2]];
    move(x, y, z, p);
    position.set(p, i);
    if (!turns) continue;
    // Two directions along the surface, moved too: what stands on both is the new normal.
    const [a, b, c] = [s.normal[i] / 127, s.normal[i + 1] / 127, s.normal[i + 2] / 127];
    const f = Math.abs(c) < 0.8 ? 1 / Math.hypot(a, b) : 1 / Math.hypot(b, c);
    const [ux, uy, uz] = Math.abs(c) < 0.8 ? [-b * f, a * f, 0] : [0, -c * f, b * f];
    const [vx, vy, vz] = [b * uz - c * uy, c * ux - a * uz, a * uy - b * ux];
    [[ux, uy, uz], [vx, vy, vz]].forEach(([dx, dy, dz], j) => {
      move(x + dx * NEAR, y + dy * NEAR, z + dz * NEAR, ends[j * 2]);
      move(x - dx * NEAR, y - dy * NEAR, z - dz * NEAR, ends[j * 2 + 1]);
    });
    const [u, v] = [0, 2].map((j) => ends[j].map((e, k) => e - ends[j + 1][k]));
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const long = Math.hypot(n[0], n[1], n[2]);
    if (long > 1e-9) for (let k = 0; k < 3; k++) normal[i + k] = Math.round((n[k] / long) * 127);
  }
  return { ...s, position, normal };
}

function join(list: Shape[]): Shape {
  const total = (f: (s: Shape) => number) => list.reduce((n, s) => n + f(s), 0);
  const points = total((s) => s.position.length / 3);
  if (points > 65535) throw new Error('too many points');
  const out: Shape = { position: new Float32Array(points * 3), normal: new Int8Array(points * 3), paint: new Uint8Array(points * 4), bones: new Uint8Array(points * 4), weights: new Uint8Array(points * 4), index: new Uint16Array(total((s) => s.index.length)) };
  let at = 0;
  let first = 0;
  for (const s of list) {
    out.position.set(s.position, at * 3);
    out.normal.set(s.normal, at * 3);
    out.paint.set(s.paint, at * 4);
    out.bones.set(s.bones, at * 4);
    out.weights.set(s.weights, at * 4);
    for (let i = 0; i < s.index.length; i++) out.index[first + i] = s.index[i] + at;
    at += s.position.length / 3;
    first += s.index.length;
  }
  return out;
}

/** Which geometry a choice has: colours alone don't change it. */
export const shapeOf = (kit: Kit, choice: readonly number[]): string => fit(kit, choice).map((n, i) => (kit.slots[i].options.some((o) => o.part) ? n : 0)).join();

/** The character of a choice. `mesh` gives the kit's meshes as numbers (they are asked for again and again). */
export function mix(kit: Kit, choice: readonly number[], mesh: (i: number) => Shape = (i) => open(kit.meshes[i])): Mix {
  const worn = new Map<string, Part>();
  fit(kit, choice).forEach((n, i) => {
    const part = kit.slots[i].options[n].part;
    if (part) worn.set(kit.slots[i].id, part);
  });
  for (const part of [...worn.values()]) for (const id of part.no ?? []) worn.delete(id);
  const bodySlot = kit.slots.find((s) => s.options[0].part?.outline)!;
  const first = bodySlot.options[0].part!;
  const body = worn.get(bodySlot.id) ?? first;

  const bones = kit.bones.map((b) => [...(body.at?.[b.name] ?? b.at)] as Point);
  const rows: number[] = [];
  const own: Shape[] = [];
  const faces: Record<string, Shape> = {};
  for (const slot of kit.slots) {
    const part = worn.get(slot.id);
    if (!part) continue;
    const under = slot.on ? worn.get(slot.on) : undefined;
    const lift = slot.on ? lifted(first, body, slot.on, under) : 0;
    const place = part === body ? undefined : body.places![slot.id];
    const move = place && (body !== first || lift) ? mover(kit.deep, first, body, slot.id, lift, part.way) : null;
    const made = (i: number): Shape => {
      const s = mesh(i);
      const paint = s.paint.slice();
      for (let p = 0; p < paint.length; p += 4) {
        let row = rows.indexOf(paint[p]);
        if (row < 0) row = rows.push(paint[p]) - 1;
        paint[p] = row;
      }
      return { ...(move ? moved(s, move, place!.way !== 'stand') : s), paint };
    };
    if (part.mesh !== undefined) own.push(made(part.mesh));
    for (const [name, i] of Object.entries(part.faces ?? {})) faces[name] = made(i);
    if (part !== body)
      for (const [name, at] of Object.entries(part.at ?? {})) {
        const i = kit.bones.findIndex((b) => b.name === name);
        if (i < 0) continue;
        if (move) move(at[0], at[1], at[2], bones[i]);
        else bones[i] = [...at];
      }
  }
  return { body: join(own), faces, bones, rows };
}
