/**
 * The code a viewer pastes in chat: which option they chose in each of a kit's slots.
 *
 *     H    C D …         K 7
 *     |    |             two that check the rest: any one or two wrong characters, or two swapped, are noticed
 *     |    one for each slot, in the kit's order; the last ones are left out while they are the first option
 *     version
 *
 * Old codes keep working because a kit only ever adds: new slots after the others, new options at
 * the end of a slot. Leafs Live reads the same codes in Rust; `tests/codes.json` keeps both alike.
 */

/** 23, a prime, so that the check works. No vowels (no words), and nothing that looks or sounds like another: no 0 O 1 I L, 2 Z, 5 S, 8 B V. */
const LETTERS = 'CHDFGJKMNPRTWXY23456789';
const N = LETTERS.length;
const VERSION = 1;
/** What all characters add up to. Not 0, or one more `C` at the end would go unnoticed. */
const SUM = 1;
/** This one says "and more": the option is 22 further on, in the next character. */
const MORE = N - 1;
/** Past it two places would weigh the same in the check. */
const LONGEST = N;

export type Read = { ok: true; choice: number[] } | { ok: false; why: 'typo' | 'newer' };

export function writeCode(choice: readonly number[]): string {
  const d = [VERSION];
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
  const typo: Read = { ok: false, why: 'typo' };
  const d = [...text.toUpperCase()].filter((c) => /[A-Z0-9]/.test(c)).map((c) => LETTERS.indexOf(c));
  if (d.length < 3 || d.length > LONGEST || d.includes(-1)) return typo;
  const sum = d.reduce((s, v) => s + v, 0);
  const places = d.reduce((s, v, i) => s + v * (d.length - 1 - i), 0);
  if (sum % N !== SUM || places % N) return typo;
  if (d[0] !== VERSION) return d[0] ? { ok: false, why: 'newer' } : typo;
  const choice: number[] = [];
  let more = 0;
  for (const v of d.slice(1, -2)) {
    if (v === MORE) more += MORE;
    else {
      choice.push(more + v);
      more = 0;
    }
  }
  if (more) return typo;
  while (choice.at(-1) === 0) choice.pop();
  return { ok: true, choice };
}
