/** How it looks and what it costs: `?n=10` characters, `size` in pixels, `t` to stop at a moment, `code` a choice (`random`: each one its own), `bg` a colour, `stats=0`, `move` one of dance, jump, spin or hug (two, beside each other). */
import { Life, readCode, readKit, Stage, Swing, type Actor } from './character/index.ts';

const q = new URLSearchParams(location.search);
const n = Number(q.get('n') ?? 1);
const size = Number(q.get('size') ?? 220);
const still = q.has('t') ? Number(q.get('t')) : null;
document.body.style.background = q.get('bg') ?? 'transparent';
const canvas = document.querySelector('canvas')!;
const stats = document.querySelector<HTMLElement>('#stats')!;
stats.hidden = q.get('stats') === '0';

const kit = readKit(await (await fetch('/hojita.kit.json')).json());
if (!kit) throw new Error('not a kit');
const stage = new Stage(canvas, kit);
const dpr = devicePixelRatio;
canvas.width = innerWidth * dpr;
canvas.height = innerHeight * dpr;
const wide = innerWidth / size;

const move = q.get('move');
const act = (i: number): Life => {
  if (move === 'hug') return new Life(wide / 2 + (i ? 0.45 : -0.45)).hug(i ? -1 : 1);
  if (move === 'dance' || move === 'jump' || move === 'spin') return new Life((wide * (i + 0.5)) / n)[move]();
  const to = (wide * (i + 0.5)) / n;
  const l = new Life(q.has('t') ? to : -0.6);
  if (!q.has('t')) l.hopTo(to);
  l.wave().look().happy().idle();
  return l;
};
const code = q.get('code');
const read = code ? readCode(code) : null;
const chosen = () => (code === 'random' ? kit.slots.map((s) => Math.floor(Math.random() * s.options.length)) : read?.ok ? read.choice : []);
const cast: Actor[] = Array.from({ length: n }, (_, i) => ({ life: act(i), swing: new Swing(), t: 0, choice: chosen() }));
let start = performance.now();
const work: number[] = [];
const gaps: number[] = [];
let last = start;
const frame = (now: number) => {
  const t = still ?? (now - start) / 1000;
  if (still === null && t > Math.max(...cast.map((a) => a.life.t))) {
    start = now;
    cast.forEach((a, i) => Object.assign(a, { life: act(i), swing: new Swing() }));
  }
  const a = performance.now();
  // Standing still at a moment: the leaves need what came before it.
  if (still !== null) for (const c of cast) for (let u = 0; u < still; u += 0.05) c.swing.to(c.life, u);
  for (const c of cast) c.t = still ?? (now - start) / 1000;
  stage.draw(cast, { body: size * dpr, ground: 40 * dpr });
  work.push(performance.now() - a);
  gaps.push(now - last);
  last = now;
  if (work.length === 120) {
    const mean = (l: number[]) => l.reduce((x, y) => x + y, 0) / l.length;
    stats.textContent = `${n} on screen · ${(1000 / mean(gaps)).toFixed(0)} fps · ${mean(work).toFixed(2)} ms of CPU a frame, worst ${Math.max(...work).toFixed(1)}`;
    work.length = gaps.length = 0;
  }
  if (still === null) requestAnimationFrame(frame);
};
requestAnimationFrame(frame);

/** Draws `frames` pictures as fast as it can and waits for the graphics card: milliseconds a picture, all in. */
Object.assign(window, {
  measure(frames = 600, wantW = 1920, wantH = 1080) {
    canvas.width = wantW;
    canvas.height = wantH;
    const gl = canvas.getContext('webgl2')!;
    const px = new Uint8Array(4);
    const run = (list: Actor[]) => {
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const a = performance.now();
      for (let i = 0; i < frames; i++) {
        for (const c of list) c.t = 3 + i / 60;
        stage.draw(list, { body: size, ground: 40 });
      }
      const cpu = performance.now() - a;
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return { cpu: +(cpu / frames).toFixed(3), all: +((performance.now() - a) / frames).toFixed(3) };
    };
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return { card: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL), nobody: run([]), all: run(cast.map((a) => ({ ...a, swing: new Swing() }))), n };
  },
});
