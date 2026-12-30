/** What a viewer chose, on a kit: an option's number for each slot. */
import type { Base, Kit, Option, Tint, Track } from './kit.ts';

/** The same choice with only what this kit has and what goes together: anything else is the slot's first option. */
export function fit(kit: Kit, choice: readonly number[]): number[] {
  const out = kit.slots.map((s, i) => (s.options[choice[i]] ? choice[i] : 0));
  out.forEach((n, i) => {
    if (n && out.some((m, j) => j < i && clash(kit.slots[i].options[n], kit.slots[j].options[m]))) out[i] = 0;
  });
  return out;
}

/** `choice` with one slot changed; what can't go with the new one gives way, also what covers its whole slot (a hat with no leaves). */
export function choose(kit: Kit, choice: readonly number[], slot: number, option: number): number[] {
  const picked = kit.slots[slot].options[option];
  const gives = (o: Option | undefined) => !!o?.part?.no?.includes(kit.slots[slot].id) || clash(picked, o);
  return fit(kit, kit.slots.map((s, i) => (i === slot ? option : gives(s.options[choice[i]]) ? 0 : choice[i] ?? 0)));
}

/** What `choice` has that whoever reached `levels` (one for each of the kit's tracks) still has to win. */
export function missing(kit: Kit, choice: readonly number[], levels: readonly number[]): { option: Option; track: Track; level: number; reached: number }[] {
  return kit.slots.flatMap((s, i) => {
    const option = s.options[choice[i]];
    const at = option?.needs ? (kit.tracks ?? []).findIndex((t) => t.id === option.needs!.track) : -1;
    return option?.needs && at >= 0 && (levels[at] ?? 0) < option.needs.level ? [{ option, track: kit.tracks![at], level: option.needs.level, reached: levels[at] ?? 0 }] : [];
  });
}

const clash = (a: Option | undefined, b: Option | undefined) => !!a && !!b && (!!a.part?.no?.includes(b.id) || !!b.part?.no?.includes(a.id));

/** The two colours a choice gives everything else. */
export function basesOf(kit: Kit, choice: readonly number[]): Record<Base, string> {
  let out = kit.colors;
  fit(kit, choice).forEach((n, i) => (out = kit.slots[i].options[n].colors ?? out));
  return out;
}

const rgb = (hex: string) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);

/** A colour as three numbers up to 1. */
export function tint(t: Tint, bases: Record<Base, string>): number[] {
  if (typeof t === 'string') return rgb(t);
  const to = rgb(t.with === 'body' || t.with === 'limbs' ? bases[t.with] : t.with);
  return rgb(bases[t.of]).map((c, i) => c + (to[i] - c) * t.mix);
}
