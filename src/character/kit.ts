/**
 * A character kit: the shapes, bones and colours a character is drawn from. One JSON file, its
 * numbers packed as base64. Made by `scripts/make-kit.ts`. Coordinates are Blender's: x to the
 * side, z up, the character looks towards -y, and it stands on 0 with a body 1 high.
 */
export interface Bone {
  name: string;
  parent: string;
  /** Where it turns, with the character at rest. */
  at: [number, number, number];
}

export interface PackedMesh {
  /** The feeling whose face it is; empty for the body. */
  face: string;
  count: number;
  /** Uint16 × 3, over the kit's `box`. */
  position: string;
  /** Int8 × 3. */
  normal: string;
  /** Uint8 × 4: the colour's row, how far it is from the row's first colour to its second, whether it has an outline, unused. */
  paint: string;
  /** Uint8 × 4 each. */
  bones: string;
  weights: string;
  /** Uint16. */
  index: string;
}

/** Two colours a surface goes between, and what they belong to (so that a viewer can change them). */
export interface PaintRow {
  role: 'body' | 'limb' | 'face';
  colors: [string, string];
}

export interface Kit {
  format: 'character-kit';
  version: 0;
  box: { min: [number, number, number]; size: [number, number, number] };
  /** The outline's width, in body heights. */
  line: number;
  /** What the outline and the shade multiply a colour by, and where the shade begins. */
  ink: [number, number, number];
  shade: [number, number, number];
  shadeAt: number;
  bones: Bone[];
  paints: PaintRow[];
  meshes: PackedMesh[];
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
  if (!k || k.format !== 'character-kit' || k.version !== 0) return null;
  if (!Array.isArray(k.bones) || !Array.isArray(k.meshes) || !Array.isArray(k.paints) || !k.meshes.length || k.bones.length > 16 || k.paints.length > 64) return null;
  return k as Kit;
}
