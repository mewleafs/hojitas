/**
 * What a viewer can choose, in the kit's order. A code holds places in these lists: add new options
 * at the end of a slot and new slots at the end, never move or take one out (`tests/codes.json`
 * checks it). The parts are the character workshop's; a part it has and this list doesn't is not in
 * the kit.
 */
export interface Choice {
  id: string;
  name: string;
  colors?: { body: string; limbs: string };
}
/** `nothing`: its first option is to wear nothing there. `on`: what its parts stand on. */
export const SLOTS: { id: string; name: string; nothing?: true; on?: string; options: Choice[] }[] = [
  {
    id: 'color',
    name: 'Color',
    options: [
      { id: 'sprout', name: 'Brote' },
      { id: 'blossom', name: 'Cerezo', colors: { body: '#f9c3cc', limbs: '#d995a5' } },
      { id: 'sun', name: 'Sol', colors: { body: '#ffe28a', limbs: '#d9a441' } },
      { id: 'maple', name: 'Arce', colors: { body: '#ffc98a', limbs: '#c9743a' } },
      { id: 'dew', name: 'Rocío', colors: { body: '#bfe3f2', limbs: '#8fbfd6' } },
      { id: 'lilac', name: 'Lila', colors: { body: '#d9c9f5', limbs: '#9f8bcb' } },
    ],
  },
  {
    id: 'body',
    name: 'Cuerpo',
    options: [
      { id: 'sprout', name: 'Brote' },
      { id: 'mochi', name: 'Mochi' },
      { id: 'drop', name: 'Gota' },
      { id: 'round', name: 'Bolita' },
      { id: 'bean', name: 'Alubia' },
    ],
  },
  {
    id: 'growth',
    name: 'Hojas',
    on: 'hat',
    options: [
      { id: 'leaves', name: 'Dos hojas' },
      { id: 'flower', name: 'Flor' },
      { id: 'clover', name: 'Trébol' },
      { id: 'maple', name: 'Otoño' },
      { id: 'fern', name: 'Helecho' },
      { id: 'bud', name: 'Capullo' },
    ],
  },
  { id: 'hat', name: 'Gorro', nothing: true, options: [{ id: 'acorn', name: 'Bellota' }] },
  {
    id: 'face',
    name: 'Ojos',
    options: [
      { id: 'classic', name: 'Clásicos' },
      { id: 'shiny', name: 'Con brillo' },
    ],
  },
  { id: 'extra', name: 'Cara', nothing: true, options: [{ id: 'glasses', name: 'Gafas' }] },
  { id: 'neck', name: 'Cuello', nothing: true, options: [{ id: 'scarf', name: 'Bufanda' }] },
  { id: 'back', name: 'Espalda', nothing: true, options: [{ id: 'wings', name: 'Alitas' }] },
  { id: 'pattern', name: 'Dibujo', nothing: true, options: [{ id: 'dots', name: 'Lunares' }] },
];
