/** How far a Hojita with these parts reaches from the middle of its feet, in body heights. */
import { mix, type Kit } from '../character/index.ts';

export function reach(kit: Kit, choice: number[]): { side: number; top: number } {
  const { position } = mix(kit, choice).body;
  let [side, top] = [0, 0];
  for (let i = 0; i < position.length; i += 3) {
    side = Math.max(side, Math.abs(position[i]));
    top = Math.max(top, position[i + 2]);
  }
  return { side, top };
}
