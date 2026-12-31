/**
 * The files of a set of cursors for Windows: `.cur` (still), `.ani` (moving), the `.inf` that installs
 * them and the zip around it all. Nothing here knows what is drawn on them.
 */

/** One size of a cursor: `side` × `side` pixels, RGBA from the top left, not premultiplied. */
export interface Picture {
  side: number;
  pixels: Uint8ClampedArray;
}
/** Where it points, in parts of its side. */
export type Spot = readonly [number, number];

type Bytes = Uint8Array<ArrayBuffer>;
const join = (parts: Bytes[]): Bytes => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) (out.set(p, at), (at += p.length));
  return out;
};
/** Numbers of 2 or 4 bytes, the small end first: `[bytes, value]`. */
const numbers = (...l: [2 | 4, number][]): Bytes => {
  const v = new DataView(new ArrayBuffer(l.reduce((n, [b]) => n + b, 0)));
  let at = 0;
  for (const [b, x] of l) (b === 2 ? v.setUint16(at, x, true) : v.setUint32(at, x, true), (at += b));
  return new Uint8Array(v.buffer);
};
const ascii = (s: string): Bytes => Uint8Array.from(s, (c) => c.charCodeAt(0));

/** A cursor with one picture for each size; Windows takes the one that fits the screen. */
export function cur(pictures: Picture[], spot: Spot): Bytes {
  const images = pictures.map(({ side, pixels }) => {
    // Upside down and blue first, as in a BMP; then a mask of one bit for each pixel, its rows filled up to 4 bytes.
    const colors = new Uint8Array(side * side * 4);
    const row = Math.ceil(side / 32) * 4;
    const mask = new Uint8Array(row * side);
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const from = ((side - 1 - y) * side + x) * 4;
        const to = (y * side + x) * 4;
        const a = pixels[from + 3];
        if (a) colors.set([pixels[from + 2], pixels[from + 1], pixels[from], a], to);
        else mask[y * row + (x >> 3)] |= 128 >> (x & 7);
      }
    return join([numbers([4, 40], [4, side], [4, side * 2], [2, 1], [2, 32], [4, 0], [4, colors.length + mask.length], [4, 0], [4, 0], [4, 0], [4, 0]), colors, mask]);
  });
  let at = 6 + 16 * images.length;
  const list = pictures.map(({ side }, i) => {
    const dot = (v: number) => Math.min(side - 1, Math.round(v * side));
    const entry = join([Uint8Array.of(side % 256, side % 256, 0, 0), numbers([2, dot(spot[0])], [2, dot(spot[1])], [4, images[i].length], [4, at])]);
    at += images[i].length;
    return entry;
  });
  return join([numbers([2, 0], [2, 2], [2, pictures.length]), ...list, ...images]);
}

/**
 * The most one moment of a moving cursor may take. Windows 11 loaded 105,718 bytes and refused
 * 32 + 48 + 64 + 96 + 128 pixels in one (2026-12-31), without saying why: the largest size is left out there.
 */
export const MOST = 105_000;

/** A moving cursor: `moments` are `.cur` files, each shown for so many sixtieths of a second. */
export function ani(moments: Bytes[], rates: number[]): Bytes {
  if (moments.some((m) => m.length > MOST)) throw new Error('too many sizes for a moving cursor');
  const chunk = (name: string, data: Bytes) => join([ascii(name), numbers([4, data.length]), data, new Uint8Array(data.length % 2)]);
  const head = numbers([4, 36], [4, moments.length], [4, moments.length], [4, 0], [4, 0], [4, 0], [4, 0], [4, rates[0]], [4, 1]);
  return chunk('RIFF', join([ascii('ACON'), chunk('anih', head), chunk('rate', numbers(...rates.map((r) => [4, r] as [4, number]))), chunk('LIST', join([ascii('fram'), ...moments.map((m) => chunk('icon', m))]))]));
}

/** What Windows calls each pointer, in the order a scheme lists them. */
export const ROLES = ['Arrow', 'Help', 'AppStarting', 'Wait', 'Crosshair', 'IBeam', 'NWPen', 'No', 'SizeNS', 'SizeWE', 'SizeNWSE', 'SizeNESW', 'SizeAll', 'UpArrow', 'Hand', 'Pin', 'Person'] as const;
export type Role = (typeof ROLES)[number];

/**
 * Right click, Install: copies the files to Windows' own folder of cursors, adds the set to the list
 * in the mouse settings and opens them. `files` has a name for each role; `folder` and `name` say
 * whose they are, so that two sets stand side by side.
 */
export function inf(name: string, folder: string, files: Record<Role, string>): Bytes {
  if (![name, folder, ...Object.values(files)].every((s) => /^[\w .()-]+$/.test(s))) throw new Error('only plain letters in an .inf');
  const path = (role: Role) => `%10%\\Cursors\\${folder}\\${files[role]}`;
  return ascii(
    [
      '[Version]',
      'signature="$CHICAGO$"',
      '',
      '[DefaultInstall]',
      'CopyFiles = Files',
      'AddReg = Scheme, Open',
      '',
      '[DestinationDirs]',
      `Files = 10,"Cursors\\${folder}"`,
      '',
      '[Files]',
      ...ROLES.map((r) => `"${files[r]}"`),
      '',
      '[SourceDisksNames]',
      `1 = "${name}"`,
      '',
      '[SourceDisksFiles]',
      ...ROLES.map((r) => `"${files[r]}" = 1`),
      '',
      '[Scheme]',
      `HKCU,"Control Panel\\Cursors\\Schemes","${name}",0x00020000,"${ROLES.map(path).join(',')}"`,
      '',
      '[Open]',
      'HKLM,"Software\\Microsoft\\Windows\\CurrentVersion\\Runonce\\Setup","",,"rundll32.exe shell32.dll,Control_RunDLL main.cpl,,1"',
      '',
    ].join('\r\n'),
  );
}

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
const crc = (b: Bytes) => ~b.reduce((c, x) => TABLE[(c ^ x) & 255] ^ (c >>> 8), -1) >>> 0;
const pack = async (b: Bytes): Promise<Bytes> => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());

/** `{ 'folder/name': bytes }`, names in plain letters. */
export async function zip(files: Record<string, Bytes>): Promise<Bytes> {
  const parts: Bytes[] = [];
  const list: Bytes[] = [];
  let at = 0;
  for (const [name, data] of Object.entries(files)) {
    const small = await pack(data);
    // Version 2.0, no flags, deflated, midnight of 1 January 2027.
    const about = numbers([2, 20], [2, 0], [2, 8], [2, 0], [2, ((2027 - 1980) << 9) | (1 << 5) | 1], [4, crc(data)], [4, small.length], [4, data.length], [2, name.length], [2, 0]);
    list.push(join([numbers([4, 0x02014b50], [2, 20]), about, numbers([2, 0], [2, 0], [2, 0], [4, 0], [4, at]), ascii(name)]));
    const part = join([numbers([4, 0x04034b50]), about, ascii(name), small]);
    parts.push(part);
    at += part.length;
  }
  const end = join(list);
  return join([...parts, end, numbers([4, 0x06054b50], [2, 0], [2, 0], [2, list.length], [2, list.length], [4, end.length], [4, at], [2, 0])]);
}
