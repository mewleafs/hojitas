/**
 * Makes `public/hojita.kit.json` from a Hojita as the character workshop exports it
 * (`pets.py prop hojita` there writes output/other/mewleafs/pets/warudo/hojita.json), with far
 * fewer triangles. Reads only that file.
 *     node scripts/make-kit.ts [hojita.json] [out.json]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';
import type { Kit, PackedMesh, PaintRow } from '../src/character/kit.ts';

interface Source {
  line: number;
  shadeAt: number;
  shade: [number, number, number];
  ink: [number, number, number];
  rows: number[];
  bones: { name: string; parent: string; at: number[] }[];
  meshes: { name: string; face: string; line: boolean; v: number[]; n: number[]; t: number[]; uv: number[]; bones: number[]; weights: number[] }[];
}

const root = resolve(import.meta.dirname, '..');
const from = process.argv[2] ?? resolve(root, '../character-workshop/output/other/mewleafs/pets/warudo/hojita.json');
const to = process.argv[3] ?? resolve(root, 'public/hojita.kit.json');
const src: Source = JSON.parse(readFileSync(from, 'utf8'));

/** Triangles to aim for in each part, and how far a surface may move (of the part's size). */
const AIM: Record<string, [number, number]> = { body: [2600, 0.004], feet: [420, 0.01], armL: [360, 0.01], armR: [360, 0.01], stalk: [260, 0.01], leaf: [640, 0.006] };
const FACE: [number, number] = [420, 0.01];

// The workshop's file is in Unity's axes; the kit is in Blender's.
const blender = (a: number[]) => {
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i += 3) {
    out[i] = -a[i];
    out[i + 1] = -a[i + 2];
    out[i + 2] = a[i + 1];
  }
  return out;
};
const hex = (c: number[]) => '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
const b64 = (a: ArrayBufferView) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');

await MeshoptSimplifier.ready;
const rowCount = src.rows.length / 6;
const roles: PaintRow['role'][] = Array.from({ length: rowCount }, () => 'face');

interface Part { face: string; line: boolean; v: Float32Array; n: Float32Array; uv: number[]; bones: number[]; weights: number[]; index: Uint32Array }
let before = 0;
const parts: Part[] = src.meshes.map((m) => {
  const v = blender(m.v);
  const n = blender(m.n);
  const kind = m.name.split('.')[0].split(' ').at(-1)!;
  const count = v.length / 3;
  const row = (i: number) => Math.min(rowCount - 1, Math.round(m.uv[i * 2 + 1]));
  if (!m.face && kind !== 'blush') for (let i = 0; i < count; i++) roles[row(i)] = kind === 'body' ? 'body' : 'limb';
  // Normals and the place between two colours count too, so shading and drawn edges keep their shape.
  const attrs = new Float32Array(count * 5);
  for (let i = 0; i < count; i++) attrs.set([n[i * 3], n[i * 3 + 1], n[i * 3 + 2], m.uv[i * 2], m.uv[i * 2 + 1]], i * 5);
  const [aim, error] = AIM[kind] ?? FACE;
  const [index] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(m.t), v, 3, attrs, 5, [0.15, 0.15, 0.15, 1, 1], null, Math.min(aim * 3, m.t.length), error);
  if (!m.face) before += m.t.length / 3;
  console.log(`${m.name.padEnd(18)} ${String(m.t.length / 3).padStart(6)} -> ${index.length / 3}`);
  return { face: m.face, line: m.line, v, n, uv: m.uv, bones: m.bones, weights: m.weights, index };
});

const min = [0, 1, 2].map((a) => Math.min(...parts.map((p) => p.v.reduce((q, x, i) => (i % 3 === a ? Math.min(q, x) : q), Infinity))));
const max = [0, 1, 2].map((a) => Math.max(...parts.map((p) => p.v.reduce((q, x, i) => (i % 3 === a ? Math.max(q, x) : q), -Infinity))));
const size = max.map((x, a) => x - min[a]);

/** Puts parts together and leaves out the points no triangle uses. */
function pack(face: string, list: Part[]): PackedMesh {
  const position: number[] = [];
  const normal: number[] = [];
  const paint: number[] = [];
  const bones: number[] = [];
  const weights: number[] = [];
  const index: number[] = [];
  for (const p of list) {
    const at = new Map<number, number>();
    for (const i of p.index) {
      let k = at.get(i);
      if (k === undefined) {
        k = position.length / 3;
        at.set(i, k);
        for (let a = 0; a < 3; a++) position.push(Math.round(((p.v[i * 3 + a] - min[a]) / size[a]) * 65535));
        for (let a = 0; a < 3; a++) normal.push(Math.round(Math.max(-1, Math.min(1, p.n[i * 3 + a])) * 127));
        paint.push(Math.round(p.uv[i * 2 + 1]), Math.round(p.uv[i * 2] * 255), p.line ? 255 : 0, 0);
        const w = p.weights.slice(i * 4, i * 4 + 4).map((x) => Math.round(x * 255));
        w[0] += 255 - w.reduce((a, b) => a + b, 0);
        bones.push(...p.bones.slice(i * 4, i * 4 + 4));
        weights.push(...w);
      }
      index.push(k);
    }
  }
  const count = position.length / 3;
  if (count > 65535) throw new Error('too many points for one mesh');
  return { face, count, position: b64(new Uint16Array(position)), normal: b64(new Int8Array(normal)), paint: b64(new Uint8Array(paint)), bones: b64(new Uint8Array(bones)), weights: b64(new Uint8Array(weights)), index: b64(new Uint16Array(index)) };
}

const faces = parts.filter((p) => p.face);
const body = parts.filter((p) => !p.face);
const paints: PaintRow[] = roles.map((role, i) => ({ role, colors: [hex(src.rows.slice(i * 6, i * 6 + 3)), hex(src.rows.slice(i * 6 + 3, i * 6 + 6))] }));
const kit: Kit = {
  format: 'character-kit',
  version: 0,
  box: { min: min as Kit['box']['min'], size: size as Kit['box']['size'] },
  line: src.line,
  ink: src.ink,
  shade: src.shade,
  shadeAt: src.shadeAt,
  bones: src.bones.map((b) => ({ name: b.name, parent: b.parent, at: [...blender(b.at)] as [number, number, number] })),
  paints,
  meshes: [pack('', body), ...faces.map((f) => pack(f.face, [f]))],
};
const text = JSON.stringify(kit);
writeFileSync(to, text);
console.log(`body ${before} -> ${body.reduce((n, p) => n + p.index.length / 3, 0)} triangles; ${(text.length / 1024).toFixed(0)} KB; paints`, JSON.stringify(paints));
