/**
 * Draws characters of a kit on one see-through canvas with WebGL 2: flat colours, one hard edge of
 * shade and a thin outline. Everybody stands on one line; x is in body heights from the left edge
 * of the canvas. With nobody on it, `clear` leaves it empty and nothing runs.
 */
import type { Kit, Point } from './kit.ts';
import { boneTurns, type BoneTurn, type Life, type Swing } from './life.ts';
import { mix, open, shapeOf, type Shape } from './mix.ts';
import { basesOf, tint } from './parts.ts';

export interface Actor {
  life: Life;
  swing: Swing;
  /** Seconds since its life began. */
  t: number;
  /** What it is made of: an option for each of the kit's slots; the first ones when left out. */
  choice?: readonly number[];
}

export interface View {
  /** Pixels a body is high. */
  body: number;
  /** Pixels from the bottom of the canvas to the ground. */
  ground: number;
  /** Where x = 0 is, in body heights from the left edge (0 when left out). */
  left?: number;
}

/** Seen a little from above, as in the workshop's pictures. */
const TILT = (5 * Math.PI) / 180;
const LIGHT = ((v) => v.map((x) => x / Math.hypot(...v)))([-0.42, -0.8, 0.95]);

const VERT = `#version 300 es
layout(location=0) in vec3 position; layout(location=1) in vec3 normal; layout(location=2) in vec4 paint; layout(location=3) in uvec4 bone; layout(location=4) in vec4 weight;
uniform mat4 bones[16]; uniform vec2 screen, tilt; uniform float body, ground, line, near;
out vec3 vNormal; out float vMix; flat out int vRow;
void main() {
  mat4 m = bones[bone.x] * weight.x + bones[bone.y] * weight.y + bones[bone.z] * weight.z + bones[bone.w] * weight.w;
  vNormal = normalize(mat3(m) * normal); vMix = paint.y; vRow = int(paint.x * 255. + .5);
  vec3 p = (m * vec4(position, 1.)).xyz + vNormal * line * paint.z;
  float up = p.z * tilt.x - p.y * -tilt.y, deep = p.y * tilt.x - p.z * tilt.y - near * (1. - paint.w);
  gl_Position = vec4(p.x * body / screen.x * 2. - 1., (up * body + ground) / screen.y * 2. - 1., deep * .2, 1.);
  if (line > 0. && paint.z < .02) gl_Position = vec4(2., 2., 2., 1.);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec3 vNormal; in float vMix; flat in int vRow;
uniform vec3 colors[128]; uniform vec3 light, shade, ink; uniform float shadeAt, mode; out vec4 color;
void main() {
  float w = max(fwidth(vMix), 1e-4);
  vec3 c = mix(colors[vRow * 2], colors[vRow * 2 + 1], clamp((vMix - .5) / w + .5, 0., 1.));
  float d = dot(normalize(vNormal), light) * .5 + .5, lit = smoothstep(-.7, .7, (d - shadeAt) / max(fwidth(d), 1e-4));
  color = vec4(mode > 1.5 ? c * ink : mode > .5 ? c : c * mix(shade, vec3(1.), lit), 1.);
}`;

type Mat = Float32Array;
const multiply = (a: Mat, b: Mat, out: Mat) => {
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
};
/** Moves, then turns (x first, then y, then z), then sizes, as Blender does. */
function local(at: number[], b: BoneTurn | undefined, out: Mat) {
  const [rx, ry, rz] = (b?.r ?? [0, 0, 0]).map((d) => (d * Math.PI) / 180);
  const [sx, sy, sz] = b?.s ?? [1, 1, 1];
  const m = b?.m ?? [0, 0, 0];
  const [cx, cy, cz] = [Math.cos(rx), Math.cos(ry), Math.cos(rz)];
  const [nx, ny, nz] = [Math.sin(rx), Math.sin(ry), Math.sin(rz)];
  out.set([cy * cz * sx, cy * nz * sx, -ny * sx, 0, (nx * ny * cz - cx * nz) * sy, (nx * ny * nz + cx * cz) * sy, nx * cy * sy, 0, (cx * ny * cz + nx * nz) * sz, (cx * ny * nz - nx * cz) * sz, cx * cy * sz, 0, at[0] + m[0], at[1] + m[1], at[2] + m[2], 1]);
}

