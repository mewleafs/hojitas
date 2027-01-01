/** When a season's parts are seen, and when they can be won again. By the viewer's own day: nothing is won here, so an hour more or less is no harm. */
import type { Track } from '../character/index.ts';
import { WORDS } from './words.ts';

const two = (n: number) => String(n).padStart(2, '0');
/** `2027-10-24`. */
export const dayOf = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

/** Whether who doesn't have a track's parts yet may see them: a season's only from its first day on. */
export const isOut = (track: Track, today: string) => track.since === undefined || (track.since !== '' && track.since <= today);

/** Until when it can be won, or when it comes back; nothing for what isn't a season. */
export function when(track: Track, today: string): string {
  if (!track.days) return '';
  const [from, to] = track.days;
  const now = today.slice(5);
  const on = from <= to ? from <= now && now <= to : now >= from || now <= to;
  const [month, day] = (on ? to : from).split('-').map(Number);
  return (on ? WORDS.until : WORDS.back).replace('{day}', String(day)).replace('{month}', MONTHS[month - 1]);
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
