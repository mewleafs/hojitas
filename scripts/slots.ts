/**
 * What a viewer can choose, in the kit's order. A code holds places in these lists: add new options
 * at the end of a slot and new slots at the end, never move or take one out (`tests/codes.json`
 * checks it). The parts are the character workshop's; a part it has and this list doesn't is not in
 * the kit.
 *
 * `needs` locks an option until a viewer reaches a level of one of `TRACKS`: a new part says it from
 * the start. Never lock one that was free: somebody is wearing it.
 */
export interface Choice {
  id: string;
  name: string;
  colors?: { body: string; limbs: string };
  needs?: { track: string; level: number };
}
/**
 * What parts are won with: Leafs Live's achievements, by its keys, named as it names them in chat
 * (its SPEC §6.35 has what each level takes). A code holds places in this list too: new ones go last.
 */
export const TRACKS = [
  { id: 'chatter', name: 'Conversador', how: 'escribiendo en el chat' },
  { id: 'loyal', name: 'Fiel', how: 'viniendo a los streams' },
  { id: 'streak', name: 'Racha', how: 'viniendo a varios streams seguidos' },
  { id: 'player', name: 'Jugador', how: 'participando en los juegos, encuestas y sorteos del chat' },
  { id: 'supporter', name: 'Apoyo', how: 'apoyando con subs o bits' },
  { id: 'veteran', name: 'Veterano', how: 'viniendo mes tras mes' },
  { id: 'earlyBird', name: 'Madrugador', how: 'quedando entre los tres primeros en las carreras del chat' },
  { id: 'lucky', name: 'Suertudo', how: 'ganando sorteos' },
  { id: 'stamps', name: 'Sellos VIP', how: 'juntando sellos VIP' },
];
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
      { id: 'sunflower', name: 'Girasol', needs: { track: 'veteran', level: 3 } },
      { id: 'holly', name: 'Acebo' },
      { id: 'bare', name: 'Sin hojas' },
    ],
  },
  {
    id: 'hat',
    name: 'Gorro',
    nothing: true,
    options: [
      { id: 'acorn', name: 'Bellota' },
      { id: 'ears', name: 'Orejitas' },
      { id: 'flowers', name: 'Flores' },
      { id: 'crown', name: 'Corona', needs: { track: 'earlyBird', level: 4 } },
      { id: 'mushroom', name: 'Seta', needs: { track: 'loyal', level: 4 } },
      { id: 'nightcap', name: 'De dormir' },
      { id: 'beanie', name: 'De lana', needs: { track: 'chatter', level: 5 } },
    ],
  },
  {
    id: 'face',
    name: 'Cara',
    options: [
      { id: 'classic', name: 'De siempre' },
      { id: 'shiny', name: 'Con brillo' },
      { id: 'kitty', name: 'Gatito' },
      { id: 'grumpy', name: 'Gruñón' },
      { id: 'love', name: 'Enamorado', needs: { track: 'supporter', level: 1 } },
      { id: 'stars', name: 'Estrellitas', needs: { track: 'earlyBird', level: 2 } },
      { id: 'wink', name: 'Guiño' },
      { id: 'sleepy', name: 'Dormilón' },
      { id: 'cheerful', name: 'Risueño' },
      { id: 'laugh', name: 'De risa' },
      { id: 'lashes', name: 'Pestañas' },
      { id: 'teary', name: 'Llorón' },
      { id: 'cheeky', name: 'Pícaro' },
      { id: 'vampire', name: 'Vampirito', needs: { track: 'veteran', level: 4 } },
      { id: 'amazed', name: 'Asombrado' },
      { id: 'dizzy', name: 'Mareado', needs: { track: 'player', level: 2 } },
      { id: 'bunny', name: 'Conejito', needs: { track: 'lucky', level: 1 } },
      { id: 'duck', name: 'Patito', needs: { track: 'chatter', level: 4 } },
    ],
  },
  {
    id: 'extra',
    name: 'Gafas',
    nothing: true,
    options: [
      { id: 'glasses', name: 'Redondas' },
      { id: 'heartglasses', name: 'De corazón', needs: { track: 'supporter', level: 2 } },
      { id: 'shades', name: 'De sol', needs: { track: 'streak', level: 3 } },
    ],
  },
  {
    id: 'neck',
    name: 'Cuello',
    nothing: true,
    options: [
      { id: 'scarf', name: 'Bufanda' },
      { id: 'bow', name: 'Pajarita', needs: { track: 'stamps', level: 2 } },
      { id: 'bell', name: 'Cascabel', needs: { track: 'streak', level: 2 } },
      { id: 'collar', name: 'De hojas' },
    ],
  },
  {
    id: 'back',
    name: 'Espalda',
    nothing: true,
    options: [
      { id: 'wings', name: 'Alitas' },
      { id: 'butterfly', name: 'Mariposa', needs: { track: 'streak', level: 5 } },
      { id: 'tail', name: 'Colita', needs: { track: 'loyal', level: 3 } },
    ],
  },
  {
    id: 'pattern',
    name: 'Dibujo',
    nothing: true,
    options: [
      { id: 'dots', name: 'Lunares' },
      { id: 'belly', name: 'Barriguita' },
      { id: 'hearts', name: 'Corazones' },
      { id: 'stripes', name: 'Rayitas' },
    ],
  },
  {
    id: 'detail',
    name: 'Detalles',
    nothing: true,
    options: [
      { id: 'freckles', name: 'Pecas' },
      { id: 'moustache', name: 'Bigote', needs: { track: 'chatter', level: 3 } },
      { id: 'plaster', name: 'Tirita', needs: { track: 'player', level: 3 } },
      { id: 'nose', name: 'Nariz roja', needs: { track: 'player', level: 4 } },
    ],
  },
];
