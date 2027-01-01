/**
 * Makes `public/hojita.kit.json` from the parts the character workshop exports (`pets.py pieces`
 * there writes them to output/other/mewleafs/pets/parts, one file each, and slots.json), with far
 * fewer triangles. Reads only that folder.
 *     node scripts/make-kit.ts [folder] [out.json]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';
import { SLOTS, TRACKS } from './slots.ts';
import type { Kit, Outline, PackedMesh, Part, Place, Point, Row, Slot, Tint } from '../src/character/kit.ts';

interface Mesh { name: string; face: string; line: boolean; edge: number; v: number[]; n: number[]; t: number[]; uv: number[]; bones: number[]; weights: number[] }
interface Piece {
  line: number;
  shadeAt: number;
  shade: Point;
  ink: Point;
  rows: number[];
  areas: { area: string; color?: number[]; mix?: number }[];
  bones: { name: string; parent: string; at: number[] }[];
  meshes: Mesh[];
}
interface Slots {
  deep: number;
  bodies: Record<string, Outline>;
  parts: Record<string, Record<string, { no: string[]; lift: number; way?: 'sit' }>>;
  points: Record<string, Record<string, Place>>;
}

const root = resolve(import.meta.dirname, '..');
const from = process.argv[2] ?? resolve(root, '../character-workshop/output/other/mewleafs/pets/parts');
const to = process.argv[3] ?? resolve(root, 'public/hojita.kit.json');
const read = <T>(name: string): T => JSON.parse(readFileSync(resolve(from, `${name}.json`), 'utf8'));
const info = read<Slots>('slots');

/** Triangles to aim for in each mesh, and how far a surface may move (of the mesh's size). From the workshop's docs/pets.md, with more for the large curves: on the page it is seen three times as large as on stream. */
const AIM: Record<string, [number, number]> = {
  body: [1800, 0.002], feet: [300, 0.006], armL: [280, 0.005], armR: [280, 0.005], stalk: [160, 0.008], leaf: [400, 0.004], petal: [500, 0.01], heart: [80, 0.02], twig: [50, 0.02], bud: [90, 0.02],
  clover: [900, 0.006], maple: [300, 0.008], curl: [560, 0.006], leaflet: [70, 0.02], closed: [220, 0.012], sepal: [50, 0.02],
  acorn: [800, 0.005], glasses: [600, 0.006], scarf: [520, 0.01], 'scarf end': [170, 0.01], knot: [70, 0.02], wing: [210, 0.01], 'wing low': [110, 0.02], pattern: [600, 0.008], blush: [60, 0.02],
  holly: [260, 0.008], berries: [300, 0.01], ears: [320, 0.008], 'ear inside': [90, 0.015], vine: [160, 0.02], flower: [720, 0.004], 'flower two': [720, 0.004], 'flower heart': [440, 0.01], crown: [560, 0.006], gems: [170, 0.02], cap: [800, 0.005], gills: [130, 0.01],
  nightcap: [800, 0.005], bobble: [120, 0.01], hem: [260, 0.01], beanie: [600, 0.006], fold: [260, 0.01], 'heart glasses': [360, 0.006], shades: [260, 0.006], freckles: [100, 0.02], moustache: [260, 0.008], plaster: [260, 0.008], nose: [140, 0.01], 'nose shine': [20, 0.05],
  sweetheart: [360, 0.006], wig: [1400, 0.012], 'rainbow line': [170, 0.004], rainbow: [420, 0.0022], cloud: [280, 0.016], straw: [420, 0.01], ribbon: [160, 0.015], 'ribbon top': [100, 0.015], pumpkin: [900, 0.008], 'pumpkin top': [120, 0.015],
  'cake plate': [140, 0.015], cake: [460, 0.008], cream: [380, 0.012], candle: [100, 0.02], flame: [50, 0.02], 'party hat': [420, 0.012], puff: [180, 0.018], frill: [520, 0.014], float: [480, 0.012], duck: [220, 0.01], 'duck beak': [50, 0.02], 'duck eyes': [40, 0.03],
  squirrel: [420, 0.006], 'muff band': [180, 0.008], muffs: [720, 0.005], nest: [700, 0.035], bird: [260, 0.01], 'bird beak': [30, 0.03], 'bird eyes': [40, 0.03], spark: [420, 0.01], 'spark dots': [260, 0.008], 'spark star': [110, 0.02], beard: [360, 0.01], 'beard top': [120, 0.012], ruff: [440, 0.016], 'ruff low': [440, 0.016],
  'bow band': [140, 0.02], bow: [320, 0.008], 'bow knot': [80, 0.015], collar: [200, 0.015], bell: [320, 0.01], 'collar leaf': [700, 0.008], 'collar band': [180, 0.015], butterfly: [360, 0.006], 'butterfly low': [280, 0.008], tail: [260, 0.008], belly: [240, 0.006],
  apple: [300, 0.008], cactus: [900, 0.008], thorns: [135, 0.02], 'cactus groove': [420, 0.008], 'cactus flower': [520, 0.012], string: [200, 0.012], coin: [150, 0.02], 'coin star': [90, 0.02], button: [140, 0.02], 'button holes': [80, 0.03], gem: [60, 0.02], 'gem top': [30, 0.03], spoon: [100, 0.02], 'spoon handle': [60, 0.03], 'spoon bowl': [60, 0.03], glint: [40, 0.03],
  glider: [420, 0.005], 'glider wood': [320, 0.008], robot: [300, 0.008], 'robot face': [140, 0.012], 'robot eyes': [60, 0.03], 'robot metal': [240, 0.012], propeller: [120, 0.012], 'robot light': [120, 0.02],
  marker: [420, 0.005], 'marker ear': [160, 0.01], 'marker ear inside': [90, 0.015], 'marker vein': [420, 0.006], 'marker leaf': [180, 0.008], 'marker spark': [150, 0.015],
};
/** Leaves, petals and wings: thinner than what their outline is moved to the front by (`stage.ts`). */
const THIN = new Set(['leaf', 'petal', 'clover', 'maple', 'leaflet', 'sepal', 'holly', 'wing', 'wing low', 'butterfly', 'butterfly low', 'collar leaf', 'flower', 'flower two', 'flower heart', 'vine', 'sweetheart', 'spark', 'spark star', 'ruff', 'ruff low', 'rainbow', 'rainbow line', 'cactus flower', 'glider', 'propeller', 'marker spark', 'marker leaf', 'marker ear', 'marker ear inside', 'coin', 'button', 'gem', 'spoon', 'spoon handle']);
const FACE: [number, number] = [420, 0.01];
/** The feelings `life.ts` shows; the workshop has more. */
const FACES = ['calm', 'blink', 'content', 'happy'];

