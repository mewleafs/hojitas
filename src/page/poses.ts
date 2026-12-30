/**
 * How a Hojita can stand in its picture. Only for the picture: the code doesn't say it. A pose moves
 * the body and never the face, which is the one they chose: it has to look right with an angry one,
 * a sleepy one and one that cries.
 */
import { Life } from '../character/index.ts';

export interface Stance {
  name: string;
  keys: Parameters<Life['key']>[1];
}

export const STANCES: Stance[] = [
  { name: 'Normal', keys: {} },
  { name: 'Saludando', keys: { aR: 100, lean: -7 } },
  { name: 'Saltando', keys: { aL: 98, aR: 98, z: 0.18, sq: 1.06 } },
  { name: 'Bailando', keys: { aL: 60, aR: 105, lean: 18 } },
  { name: 'Estirado', keys: { aL: 108, aR: 108, sq: 1.18 } },
  { name: 'Aplastado', keys: { aL: 45, aR: 45, sq: 0.72 } },
  { name: 'De lado', keys: { aL: 10, aR: 10, yaw: 26 } },
  { name: 'De espaldas', keys: { yaw: 180 } },
];

/** Somebody who stands like that, always. */
export const standing = ({ keys }: Stance): Life => new Life(0).key(0, keys);
