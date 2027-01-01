import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readKit, unpack } from '../src/character/kit.ts';
import { mix, mover, open } from '../src/character/mix.ts';
import { boneTurns, Life, REST, Swing } from '../src/character/life.ts';

const kit = readKit(JSON.parse(readFileSync(new URL('../public/hojita.kit.json', import.meta.url), 'utf8')))!;

test('the kit is whole: points, triangles and colours fit together', () => {
  assert.ok(kit);
  for (const m of kit.meshes) {
    const index = new Uint16Array(unpack(m.index).buffer);
    assert.equal(index.length % 3, 0);
    assert.ok(Math.max(...index) < m.count);
    assert.equal(unpack(m.position).length, m.count * 6);
    const paint = unpack(m.paint);
    const weights = unpack(m.weights);
    const bones = unpack(m.bones);
    for (let i = 0; i < m.count; i++) {
      assert.ok(paint[i * 4] < kit.paints.length);
      assert.equal(weights[i * 4] + weights[i * 4 + 1] + weights[i * 4 + 2] + weights[i * 4 + 3], 255);
      assert.ok(Math.max(...bones.slice(i * 4, i * 4 + 4)) < kit.bones.length);
    }
  }
});

test('every mix fits: whole, light enough for ten at once, and with every face a move uses', () => {
  const life = new Life().wave().look().happy().dance().jump().spin().hug(1).idle();
  const faces = new Set<string>();
  for (let t = 0; t < life.t; t += 0.02) faces.add(life.faceAt(t));
  // Each option by itself on each body, and the heaviest of every slot at once.
  const bodies = kit.slots.findIndex((s) => s.id === 'body');
  const weigh = (c: number[]) => mix(kit, c).body.index.length / 3;
  const all = kit.slots.map((s, i) => s.options.reduce((most, _, n) => (weigh(kit.slots.map((__, j) => (j === i ? n : 0))) > weigh(kit.slots.map((__, j) => (j === i ? most : 0))) ? n : most), 0));
  for (let b = 0; b < kit.slots[bodies].options.length; b++) {
    const on = (c: number[]) => c.map((n, i) => (i === bodies ? b : n));
    for (const c of [on(all), ...kit.slots.flatMap((s, i) => s.options.map((_, n) => on(kit.slots.map((__, j) => (j === i ? n : 0)))))]) {
      const m = mix(kit, c);
      assert.ok(m.body.index.length / 3 < 12000, String(c));
      assert.ok(m.rows.length <= 64);
      for (const f of faces) assert.ok(m.faces[f], f);
      for (const s of [m.body, ...Object.values(m.faces)]) {
        assert.ok(s.position.every((v) => Number.isFinite(v) && Math.abs(v) < 2), String(c));
        assert.ok(s.index.every((i) => i < s.position.length / 3));
        for (let i = 0; i < s.normal.length; i += 3) assert.ok(Math.abs(Math.hypot(s.normal[i], s.normal[i + 1], s.normal[i + 2]) - 127) < 3, 'normals are one long');
      }
    }
  }
});

test('a hat lifts what grows, and a part on the first body stays where it was made', () => {
  const at = (id: string, n: number) => kit.slots.map((s) => (s.id === id ? n : 0));
  const stalk = kit.bones.findIndex((b) => b.name === 'stalk');
  assert.ok(Math.abs(mix(kit, at('hat', 1)).bones[stalk][2] - mix(kit, []).bones[stalk][2] - 0.05) < 1e-6);
  const face = kit.slots.find((s) => s.id === 'face')!.options[0].part!.faces!.calm;
  assert.deepEqual(mix(kit, []).faces.calm.position, open(kit.meshes[face]).position);
});

test('what grows stands on the same place of a tall hat on every body', () => {
  const slot = (id: string) => kit.slots.findIndex((s) => s.id === id);
  const bodies = kit.slots[slot('body')].options;
  const first = bodies[0].part!;
  const stalk = kit.bones.findIndex((b) => b.name === 'stalk');
  for (const [n, hat] of kit.slots[slot('hat')].options.entries()) {
    if (hat.part?.way !== 'sit' || !hat.part.lift) continue;
    for (const [b, body] of bodies.entries()) {
      const to: [number, number, number] = [0, 0, 0];
      mover(kit.deep, first, body.part!, 'hat', 0, 'sit')(0, 0, first.places!.growth.at[2] + hat.part.lift, to);
      const high = (worn: number) => mix(kit, kit.slots.map((_, i) => (i === slot('hat') ? worn : i === slot('body') ? b : 0))).bones[stalk][2];
      const [lift, want] = [high(n) - high(0), to[2] - body.part!.places!.growth.at[2]];
      assert.ok(Math.abs(lift - want) < 0.002, `${hat.id} on ${body.id}: ${lift} and ${want}`);
    }
  }
});

test('keys are in order, so no move jumps', () => {
  const life = new Life(-1).hopTo(3).wave().look().happy().dance().jump().spin().hug(1).hug(-1).dance(3).idle().hopTo(-1);
  for (const c of Object.keys(REST) as (keyof typeof REST)[]) {
    let last = life.at(c, 0);
    const most = c === 'x' ? 0.05 : c === 'z' ? 0.06 : c === 'sq' ? 0.06 : 12;
    for (let t = 0; t <= life.t; t += 1 / 120) {
      const v = life.at(c, t);
      assert.ok(Math.abs(v - last) <= most, `${c} jumps at ${t.toFixed(2)}: ${last} to ${v}`);
      last = v;
    }
  }
  assert.equal(life.at('x', life.t), -1);
});

test('every move ends as it began, so any other can follow', () => {
  for (const move of ['wave', 'look', 'happy', 'dance', 'jump', 'spin', 'hug'] as const) {
    const life = new Life(2);
    if (move === 'hug') life.hug(-1);
    else life[move]();
    assert.deepEqual(life.pose(life.t), { ...REST, x: 2 }, move);
    assert.equal(life.faceAt(life.t), 'calm', move);
  }
});

test('the leaves stay on, also after a page slept for an hour', () => {
  const life = new Life(-1).hopTo(3).happy().idle(4000);
  const s = new Swing();
  for (let t = 0; t < 20; t += 1 / 60) {
    s.to(life, t);
    assert.ok([s.a, s.b, s.c].every((v) => Number.isFinite(v) && Math.abs(v) <= 34));
  }
  const a = performance.now();
  s.to(life, 3600);
  assert.ok(performance.now() - a < 50);
  assert.ok(boneTurns(life.pose(3600), s, 3600).root);
});
