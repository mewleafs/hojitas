import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readKit, unpack } from '../src/character/kit.ts';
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
  const body = kit.meshes.find((m) => !m.face)!;
  assert.ok(unpack(body.index).length / 6 < 6500, 'light enough to have ten at once');
});

test('every face a move uses is in the kit', () => {
  const life = new Life().wave().look().happy().idle();
  for (let t = 0; t < life.t; t += 0.02) assert.ok(kit.meshes.some((m) => m.face === life.faceAt(t)), life.faceAt(t));
});

test('keys are in order, so no move jumps', () => {
  const life = new Life(-1).hopTo(3).wave().look().happy().idle().hopTo(-1);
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