// The workshop's files are in Unity's axes; the kit is in Blender's.
const blender = (a: number[]) => {
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i += 3) {
    out[i] = -a[i];
    out[i + 1] = -a[i + 2];
    out[i + 2] = a[i + 1];
  }
  return out;
};
const short = (x: number) => +x.toFixed(4) || 0;
const point = (a: ArrayLike<number>) => Array.from(a, short) as Point;
const hex = (c: number[]) => '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
const b64 = (a: ArrayBufferView) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');

await MeshoptSimplifier.ready;
const paints: Row[] = [];
const meshes: PackedMesh[] = [];
/** The colours the parts were made with: the first ones a viewer can choose. */
let bases: Kit['colors'] | null = null;

const same = (a: string, b: string) => [1, 3, 5].every((k) => Math.abs(parseInt(a.slice(k, k + 2), 16) - parseInt(b.slice(k, k + 2), 16)) <= 1);
const mixed = (a: string, b: string, u: number) => hex([1, 3, 5].map((k) => parseInt(a.slice(k, k + 2), 16) * (1 - u) + parseInt(b.slice(k, k + 2), 16) * u));
/** Colours the workshop makes from the viewer's: they must change with it. */
const MADE: Record<string, Exclude<Tint, string>[]> = {
  body: [{ of: 'body', with: 'body', mix: 0 }],
  limbs: [{ of: 'limbs', with: 'limbs', mix: 0 }],
  growth: [{ of: 'limbs', with: 'limbs', mix: 0 }, { of: 'limbs', with: '#1d3a2a', mix: 0.16 }],
  pattern: [{ of: 'body', with: 'limbs', mix: 0.8 }],
};
function rowOf(p: Piece, i: number): number {
  const { area, color, mix } = p.areas[i];
  const colors = [0, 3].map((o): Tint => {
    if (color) return { of: 'body', with: hex(color), mix: mix! };
    const c = hex(p.rows.slice(i * 6 + o, i * 6 + o + 3));
    if (!MADE[area]) return c;
    const made = MADE[area].find((t) => same(c, mixed(bases![t.of], t.with === 'limbs' ? bases!.limbs : t.with === 'body' ? bases!.body : t.with, t.mix)));
    if (!made) throw new Error(`${area} is ${c}: which of the viewer's colours is that made from?`);
    return made;
  }) as Row['colors'];
  const row = { area, colors };
  const at = paints.findIndex((x) => JSON.stringify(x) === JSON.stringify(row));
  return at < 0 ? paints.push(row) - 1 : at;
}

