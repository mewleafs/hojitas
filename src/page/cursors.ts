/** The cursors on descargas.html: the viewer's own Hojita and the first one, each shown moving, and made into a zip only when somebody asks. */
import { writeCode, type Stage } from '../character/index.ts';
import { MOVES } from '../cursors/draw.ts';
import type { Role } from '../cursors/files.ts';
import { HojitaFigure } from '../cursors/hojita.ts';
import { cursorSet, pictures } from '../cursors/set.ts';
import { WORDS } from './words.ts';

/** What is shown of a set, and how large. */
const SHOWN: Role[] = ['Arrow', 'Hand', 'Wait', 'Help', 'IBeam', 'No'];
const SIDE = 64;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const rest = () => new Promise((done) => setTimeout(done));

/** Plays them in `row` as soon as each is drawn, while it can be seen. */
async function play(row: HTMLElement, figure: HojitaFigure) {
  const shown = SHOWN.map((role) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIDE;
    row.append(canvas);
    return { role, to: canvas.getContext('2d')!, moments: [] as ImageData[], rates: MOVES[role] ?? [1], at: 0, left: 0 };
  });
  const paint = (role: Role, u: number) => new ImageData(new Uint8ClampedArray(pictures(figure, role, u, SIDE)[0].pixels), SIDE);
  for (const s of shown) {
    s.moments.push(paint(s.role, 0));
    s.to.putImageData(s.moments[0], 0, 0);
    await rest();
  }
  if (still.matches) return;
  for (const s of shown)
    for (let i = 1; i < s.rates.length; i++) {
      s.moments.push(paint(s.role, i / 24));
      await rest();
    }
  let seen = false;
  let last = 0;
  const step = (now: number) => {
    if (!seen) return;
    for (const s of shown) {
      if (s.moments.length < 2) continue;
      s.left -= Math.min(now - last, 100);
      if (s.left > 0) continue;
      s.at = (s.at + 1) % s.moments.length;
      s.left = (s.rates[s.at] * 1000) / 60;
      s.to.putImageData(s.moments[s.at], 0, 0);
    }
    last = now;
    requestAnimationFrame(step);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !seen) requestAnimationFrame(step);
    seen = e.isIntersecting;
  }).observe(row);
}

/** `choice`: the viewer's own; nothing but first options when they have none yet. */
export async function showCursors(section: HTMLElement, stage: Stage, choice: number[]) {
  const phone = matchMedia('(pointer: coarse)').matches && !/Windows/.test(navigator.userAgent);
  const mine = choice.some((n) => n);
  const sets = [...(mine ? [{ title: 'Con tu Hojita', name: 'Mi Hojita', choice }] : []), { title: 'Con la Hojita por defecto', name: 'Hojita', choice: [] as number[] }];
  const list = section.querySelector('ul')!;
  const rows = sets.map((set) => {
    const figure = new HojitaFigure(stage, set.choice);
    const li = document.createElement('li');
    const row = document.createElement('div');
    row.className = 'tray';
    row.setAttribute('aria-hidden', 'true');
    const title = document.createElement('h3');
    title.textContent = set.title;
    const get = document.createElement('button');
    Object.assign(get, { type: 'button', className: 'get', textContent: WORDS.download });
    get.setAttribute('aria-label', `${WORDS.download}: ${set.title}`);
    get.onclick = async () => {
      get.disabled = true;
      try {
        const zip = await cursorSet(figure, set.name, set.name, (part) => (get.textContent = `${Math.round(part * 100)} %`));
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }));
        link.download = `cursores-${set.name.toLowerCase().replace(' ', '-')}.zip`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
        get.textContent = WORDS.download;
      } catch {
        get.textContent = WORDS.noCursors;
      }
      get.disabled = false;
    };
    li.append(row, title, get);
    list.append(li);
    return { row, figure };
  });
  section.classList.toggle('phone', phone);
  const send = section.querySelector<HTMLButtonElement>('#cursors-send')!;
  send.onclick = async () => {
    // With their Hojita in it: the PC doesn't know it yet.
    const url = new URL('descargas.html', location.href);
    url.hash = mine ? writeCode(choice) : '';
    try {
      if (navigator.share) await navigator.share({ url: url.href });
      else {
        await navigator.clipboard.writeText(url.href);
        send.textContent = WORDS.copied;
      }
    } catch {
      // Closing the phone's own box without sending it is fine.
    }
  };
  section.hidden = false;
  // Nothing is drawn for those who never scroll down to it.
  new IntersectionObserver(async ([e], watch) => {
    if (!e.isIntersecting) return;
    watch.disconnect();
    for (const { row, figure } of rows) await play(row, figure);
  }).observe(section);
}
