/** The page of things to download (descargas.html): wallpapers with the viewer's own Hojita, then the ready-made ones in groups, and cursors. */
import { fit, readCode, readKit } from '../character/index.ts';
import { KEEP, kept } from './keep.ts';
import { PhotoBox } from './photo-box.ts';
import { STANCES } from './poses.ts';
import { Thumbs } from './thumbs.ts';
import { sideways } from './sideways.ts';
import type { Kind } from './wallpaper.ts';
import groups from './wallpapers.json';
import { WORDS } from './words.ts';

const $ = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, more: Partial<HTMLElementTagNameMap[K]> = {}, ...inside: Node[]) => {
  const e = Object.assign(document.createElement(tag), more);
  e.append(...inside);
  return e;
};
const walls = $('#walls');
/** How theirs stands in the small pictures, and first in the box: waving. */
const POSE = 1;
let kind: Kind = matchMedia('(pointer: coarse)').matches ? 'movil' : 'pc';
/** Paints their own ones for the kind it is now. */
let paintOwn = () => {};

for (const g of groups) {
  const list = el('ul');
  for (const w of g.items) {
    const see = el('a', { target: '_blank', rel: 'noopener' }, el('img', { alt: w.about, loading: 'lazy', decoding: 'async' }));
    const get = el('a', { className: 'get', textContent: WORDS.download });
    get.setAttribute('aria-label', `${WORDS.download}: ${w.name}`);
    const li = el('li', {}, see, el('h4', { textContent: w.name }), get);
    li.dataset.id = w.id;
    list.append(li);
  }
  walls.append(el('section', {}, el('h3', { textContent: g.name }), list));
}

function show() {
  walls.dataset.kind = kind;
  for (const li of walls.querySelectorAll<HTMLElement>('li[data-id]')) {
    const [see, get] = li.querySelectorAll('a');
    const name = `${li.dataset.id}-${kind}`;
    see.href = get.href = `fondos/${name}.png`;
    get.download = `${li.dataset.id!.startsWith('mewleafs') ? '' : 'hojitas-'}${name}.png`;
    li.querySelector('img')!.src = `fondos/vista/${name}.webp`;
  }
  paintOwn();
}

for (const input of document.querySelectorAll<HTMLInputElement>('#walls-kind input')) {
  input.checked = input.value === kind;
  input.onchange = () => ((kind = input.value as Kind), show());
}
sideways($('#stances'), $('#places'));
show();

/** Theirs: from the link they came by, or as they left it. */
async function own() {
  const r = await fetch('hojita.kit.json');
  const kit = r.ok ? readKit(await r.json()) : null;
  if (!kit) return;
  const read = [location.hash.slice(1), kept(KEEP)].map((code) => (code ? readCode(code) : null)).find((c) => c?.ok);
  const choice = fit(kit, read?.ok ? read.choice : []);
  const thumbs = new Thumbs(kit);
  const box = new PhotoBox(thumbs);
  const { paint, PLACES } = await import('./wallpaper.ts');
  const pictures = PLACES.map((place, n) => {
    const picture = el('canvas');
    picture.setAttribute('aria-hidden', 'true');
    const button = el('button', { type: 'button' }, picture, el('span', { textContent: place.name }));
    button.onclick = () => box.open(choice, kind, n, POSE);
    $('#own ul').append(el('li', {}, button));
    return picture;
  });
  void import('./cursors.ts').then(({ showCursors }) => showCursors($('#cursors'), thumbs.stage, choice)).catch(() => ($('#cursors').hidden = true));
  let turn = 0;
  paintOwn = async () => {
    const mine = ++turn;
    for (const [n, c] of pictures.entries()) {
      [c.width, c.height] = kind === 'pc' ? [640, 360] : [360, 780];
      paint(c, thumbs.stage, choice, STANCES[POSE], n);
      // One at a time, so that the page can be used meanwhile.
      await new Promise((done) => setTimeout(done));
      if (mine !== turn) return;
    }
  };
  $('#own').hidden = false;
  paintOwn();
}
// Without it (no WebGL, no connection) there are still the ready-made ones.
own().catch(() => ($('#own').hidden = true));
