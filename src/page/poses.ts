/** How a Hojita can stand in its picture. Only for the picture: the code doesn't say it. */
import { Life, type Kit } from '../character/index.ts';

export interface Stance {
  name: string;
  keys: Parameters<Life['key']>[1];
  face: 'calm' | 'blink' | 'content' | 'happy';
}

export const STANCES: Stance[] = [
  { name: 'Normal', keys: {}, face: 'calm' },
  { name: 'Saludando', keys: { aR: 100, lean: -7 }, face: 'content' },
  { name: 'Celebrando', keys: { aL: 98, aR: 98, z: 0.18, sq: 1.06 }, face: 'happy' },
  { name: 'Tímida', keys: { fL: 62, fR: 62, aL: 18, aR: 18, lean: 8, yaw: -14, ly: 6 }, face: 'content' },
  { name: 'Curiosa', keys: { lean: 13, lx: 10, ly: -8, yaw: 10, aL: -5 }, face: 'calm' },
  { name: 'Dormida', keys: { lean: 10, sq: 0.92, droop: 0.6, pitch: 7 }, face: 'blink' },
];

/** These cry when they are happy: they are content instead. */
const CRY = ['laugh', 'teary'];

/** Somebody who stands like that, always. */
export function standing(kit: Kit, choice: number[], { keys, face }: Stance): Life {
  const at = kit.slots.findIndex((s) => s.id === 'face');
  const cries = CRY.includes(kit.slots[at]?.options[choice[at]]?.id);
  return new Life(0).key(0, keys).face(0, face === 'happy' && cries ? 'content' : face);
}
