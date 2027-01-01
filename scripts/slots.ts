import type { Track } from '../src/character/kit.ts';

/**
 * What a viewer can choose, in the kit's order. A code holds places in these lists: add new options
 * at the end of a slot and new slots at the end, never move or take one out (`tests/codes.json`
 * checks it). The parts are the character workshop's; a part it has and this list doesn't is not in
 * the kit.
 *
 * `needs` locks an option until a viewer reaches a level of one of `TRACKS`: a new part says it from
 * the start. Never lock one that was free: somebody is wearing it.
 * `full` is its name away from its slot, for Leafs Live's chat and alerts (*Gorro de chumbo*): a part
 * to win has one when its `name` says too little alone.
 */
export interface Choice {
  id: string;
  name: string;
  full?: string;
  colors?: { body: string; limbs: string };
  needs?: { track: string; level: number };
}
/**
 * A game's parts to win: one stream of it for the first, three for the second, each counted once the
 * viewer was there half an hour of it. `id` is this kit's own word for it, `twitch` its category's ID
 * there (`/games?name=` in Twitch's API), by which Leafs Live knows what is being played.
 */
export const game = (id: string, name: string, twitch: string, counts = [1, 3], minutes = 30): Track => ({
  id,
  name,
  todo: [`Quédate ${minutes} minutos en un stream de ${name}`, `Quédate ${minutes} minutos en {n} streams de ${name}`],
  counts,
  game: twitch,
  minutes,
});
/**
 * A season's parts, won by being in the stream between two days of the year: one of Leafs Live's
 * seasonal achievements, by its key there. Nobody sees them on the page before `since`, the day it
 * begins for the first time; from then on everybody does, and who earned it has them for good.
 * No `since`: its month isn't known yet, and only who has them sees them.
 */
const season = (id: string, name: string, todo: string, since = '', days?: [from: string, to: string]): Track => ({ id, name, todo: [todo], counts: [1], since, days });
/**
 * What parts are won with: Leafs Live's achievements, by its keys, named as it names them in chat.
 * `counts` is what each level takes there (its SPEC §6.35; its tests check it's the same), and
 * `todo` says it, for one and for more. A code holds places in this list too: new ones go last, and
 * how many levels one has never changes.
 * After the nine come the seasons', with `season()`, and the games', with `game()`: see *A season's
 * parts* and *A game's parts* in README.md.
 */
