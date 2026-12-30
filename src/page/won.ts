/** What the viewer has won, as the code from chat says. Only for show: Leafs Live checks every part again. */
import { readCode, readWon, type Kit } from '../character/index.ts';

/** Opens everything on this page, to show it off. On stream it wins nothing. */
const ALL = 'TODAS';

/** The levels in what was pasted (the code, the link or the bot's whole message), `hojita` for a Hojita's own code, or null. */
export function levelsIn(kit: Kit, text: string): number[] | 'hojita' | null {
  let hojita = false;
  for (const word of [text.match(/[?&]u=([^&#\s]+)/)?.[1] ?? '', ...text.split(/\s+/)]) {
    if (word.toUpperCase() === ALL) return (kit.tracks ?? []).map(() => Infinity);
    const won = readWon(word);
    if (won) return won;
    hojita ||= readCode(word).ok;
  }
  return hojita ? 'hojita' : null;
}

export const hasLocked = (kit: Kit) => kit.slots.some((s) => s.options.some((o) => o.needs));
