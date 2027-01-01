/** What the viewer has won, as the code from chat says. Only for show: Leafs Live checks every part again. */
import { mostOf, readCode, readWon, type Kit } from '../character/index.ts';

/** Opens everything on this page, to show it off. On stream it wins nothing. */
const ALL = 'TODAS';

export interface Pasted {
  won?: { levels: number[]; code: string };
  /** A Hojita to go on changing: `H…`, the same code that puts it on stream. */
  look?: number[];
}

/** What was pasted says (a code, the link or the bot's whole message), or null. */
export function readPasted(kit: Kit, text: string): Pasted | null {
  const out: Pasted = {};
  for (const word of [...[...text.matchAll(/[?&][uh]=([^&#\s]+)/g)].map((m) => m[1]), ...text.split(/\s+/)]) {
    const levels = word.toUpperCase() === ALL ? (kit.tracks ?? []).map(() => Infinity) : readWon(word, mostOf(kit));
    const look = readCode(word);
    if (levels) out.won ??= { levels, code: word };
    else if (look.ok) out.look ??= look.choice;
  }
  return out.won || out.look ? out : null;
}

export const hasLocked = (kit: Kit) => kit.slots.some((s) => s.options.some((o) => o.needs));