export const TRACKS: Track[] = [
  { id: 'chatter', name: 'Conversador', todo: ['Escribe un mensaje en el chat', 'Escribe {n} mensajes en el chat'], counts: [1, 10, 50, 100, 250, 500, 1000, 2500, 5000, 10000] },
  { id: 'loyal', name: 'Fiel', todo: ['Ven a un stream', 'Ven a {n} streams'], counts: [1, 3, 5, 10, 25, 50, 75, 100, 150, 200] },
  { id: 'streak', name: 'Racha', todo: ['Ven a un stream', 'Ven a {n} streams seguidos'], counts: [2, 3, 5, 7, 10, 15, 20, 30, 40, 50] },
  { id: 'player', name: 'Jugador', todo: ['Participa en un juego, encuesta o sorteo del chat', 'Participa {n} veces en los juegos, encuestas o sorteos del chat'], counts: [1, 5, 10, 25, 50, 75, 100, 150, 200, 300] },
  { id: 'supporter', name: 'Apoyo', todo: ['Apoya una vez con una sub o bits', 'Apoya {n} veces con subs o bits'], counts: [1, 3, 5, 10, 25, 50, 75, 100, 150, 200] },
  { id: 'veteran', name: 'Veterano', todo: ['Ven a un stream', 'Ven a streams en {n} meses distintos'], counts: [1, 2, 3, 6, 9, 12, 18, 24, 36, 48] },
  { id: 'earlyBird', name: 'Madrugador', todo: ['Queda entre los 3 primeros en una carrera del chat', 'Queda {n} veces entre los 3 primeros en las carreras del chat'], counts: [1, 3, 5, 10, 15, 25, 40, 60, 80, 100] },
  { id: 'lucky', name: 'Suertudo', todo: ['Gana un sorteo', 'Gana {n} sorteos'], counts: [1, 2, 3, 5, 7, 10, 15, 20, 30, 50] },
  { id: 'stamps', name: 'Sellos VIP', todo: ['Junta un sello VIP', 'Junta {n} sellos VIP'], counts: [1, 5, 10, 20, 30, 50, 75, 100, 150, 200] },
  season('valentine', 'Mi cita era el stream', 'Escribe un mensaje en el chat en la semana de San Valentín', '2027-02-10', ['02-10', '02-16']),
  season('aprilFools', 'No era broma', 'Escribe un mensaje en el chat en la semana de April Fools', '2027-04-01', ['04-01', '04-07']),
  season('pride', 'Con orgullo', 'Ven a 3 streams en el mes del Orgullo', '2027-06-01', ['06-01', '06-30']),
  season('fiestasPatrias', 'Tiki tiki ti', 'Escribe un mensaje en el chat en Fiestas Patrias', '2027-09-14', ['09-14', '09-20']),
  season('halloween', 'Dulce o travesura', 'Escribe un mensaje en el chat en los días de Halloween', '2027-10-24', ['10-24', '10-31']),
  season('birthday', 'Vine por la torta', 'Ven a 3 streams en el mes del cumpleaños de Mewleafs', '2027-06-01', ['06-01', '06-30']),
  season('anniversary', 'Esto es culpa tuya', 'Ven a 3 streams en el mes del aniversario del canal', '2027-09-01', ['09-01', '09-30']),
  // Not in the summer of 2026-27, half over when this was made (the streamer, 2027-01-01).
  season('summer', 'Verano', 'Ven a 6 streams en verano', '2027-12-21', ['12-21', '03-20']),
  season('autumn', 'Otoño', 'Ven a 6 streams en otoño', '2027-03-21', ['03-21', '06-20']),
  season('winter', 'Invierno', 'Ven a 6 streams en invierno', '2027-06-21', ['06-21', '09-20']),
  season('spring', 'Primavera', 'Ven a 6 streams en primavera', '2027-09-21', ['09-21', '12-20']),
  season('newYear', 'Año Nuevo', 'Escribe un mensaje en el chat en Año Nuevo', '2027-12-31', ['12-31', '01-02']),
  season('christmas', 'Viejito Pascuero', 'Escribe un mensaje en el chat en los días de Navidad', '2027-12-18', ['12-18', '12-26']),
  game('guildWars2', 'Guild Wars 2', '19357', [1, 3, 6, 10, 25, 50, 67]),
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
      { id: 'sweethearts', name: 'Corazones', needs: { track: 'valentine', level: 1 } },
      { id: 'firework', name: 'Fuegos', full: 'Fuegos artificiales', needs: { track: 'newYear', level: 1 } },
      { id: 'apple', name: 'Manzana', needs: { track: 'guildWars2', level: 1 } },
      { id: 'hojandante', name: 'Hojandante', needs: { track: 'guildWars2', level: 6 } },
      { id: 'hojacat', name: 'Gatuno', full: 'Hojandante gatuno', needs: { track: 'guildWars2', level: 7 } },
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
      { id: 'beanie', name: 'De lana', full: 'Gorro de lana', needs: { track: 'chatter', level: 5 } },
      { id: 'wig', name: 'Peluca', needs: { track: 'aprilFools', level: 1 } },
      { id: 'chupalla', name: 'Chupalla', needs: { track: 'fiestasPatrias', level: 1 } },
      { id: 'pumpkin', name: 'Calabaza', needs: { track: 'halloween', level: 1 } },
      { id: 'cake', name: 'Torta', needs: { track: 'birthday', level: 1 } },
      { id: 'partyhat', name: 'De fiesta', full: 'Gorro de fiesta', needs: { track: 'anniversary', level: 1 } },
      { id: 'earmuffs', name: 'Orejeras', needs: { track: 'winter', level: 1 } },
      { id: 'nest', name: 'Nido', needs: { track: 'spring', level: 1 } },
      { id: 'chumbo', name: 'De chumbo', full: 'Gorro de chumbo', needs: { track: 'guildWars2', level: 2 } },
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
      { id: 'vampire', name: 'Vampyrito', needs: { track: 'veteran', level: 4 } },
      { id: 'amazed', name: 'Asombrado' },
      { id: 'dizzy', name: 'Mareado', needs: { track: 'player', level: 2 } },
      { id: 'bunny', name: 'Conejito', needs: { track: 'lucky', level: 1 } },
      { id: 'duck', name: 'Patito', needs: { track: 'chatter', level: 4 } },
      { id: 'clown', name: 'Payaso', needs: { track: 'aprilFools', level: 1 } },
    ],
  },
  {
    id: 'extra',
    name: 'Gafas',
    nothing: true,
    options: [
      { id: 'glasses', name: 'Redondas' },
      { id: 'heartglasses', name: 'De corazón', full: 'Gafas de corazón', needs: { track: 'supporter', level: 2 } },
      { id: 'shades', name: 'De sol', full: 'Gafas de sol', needs: { track: 'streak', level: 3 } },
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
      { id: 'duckfloat', name: 'Flotador', needs: { track: 'summer', level: 1 } },
      { id: 'ruff', name: 'De payaso', full: 'Cuello de payaso', needs: { track: 'aprilFools', level: 1 } },
      { id: 'trinkets', name: 'Brillante', full: 'Collar brillante', needs: { track: 'guildWars2', level: 3 } },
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
      { id: 'rainbow', name: 'Arcoíris', needs: { track: 'pride', level: 1 } },
      { id: 'squirrel', name: 'De ardilla', full: 'Cola de ardilla', needs: { track: 'autumn', level: 1 } },
      { id: 'glider', name: 'Planeador', full: 'Planeador de hoja', needs: { track: 'guildWars2', level: 4 } },
      { id: 'jadebot', name: 'Robotito', full: 'Robotito de jade', needs: { track: 'guildWars2', level: 5 } },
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
      { id: 'beard', name: 'Barba', needs: { track: 'christmas', level: 1 } },
    ],
  },
];
