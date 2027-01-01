/**
 * The code a viewer pastes in chat: which option they chose in each of a kit's slots.
 *
 *     H    C D …         K 7
 *     |    |             two that check the rest: any one or two wrong characters, or two swapped, are noticed
 *     |    one for each slot, in the kit's order; the last ones are left out while they are the first option
 *     version
 *
 * A second kind says what a viewer has won: the level they reached on each of the kit's tracks, in
 * the same letters, with `P` where the version goes. Chat gives it, and the page reads it. That has a
 * letter for each track, so a kit with more than the ten-level ones (a season, a game) has a third
 * kind, `R`, with all of them in one number: each track takes only the room its own levels need.
 *
 * Old codes keep working because a kit only ever adds: new slots after the others, new options at
 * the end of a slot. Leafs Live reads the same codes in Rust; `tests/codes.json` keeps both alike.
 */

/** 23, a prime, so that the check works. No vowels (no words), and nothing that looks or sounds like another: no 0 O 1 I L, 2 Z, 5 S, 8 B V. */
const LETTERS = 'CHDFGJKMNPRTWXY23456789';
const N = LETTERS.length;
const VERSION = 1;
/** `P`: what a viewer has won. */
const WON = 9;
/** `R`: the same for a kit with tracks of any size. */
const WON_PACKED = 10;
/** The levels of a track that doesn't say what each one takes. */
const LEVELS = 10;
/** What all characters add up to. Not 0, or one more `C` at the end would go unnoticed. */
const SUM = 1;
/** This one says "and more": the option is 22 further on, in the next character. */
const MORE = N - 1;
/** Past it two places would weigh the same in the check. */
const LONGEST = N;

export type Read = { ok: true; choice: number[] } | { ok: false; why: 'typo' | 'newer' | 'won' };

export const writeCode = (choice: readonly number[]): string => write(VERSION, choice);
/**
 * `levels`: the one reached on each of the kit's tracks. `most`: how many each track has, which a
 * track can never change: what comes after it in the number would mean something else.
 */
export function writeWon(levels: readonly number[], most: readonly number[] = []): string {
  if (most.every((n) => n === LEVELS)) return write(WON, levels);
  let all = 0n;
  let worth = 1n;
  most.forEach((n, i) => {
    all += worth * BigInt(Math.max(0, Math.min(n, levels[i] ?? 0)));
    worth *= BigInt(n + 1);
  });
  const digits: number[] = [];
  for (; all; all /= BigInt(MORE)) digits.push(Number(all % BigInt(MORE)));
  return write(WON_PACKED, digits);
}

function write(kind: number, choice: readonly number[]): string {
  const d = [kind];
  let end = choice.length;
  while (end && choice[end - 1] === 0) end--;
  for (let v of choice.slice(0, end)) {
    if (!Number.isInteger(v) || v < 0) throw new Error(`not an option: ${v}`);
    for (; v >= MORE; v -= MORE) d.push(MORE);
    d.push(v);
  }
  if (d.length + 2 > LONGEST) throw new Error('too much for one code');
  const places = d.reduce((s, v, i) => s + v * (d.length + 1 - i), 0);
  const a = (N - (places % N)) % N;
  const b = (N + SUM - ((a + d.reduce((s, v) => s + v, 0)) % N)) % N;
  return [...d, a, b].map((v) => LETTERS[v]).join('');
}

/** Small letters, spaces, dashes and whatever a chat program adds don't matter. */
export function readCode(text: string): Read {
  const r = read(text);
  if (!r) return { ok: false, why: 'typo' };
  return r.kind === VERSION ? { ok: true, choice: r.list } : { ok: false, why: r.kind === WON || r.kind === WON_PACKED ? 'won' : 'newer' };
}

/** The level reached on each of the kit's tracks, or null when it isn't that kind of code. */
export function readWon(text: string, most: readonly number[] = []): number[] | null {
  const r = read(text);
  if (r?.kind === WON) return r.list;
  if (r?.kind !== WON_PACKED) return null;
  let all = r.list.reduceRight((n, d) => n * BigInt(MORE) + BigInt(d), 0n);
  const levels = most.map((n) => {
    const level = Number(all % BigInt(n + 1));
    all /= BigInt(n + 1);
    return level;
  });
  while (levels.at(-1) === 0) levels.pop();
  return levels;
}

function read(text: string): { kind: number; list: number[] } | null {
  const d = [...text.toUpperCase()].filter((c) => /[A-Z0-9]/.test(c)).map((c) => LETTERS.indexOf(c));
  if (d.length < 3 || d.length > LONGEST || d.includes(-1)) return null;
  const sum = d.reduce((s, v) => s + v, 0);
  const places = d.reduce((s, v, i) => s + v * (d.length - 1 - i), 0);
  if (sum % N !== SUM || places % N || !d[0]) return null;
  const choice: number[] = [];
  let more = 0;
  for (const v of d.slice(1, -2)) {
    if (v === MORE) more += MORE;
    else {
      choice.push(more + v);
      more = 0;
    }
  }
  // Another version may write the rest in its own way.
  if (more && (d[0] === VERSION || d[0] === WON || d[0] === WON_PACKED)) return null;
  while (choice.at(-1) === 0) choice.pop();
  return { kind: d[0], list: choice };
}