interface Drawn {
  vao: WebGLVertexArrayObject;
  buffers: WebGLBuffer[];
  n: number;
}

/** One mix of parts on the graphics card. */
interface Look {
  body: Drawn;
  faces: Map<string, Drawn>;
  bones: Point[];
  rows: number[];
  /** The picture it was last in. */
  used: number;
}

/** So many mixes stay on the card; who comes again after that is put together again. */
const LOOKS = 24;

export class Stage {
  private gl: WebGL2RenderingContext;
  private at: Record<string, WebGLUniformLocation | null> = {};
  private looks = new Map<string, Look>();
  private meshes = new Map<number, Shape>();
  private colors = new Map<string, Float32Array>();
  private pictures = 0;
  private parents: number[];
  private bones: Float32Array;
  readonly kit: Kit;
  readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, kit: Kit) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('no WebGL 2');
    this.gl = gl;
    this.kit = kit;
    this.canvas = canvas;
    this.parents = kit.bones.map((b) => kit.bones.findIndex((p) => p.name === b.parent));
    this.bones = new Float32Array(16 * 16);
    this.build();
  }

  /** Makes everything on the graphics card; again after the browser took it away. */
  build() {
    const { gl, kit } = this;
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    for (const u of ['bones', 'screen', 'tilt', 'body', 'ground', 'line', 'near', 'colors', 'light', 'shade', 'ink', 'shadeAt', 'mode']) this.at[u] = gl.getUniformLocation(program, u);
    gl.uniform3fv(this.at.light, LIGHT);
    gl.uniform3fv(this.at.shade, kit.shade);
    gl.uniform3fv(this.at.ink, kit.ink);
    gl.uniform1f(this.at.shadeAt, kit.shadeAt);
    gl.uniform2f(this.at.tilt, Math.cos(TILT), Math.sin(TILT));
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 0);
    this.looks.clear();
  }

  private load(s: Shape): Drawn {
    const { gl } = this;
    const vao = gl.createVertexArray();
    const buffers: WebGLBuffer[] = [];
    gl.bindVertexArray(vao);
    const buffer = (data: Shape[keyof Shape], target: number) => {
      const b = gl.createBuffer();
      buffers.push(b);
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, gl.STATIC_DRAW);
    };
    const attribute = (i: number, data: Shape[keyof Shape], size: number, type: number, whole = false) => {
      buffer(data, gl.ARRAY_BUFFER);
      gl.enableVertexAttribArray(i);
      if (whole) gl.vertexAttribIPointer(i, size, type, 0, 0);
      else gl.vertexAttribPointer(i, size, type, true, 0, 0);
    };
    attribute(0, s.position, 3, gl.FLOAT);
    attribute(1, s.normal, 3, gl.BYTE);
    attribute(2, s.paint, 4, gl.UNSIGNED_BYTE);
    attribute(3, s.bones, 4, gl.UNSIGNED_BYTE, true);
    attribute(4, s.weights, 4, gl.UNSIGNED_BYTE);
    buffer(s.index, gl.ELEMENT_ARRAY_BUFFER);
    return { vao, buffers, n: s.index.length };
  }

  /** The mix of a choice, put together the first time it is drawn. */
  private look(choice: readonly number[]): Look {
    const key = shapeOf(this.kit, choice);
    let look = this.looks.get(key);
    if (!look) {
      const m = mix(this.kit, choice, (i) => {
        let s = this.meshes.get(i);
        if (!s) this.meshes.set(i, (s = open(this.kit.meshes[i])));
        return s;
      });
      look = { body: this.load(m.body), faces: new Map(Object.entries(m.faces).map(([f, s]) => [f, this.load(s)])), bones: m.bones, rows: m.rows, used: 0 };
      this.looks.set(key, look);
    }
    look.used = this.pictures;
    return look;
  }

  /** Takes the mixes nobody wore for the longest time off the card. */
  private tidy() {
    if (this.looks.size <= LOOKS) return;
    const old = [...this.looks].filter(([, l]) => l.used < this.pictures).sort(([, a], [, b]) => a.used - b.used);
    for (const [key, l] of old.slice(0, this.looks.size - LOOKS)) {
      this.looks.delete(key);
      for (const d of [l.body, ...l.faces.values()]) {
        this.gl.deleteVertexArray(d.vao);
        for (const b of d.buffers) this.gl.deleteBuffer(b);
      }
    }
  }

  private colorsOf(look: Look, choice: readonly number[]): Float32Array {
    const bases = basesOf(this.kit, choice);
    const key = `${bases.body}${bases.limbs}${look.rows}`;
    let out = this.colors.get(key);
    if (!out) {
      if (this.colors.size > 200) this.colors.clear();
      out = new Float32Array(128 * 3);
      look.rows.forEach((row, i) => this.kit.paints[row].colors.forEach((c, j) => out!.set(tint(c, bases), (i * 2 + j) * 3)));
      this.colors.set(key, out);
    }
    return out;
  }

  clear() {
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
  }

  /** Where each bone's points go, with the character at rest taken off. */
  private pose(turns: Record<string, BoneTurn>, rest: Point[]) {
    const { bones } = this.kit;
    const own = new Float32Array(16);
    const world: Mat[] = [];
    bones.forEach((b, i) => {
      const p = this.parents[i];
      const at = p < 0 ? rest[i] : rest[i].map((x, a) => x - rest[p][a]);
      const m = new Float32Array(16);
      local(at, turns[b.name], own);
      if (p < 0) m.set(own);
      else multiply(world[p], own, m);
      world.push(m);
      const out = this.bones.subarray(i * 16, i * 16 + 16);
      out.set(m);
      for (let r = 0; r < 3; r++) out[12 + r] = m[12 + r] - (m[r] * rest[i][0] + m[4 + r] * rest[i][1] + m[8 + r] * rest[i][2]);
    });
  }

  draw(actors: readonly Actor[], view: View) {
    const { gl, at } = this;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.clear();
    gl.uniform2f(at.screen, this.canvas.width, this.canvas.height);
    gl.uniform1f(at.body, view.body);
    gl.uniform1f(at.ground, view.ground);
    this.pictures++;
    for (const a of actors) {
      const look = this.look(a.choice ?? []);
      a.swing.to(a.life, a.t);
      const pose = a.life.pose(a.t);
      pose.x += view.left ?? 0;
      this.pose(boneTurns(pose, a.swing, a.t), look.bones);
      gl.uniformMatrix4fv(at.bones, false, this.bones);
      gl.uniform3fv(at.colors, this.colorsOf(look, a.choice ?? []));
      // Each one over those before it, whole.
      gl.clear(gl.DEPTH_BUFFER_BIT);
      const pass = (d: Drawn, mode: number, line: number, near: number) => {
        gl.uniform1f(at.mode, mode);
        gl.uniform1f(at.line, line);
        gl.uniform1f(at.near, near);
        gl.bindVertexArray(d.vao);
        gl.drawElements(gl.TRIANGLES, d.n, gl.UNSIGNED_SHORT, 0);
      };
      gl.cullFace(gl.BACK);
      pass(look.body, 0, 0, 0);
      const face = look.faces.get(a.life.faceAt(a.t)) ?? look.faces.get('calm');
      if (face) pass(face, 1, 0, 0.02);
      gl.cullFace(gl.FRONT);
      // A little nearer, so that skin doesn't cut through the line of what is worn on it. Not for thin things (`paint.w`): the far side of a leaf would come through it.
      pass(look.body, 2, this.kit.line, 0.024);
    }
    this.tidy();
  }
}
