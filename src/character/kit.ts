/**
 * A character kit: the parts a character is put together from, its bones and its colours. One JSON
 * file, its shapes packed as base64. Made by `scripts/make-kit.ts`. Coordinates are Blender's: x to
 * the side, z up, the character looks towards -y, and it stands on 0 with the first body 1 high.
 *
 * Every part is one mesh, made on the first body; `mix.ts` moves it onto the others.
 */
export type Point = [number, number, number];

export interface Bone {
  name: string;
  parent: string;
  /** Where it turns, with the first character at rest. Parts may have it elsewhere (`Part.at`). */
  at: Point;
}

export interface PackedMesh {
  count: number;
  /** Where its points are: the lowest corner and the size. */
  box: { min: Point; size: Point };
  /** Uint16 × 3, over `box`. */
  position: string;
  /** Int8 × 3. */
  normal: string;
  /** Uint8 × 4: the kit's row of colours, how far it is from the row's first colour to its second, how wide its outline is (0: none), whether it is thin, like a leaf. */
  paint: string;
  /** Uint8 × 4 each. */
  bones: string;
  weights: string;
  /** Uint16. */
  index: string;
}

/** What a viewer's colour changes; everything else is made from these two or stays as it is. */
export type Base = 'body' | 'limbs';
/** A colour: `#rrggbb`, or one of the character's own with some of another in it. */
export type Tint = string | { of: Base; with: string; mix: number };

/** Two colours a surface goes between, and the area of the character they belong to. */
export interface Row {
  area: string;
  colors: [Tint, Tint];
}

/** Where a slot is on a body, and how its parts go along with that body's shape (see `mix.ts`). */
export interface Place {
  way: 'stand' | 'lay' | 'wrap';
  size: number;
  at: Point;
  /** For `wrap`: how far along the outline it is, and how much longer the way is above and below it. */
  along?: number;
  up?: number;
  down?: number;
}

/** A body's outline from the middle of its bottom to the top of its head: every body is a turned one. */
export interface Outline {
  along: number[];
  r: number[];
  z: number[];
  /** Which way is out. */
  nr: number[];
  nz: number[];
  /** How far its middle is to the side. */
  middle: number[];
}

export interface Part {
  mesh?: number;
  /** The mesh of each feeling. */
  faces?: Record<string, number>;
  /** Where bones are with this part, on the first body. */
  at?: Record<string, Point>;
  /** Goes along with a body in a way of its own instead of its slot's: `sit` for a tall hat (see `mix.ts`). */
  way?: 'sit';
  /** How much higher what stands on it goes. */
  lift?: number;
  /** What it can't go with: parts, or whole slots, which are then not drawn. */
  no?: string[];
  /** Of a body: its outline, and where each slot is on it. */
  outline?: Outline;
  places?: Record<string, Place>;
}

/** One thing a viewer can choose. Codes hold its place in the list, so options are only ever added at the end and never taken out. */
export interface Option {
  id: string;
  name: string;
  colors?: Record<Base, string>;
  part?: Part;
  /** What a viewer has to win first; without it everyone has it. */
  needs?: Need;
}

/** A level of one of the kit's tracks. */
export interface Need {
  track: string;
  level: number;
}

/** Something viewers win levels in, counted by the stream's app. Codes hold their places in the list: new ones go last. */
export interface Track {
  id: string;
  name: string;
  /** What to do for a level: for a count of one, and for more, with `{n}`. */
  todo: string[];
  /** The count each level takes. How many there are never changes: won codes count on it. */
  counts: number[];
  /** A game's parts: its category on Twitch (the ID). What counts is streams of it they were in for `minutes`. */
  game?: string;
  /** 30 when it isn't said. */
  minutes?: number;
  /** A season's: the first day its parts are seen by who doesn't have them, `2027-10-24`. Empty: not known yet, so not seen. */
  since?: string;
  /** The days of every year it is won on, both included: `10-24`, `10-31`. */
  days?: [from: string, to: string];
  /** What the app shows beside its name. */
  emoji?: string;
}

/** How many levels each of the kit's tracks has, for its won codes. */
export const mostOf = (kit: Pick<Kit, 'tracks'>): number[] => (kit.tracks ?? []).map((t) => t.counts?.length || 10);

/** Something about the character that can be chosen. The first option is what everyone begins with. New slots go last. */
export interface Slot {
  id: string;
  name: string;
  /** The slot its parts stand on, when something is there. */
  on?: string;
  options: Option[];
}

export interface Kit {
  format: 'character-kit';
  version: 1;
  /** The outline's width, in body heights. */
  line: number;
  /** What the outline and the shade multiply a colour by, and where the shade begins. */
  ink: Point;
  shade: Point;
  shadeAt: number;
  /** A body's depth, of its width. */
  deep: number;
  bones: Bone[];
  /** The colours of whoever chose none. */
  colors: Record<Base, string>;
  paints: Row[];
  meshes: PackedMesh[];
  slots: Slot[];
  tracks?: Track[];
  /** What viewers type in chat before their code, without the `!`. */
  command?: string;
  /** Where they make their own. */
  page?: string;
}

export function unpack(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/** The kit in `v`, or null when it isn't one this version can draw. */
export function readKit(v: unknown): Kit | null {
  const k = v as Partial<Kit> | null;
  if (!k || k.format !== 'character-kit' || k.version !== 1) return null;
  if (![k.bones, k.meshes, k.paints, k.slots].every((l) => Array.isArray(l) && l.length) || k.bones!.length > 16 || k.paints!.length > 256) return null;
  if (!k.slots!.every((s) => Array.isArray(s?.options) && s.options.length) || !k.slots!.some((s) => s.options[0].part?.outline)) return null;
  return k as Kit;
}
