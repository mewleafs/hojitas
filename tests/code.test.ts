import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readCode, readWon, writeCode, writeWon } from '../src/character/code.ts';
import { mostOf, readKit } from '../src/character/kit.ts';
import { basesOf, choose, fit, missing } from '../src/character/parts.ts';
import { readPasted } from '../src/page/won.ts';
import { isOut, when } from '../src/page/seasons.ts';
import { game } from '../scripts/slots.ts';

const json = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const kit = readKit(json('../public/hojita.kit.json'))!;
const shared = json('codes.json') as {
  codes: { code: string; choice: number[] }[];
  read: { text: string; choice: number[] }[];
  bad: { text: string; why: string }[];
  won: { code: string; levels: number[] }[];
  packed: { code: string; most: number[]; levels: number[] }[];
  games: Record<string, string>;
  tracks: string[];
  counts: Record<string, number[]>;
  free: Record<string, string[]>;
  options: Record<string, string[]>;
};
const LETTERS = 'CHDFGJKMNPRTWXY23456789';

test('the shared examples', () => {
  for (const { code, choice } of shared.codes) {
    assert.equal(writeCode(choice), code);
    assert.deepEqual(readCode(code), { ok: true, choice }, code);
  }
  for (const { code, levels } of shared.won) {
    assert.equal(writeWon(levels), code);
    assert.deepEqual(readWon(code), levels, code);
  }
  for (const { code, most, levels } of shared.packed) {
    assert.equal(writeWon(levels, most), code);
    assert.deepEqual(readWon(code, most), levels, code);
    // A track more at the end, and it still says the same.
    assert.deepEqual(readWon(code, [...most, 2]), levels, code);
  }
  for (const { code } of shared.codes) assert.equal(readWon(code), null, code);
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

test('what is won keeps its place too, and nothing that was free is locked', () => {
  assert.deepEqual(kit.tracks!.map((t) => t.id), shared.tracks, 'add new tracks to codes.json, at the end');
  assert.deepEqual(Object.fromEntries(kit.tracks!.map((t) => [t.id, t.counts])), shared.counts, 'what levels take is checked in Leafs Live from codes.json');
  assert.deepEqual(Object.fromEntries(kit.tracks!.filter((t) => t.game).map((t) => [t.id, t.game])), shared.games, "add new games to codes.json's games, with their category on Twitch");
  const most = mostOf(kit);
  assert.doesNotThrow(() => writeWon(most, most), 'what someone with everything has must fit in a code');
  for (const s of kit.slots)
    s.options.forEach((o, i) => {
      if (!i || shared.free[s.id]?.includes(o.id)) assert.equal(o.needs, undefined, `${s.id} ${o.id}`);
      else assert.ok(o.needs, `${s.id} ${o.id} is free: add it to codes.json's free`);
      if (o.needs) assert.ok(shared.tracks.includes(o.needs.track) && o.needs.level >= 1 && o.needs.level <= kit.tracks!.find((t) => t.id === o.needs!.track)!.counts.length, `${s.id} ${o.id}`);
    });
});

test('locked parts open with the level they need', () => {
  const slots = kit.slots.map((s) => (s.id === 'hat' ? { ...s, options: s.options.map((o, i) => (i ? { ...o, needs: { track: 'streak', level: 3 } } : o)) } : s));
  const k = { ...kit, slots };
  const hat = [0, 0, 0, 1];
  const levels = (text: string) => readPasted(k, text)?.won?.levels;
  assert.deepEqual(missing(k, hat, []).map((m) => [m.option.id, m.track.id, m.level, m.reached]), [['acorn', 'streak', 3, 0]]);
  assert.equal(missing(k, hat, [9, 9, 2])[0].reached, 2);
  assert.deepEqual(missing(k, hat, [0, 0, 3]), []);
  assert.deepEqual(missing(k, [1], []), []);
  assert.deepEqual(levels('@ana tu código es PCCF54: pégalo en https://a.example/hojitas/ o entra aquí: https://a.example/hojitas/?u=PCCF54'), [0, 0, 3]);
  assert.deepEqual(levels('pccf54'), [0, 0, 3]);
  assert.deepEqual(missing(k, hat, levels('todas')!), []);
  assert.deepEqual(readPasted(k, '!hojita HJRN'), { look: [5] });
  // The bot's whole message and its link have both.
  const both = { won: { levels: [0, 0, 3], code: 'PCCF54' }, look: [5] };
  assert.deepEqual(readPasted(k, '@ana tu código es PCCF54 . Tu personaje ahora: !hojita HJRN'), both);
  assert.deepEqual(readPasted(k, '?u=PCCF54&h=HJRN'), both);
  assert.deepEqual(readPasted(k, 'https://a.example/hojitas/?u=PCCF54&h=HJRN'), both);
  assert.equal(readPasted(k, 'hola'), null);
});

test("a game's parts open one after the other", () => {
  const tracks = [...kit.tracks!.slice(0, 9), { id: 'halloween', name: 'Dulce o travesura', todo: ['Escribe en el chat'], counts: [1] }, game('mine', 'Minecraft', '27471')];
  const at = (track: string, level: number) => ({ id: track + level, name: track, needs: { track, level } });
  const k = { ...kit, tracks, slots: [{ id: 'hat', name: 'Gorro', options: [{ id: 'none', name: 'Nada' }, at('halloween', 1), at('mine', 1), at('mine', 2)] }] };
  const most = mostOf(k);
  assert.deepEqual(most.slice(-3), [10, 1, 2]);
  const levels = [...Array(most.length - 1).fill(0), 1];
  const got = readPasted(k, `@ana https://a.example/?u=${writeWon(levels, most)}`)!.won!.levels;
  assert.deepEqual([1, 2, 3].map((o) => missing(k, [o], got).length), [1, 0, 1]);
  assert.deepEqual(tracks.at(-1)!.todo, ['Quédate 30 minutos en un stream de Minecraft', 'Quédate 30 minutos en {n} streams de Minecraft']);
  // A code from before the kit had seasons and games.
  assert.deepEqual(readPasted(k, 'PCCF54')!.won!.levels, [0, 0, 3]);
});

test("a season's parts are a surprise until its first day, and say when they come back", () => {
  const track = (id: string) => kit.tracks!.find((t) => t.id === id)!;
  const out = (id: string, ...days: string[]) => days.map((d) => isOut(track(id), d));
  assert.deepEqual(out('halloween', '2027-10-23', '2027-10-24', '2027-11-01', '2028-01-01'), [false, true, true, true]);
  assert.deepEqual(out('summer', '2027-01-01', '2027-12-20', '2027-12-21'), [false, false, true]);
  assert.deepEqual(out('birthday', '2027-05-31', '2027-06-01'), [false, true]);
  assert.deepEqual(out('anniversary', '2027-08-31', '2027-09-01'), [false, true]);
  // One whose days aren't known yet.
  assert.equal(isOut({ ...track('birthday'), since: '', days: undefined }, '2030-12-31'), false);
  assert.deepEqual(out('chatter', '2026-01-01'), [true]);
  assert.deepEqual(['2027-10-24', '2027-10-31', '2027-11-01', '2028-10-23'].map((d) => when(track('halloween'), d)), ['Hasta el 31 de octubre.', 'Hasta el 31 de octubre.', 'Vuelve en octubre.', 'Vuelve en octubre.']);
  // Over New Year's.
  assert.deepEqual(['2026-12-21', '2027-03-20', '2027-03-21'].map((d) => when(track('summer'), d)), ['Hasta el 20 de marzo.', 'Hasta el 20 de marzo.', 'Vuelve en diciembre.']);
  assert.equal(when(track('chatter'), '2027-01-01'), '');
  for (const t of kit.tracks!) {
    if (!t.days) continue;
    assert.match(t.since!, /^\d{4}-\d\d-\d\d$/, t.id);
    assert.equal(t.since!.slice(5), t.days[0], `${t.id} is first seen on the day it begins`);
  }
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
  const whole = { ...kit, slots: [slot('hat', { id: 'none' }, { id: 'cap', no: ['growth'] }), slot('growth', { id: 'leaves' }, { id: 'flower' })] };
  assert.deepEqual(choose(whole, [1, 0], 1, 1), [0, 1]);
  assert.deepEqual(choose(whole, [0, 1], 0, 1), [1, 1]);
});
