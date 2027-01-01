/** A whole set of cursors for Windows with one figure, as a zip to install. */
import { MOMENTS, MOVES, Sheet, SPOTS, type Figure } from './draw.ts';
import { ani, cur, inf, ROLES, zip, type Picture, type Role } from './files.ts';

/** Drawn this large, and made small by whole steps. */
const LARGE = 768;
/** Lines are wider on the small ones, or they are lost there. */
const SIZES = [
  { sides: [32, 48], line: 1.05 },
  { sides: [64, 96, 128], line: 0.8 },
];
/** What the files are called, in the order of the mouse settings. */
export const NAMES: Record<Role, string> = {
  Arrow: '01 normal', Help: '02 ayuda', AppStarting: '03 trabajando', Wait: '04 ocupado', Crosshair: '05 precision', IBeam: '06 texto', NWPen: '07 escribir a mano', No: '08 no disponible',
  SizeNS: '09 vertical', SizeWE: '10 horizontal', SizeNWSE: '11 diagonal 1', SizeNESW: '12 diagonal 2', SizeAll: '13 mover', UpArrow: '14 alternativo', Hand: '15 enlace', Pin: '16 ubicacion', Person: '17 persona',
};

/** Each pixel the middle of those it is made of, see-through ones counting for nothing. */
function smaller(data: Uint8ClampedArray, side: number): Picture {
  const n = LARGE / side;
  const pixels = new Uint8ClampedArray(side * side * 4);
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      let [r, g, b, a] = [0, 0, 0, 0];
      for (let j = y * n; j < (y + 1) * n; j++)
        for (let i = x * n; i < (x + 1) * n; i++) {
          const at = (j * LARGE + i) * 4;
          const w = data[at + 3];
          r += data[at] * w;
          g += data[at + 1] * w;
          b += data[at + 2] * w;
          a += w;
        }
      if (a) pixels.set([r / a, g / a, b / a, a / (n * n)], (y * side + x) * 4);
    }
  return { side, pixels };
}

/** One moment of one cursor in all its sizes, or in `only` one. */
export function pictures(figure: Figure, role: Role, u = 0, only = 0): Picture[] {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = LARGE;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  return SIZES.filter((g) => !only || g.sides.includes(only)).flatMap(({ sides, line }) => {
    new Sheet(c, figure, line).draw(role, u);
    const { data } = c.getImageData(0, 0, LARGE, LARGE);
    return sides.filter((s) => (only ? s === only : s < 128 || !MOVES[role])).map((side) => smaller(data, side));
  });
}

const breathe = () => new Promise((done) => setTimeout(done));

const HOW = (name: string) => `${name}: cursores para Windows 10 y 11

INSTALAR
1. Extrae el zip: clic derecho, "Extraer todo".
2. En la carpeta extraida, clic derecho en "Instalar.inf" y elige "Instalar".
   En Windows 11 puede estar en "Mostrar más opciones".
3. Windows pide permiso y abre las propiedades del mouse.
   En "Esquema", elige "${name}" y haz clic en "Aceptar".

¿SE VE MUY PEQUEÑO?
Configuración > Accesibilidad > Puntero del mouse y entrada táctil > Tamaño.
En el 2 o el 3 se ve mucho mejor.

VOLVER AL DE ANTES
En el mismo sitio, elige otro esquema. Con "Eliminar" lo quitas de la lista.

Un regalo de Mewleafs: twitch.tv/mewleafs
Compártelos si quieres, pero no los vendas.
`;

/** `name` is what the mouse settings call it, `folder` where Windows keeps it: plain letters both. `done` hears how far it is, 0 to 1. */
export async function cursorSet(figure: Figure, name: string, folder: string, done: (part: number) => void = () => {}): Promise<Uint8Array<ArrayBuffer>> {
  const out: Record<string, Uint8Array<ArrayBuffer>> = {};
  const files = {} as Record<Role, string>;
  const all = ROLES.reduce((n, r) => n + (MOVES[r]?.length ?? 1), 0);
  let n = 0;
  for (const role of ROLES) {
    const spot = [SPOTS[role][0] / 32, SPOTS[role][1] / 32] as const;
    const rates = MOVES[role];
    const moments = [];
    for (let i = 0; i < (rates?.length ?? 1); i++) {
      moments.push(cur(pictures(figure, role, i / MOMENTS), spot));
      done(++n / all);
      // The page can be used meanwhile.
      await breathe();
    }
    files[role] = `${NAMES[role]}.${rates ? 'ani' : 'cur'}`;
    out[files[role]] = rates ? ani(moments, rates) : moments[0];
  }
  out['Instalar.inf'] = inf(name, folder, files);
  out['LEEME.txt'] = new TextEncoder().encode(`\uFEFF${HOW(name).replaceAll('\n', '\r\n')}`);
  return zip(Object.fromEntries(Object.entries(out).map(([k, v]) => [`${name}/${k}`, v])));
}