const triangles: Record<string, number> = {};
const kindOf = (m: Mesh) => m.name.split('.')[0].replace(/^hojita /, '').trim();
/** Meshes with fewer triangles, as one of the kit's; the same one is kept once. */
function pack(p: Piece, list: Mesh[], label: string): number {
  const cut = list.map((m) => {
    const kind = kindOf(m);
    if (!m.face && !AIM[kind]) throw new Error(`how many triangles for ${label}: ${kind}?`);
    const v = blender(m.v);
    const n = blender(m.n);
    const count = v.length / 3;
    // Normals and the place between two colours count too, so shading and drawn edges keep their shape.
    const attrs = new Float32Array(count * 5);
    for (let i = 0; i < count; i++) attrs.set([n[i * 3], n[i * 3 + 1], n[i * 3 + 2], m.uv[i * 2], m.uv[i * 2 + 1]], i * 5);
    const [aim, error] = m.face ? FACE : AIM[kind];
    const [index] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(m.t), v, 3, attrs, 5, [0.15, 0.15, 0.15, 1, 1], null, Math.min(aim * 3, m.t.length), error);
    triangles[label] = (triangles[label] ?? 0) + index.length / 3;
    return { m, v, n, index };
  });
  const position: number[] = [];
  const normal: number[] = [];
  const paint: number[] = [];
  const bones: number[] = [];
  const weights: number[] = [];
  const index: number[] = [];
  for (const { m, v, n, index: tri } of cut) {
    const at = new Map<number, number>();
    for (const i of tri) {
      let k = at.get(i);
      if (k === undefined) {
        k = position.length / 3;
        at.set(i, k);
        position.push(...v.slice(i * 3, i * 3 + 3));
        const out = n.slice(i * 3, i * 3 + 3);
        // A point of no triangle has none: to the front.
        if (Math.hypot(...out) < 0.5) out.set([0, -1, 0]);
        normal.push(...Array.from(out, (x) => Math.round((x / Math.hypot(...out)) * 127)));
        paint.push(rowOf(p, Math.round(m.uv[i * 2 + 1])), Math.round(m.uv[i * 2] * 255), Math.round(m.edge * 255), THIN.has(kindOf(m)) ? 255 : 0);
        const w = m.weights.slice(i * 4, i * 4 + 4).map((x) => Math.round(x * 255));
        w[0] += 255 - w.reduce((a, b) => a + b, 0);
        bones.push(...m.bones.slice(i * 4, i * 4 + 4));
        weights.push(...w);
      }
      index.push(k);
    }
  }
  const min = [0, 1, 2].map((a) => position.reduce((q, x, i) => (i % 3 === a ? Math.min(q, x) : q), Infinity)) as Point;
  const size = [0, 1, 2].map((a) => position.reduce((q, x, i) => (i % 3 === a ? Math.max(q, x) : q), -Infinity) - min[a] || 1) as Point;
  const made: PackedMesh = {
    count: position.length / 3,
    box: { min, size },
    position: b64(Uint16Array.from(position, (x, i) => Math.round(((x - min[i % 3]) / size[i % 3]) * 65535))),
    normal: b64(new Int8Array(normal)),
    paint: b64(new Uint8Array(paint)),
    bones: b64(new Uint8Array(bones)),
    weights: b64(new Uint8Array(weights)),
    index: b64(new Uint16Array(index)),
  };
  const there = meshes.findIndex((x) => JSON.stringify(x) === JSON.stringify(made));
  return there < 0 ? meshes.push(made) - 1 : there;
}

