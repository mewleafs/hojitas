import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readCode, writeCode } from '../src/character/code.ts';
import { readKit } from '../src/character/kit.ts';
import { basesOf, choose, fit } from '../src/character/parts.ts';

const json = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const kit = readKit(json('../public/hojita.kit.json'))!;
const shared = json('codes.json') as {
  codes: { code: string; choice: number[] }[];
  read: { text: string; choice: number[] }[];
  bad: { text: string; why: string }[];
  options: Record<string, string[]>;
};
const LETTERS = 'CHDFGJKMNPRTWXY23456789';

test('the shared examples', () => {
  for (const { code, choice } of shared.codes) {
    assert.equal(writeCode(choice), code);
    assert.deepEqual(readCode(code), { ok: true, choice }, code);
  }
  for (const { text, choice } of shared.read) assert.deepEqual(readCode(text), { ok: true, choice }, text);
  for (const { text, why } of shared.bad) assert.deepEqual(readCode(text), { ok: false, why }, text);
});

test('one or two wrong characters, two swapped, or one more at the end are always noticed', () => {
  for (const { code } of shared.codes.slice(0, 9)) {
    const wrong = (s: string) => assert.equal(readCode(s).ok, false, `${code} as ${s}`);
    for (let i = 0; i < code.length; i++) {
      if (i && code[i] !== code[i - 1]) wrong(code.slice(0, i - 1) + code[i] + code[i - 1] + code.slice(i + 1));
      for (const a of LETTERS) {
        if (a === code[i]) continue;
        const one = code.slice(0, i) + a + code.slice(i + 1);
        wrong(one);
        for (let j = i + 1; j < code.length; j++) for (const b of LETTERS) if (b !== code[j]) wrong(one.slice(0, j) + b + one.slice(j + 1));
      }
    }
    for (const a of LETTERS) wrong(code + a);
  }
});

test('the kit only ever added options, so the codes out there mean the same', () => {
  assert.deepEqual(kit.slots.slice(0, Object.keys(shared.options).length).map((s) => s.id), Object.keys(shared.options));
  for (const s of kit.slots) assert.deepEqual(s.options.map((o) => o.id), shared.options[s.id], `add ${s.id}'s new options to codes.json, at the end`);
});

test('a part this kit does not have is the first one, and slots it does not know are left out', () => {
  const none = kit.slots.map(() => 0);
  assert.deepEqual(fit(kit, [2]), [2, ...none.slice(1)]);
  assert.deepEqual(fit(kit, [99, 4]), [0, 4, ...none.slice(2)]);
  assert.deepEqual(basesOf(kit, []), kit.colors);
  assert.notDeepEqual(basesOf(kit, [1]), basesOf(kit, [2]));
});

test('parts that cannot go together give way to the one just chosen', () => {
  const slot = (id: string, ...parts: { id: string; no?: string[] }[]) => ({ id, name: id, options: parts.map((p) => ({ id: p.id, name: p.id, part: { no: p.no } })) });
  const k = { ...kit, slots: [slot('hat', { id: 'none' }, { id: 'cap', no: ['cape'] }), slot('back', { id: 'none' }, { id: 'cape' }, { id: 'wings' })] };
  assert.deepEqual(fit(k, [1, 1]), [1, 0]);
  assert.deepEqual(choose(k, [1, 0], 1, 1), [0, 1]);
  assert.deepEqual(choose(k, [1, 0], 1, 2), [1, 2]);
});