const boneAt = (p: Piece, names: string[]) => Object.fromEntries(names.map((n) => [n, point(blender(p.bones.find((b) => b.name === n)!.at))]));
function partOf(slot: string, id: string): Part {
  const p = read<Piece>(`${slot} ${id}`);
  const out: Part = {};
  const own = p.meshes.filter((m) => !m.face);
  if (own.length) out.mesh = pack(p, own, `${slot} ${id}`);
  const faces = p.meshes.filter((m) => FACES.includes(m.face));
  if (faces.length) out.faces = Object.fromEntries(faces.map((m) => [m.face, pack(p, [m], `face ${id} ${m.face}`)]));
  if (slot === 'growth') out.at = boneAt(p, ['stalk', 'leafL', 'leafR']);
  if (slot === 'body') {
    const o = info.bodies[id];
    out.at = boneAt(p, ['root', 'head', 'face', 'armL', 'armR']);
    out.outline = Object.fromEntries((['along', 'r', 'z', 'nr', 'nz', 'middle'] as const).map((k) => [k, o[k].map((x) => +x.toFixed(5) || 0)])) as unknown as Outline;
    out.places = Object.fromEntries(
      Object.entries(info.points[id]).map(([s, { way, size, at, along, up, down }]) => [s, { way, size, at: at.map((x) => +x.toFixed(5) || 0) as Point, ...(way === 'wrap' ? { along, up, down } : {}) }]),
    );
  } else {
    const { no, lift, way } = info.parts[slot][id];
    if (way) out.way = way;
    if (lift) out.lift = lift;
    if (no.length) out.no = no;
  }
  return out;
}

const first = read<Piece>(`body ${SLOTS.find((s) => s.id === 'body')!.options[0].id}`);
const baseOf = (area: string) => hex(first.rows.slice(first.areas.findIndex((a) => a.area === area) * 6).slice(0, 3));
bases = { body: baseOf('body'), limbs: baseOf('limbs') };
const slots: Slot[] = SLOTS.map((s) => ({
  id: s.id,
  name: s.name,
  ...(s.on ? { on: s.on } : {}),
  options: [...(s.nothing ? [{ id: 'none', name: 'Nada' }] : []), ...s.options.map((o) => (s.id === 'color' ? o : { ...o, part: partOf(s.id, o.id) }))],
}));
const kit: Kit = {
  format: 'character-kit',
  version: 1,
  line: first.line,
  ink: point(first.ink),
  shade: point(first.shade),
  shadeAt: first.shadeAt,
  deep: info.deep,
  bones: first.bones.map((b) => ({ name: b.name, parent: b.parent, at: point(blender(b.at)) })),
  colors: bases,
  paints,
  meshes,
  slots,
  tracks: TRACKS,
  command: 'hojita',
  page: 'https://hojitas.mewleafs.com/',
};
const text = JSON.stringify(kit);
writeFileSync(to, text);
for (const [k, n] of Object.entries(triangles)) if (!k.startsWith('face ') || k.split(' ').length < 3) console.log(k.padEnd(18), n);
const missing = Object.entries({ body: info.bodies, ...info.parts }).flatMap(([s, l]) => Object.keys(l).filter((id) => !SLOTS.find((x) => x.id === s)?.options.some((o) => o.id === id)).map((id) => `${s} ${id}`));
if (missing.length) console.log('in the workshop and not in slots.ts:', missing.join(', '));
console.log(`${meshes.length} meshes, ${paints.length} rows of colours, ${(text.length / 1024).toFixed(0)} KB`);
