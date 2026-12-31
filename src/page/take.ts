/** The wallpapers under the page: the viewer's own first, then the ready-made ones. Pictures come only once somebody scrolls there. */
import { STANCES } from './poses.ts';
import type { Stage } from '../character/index.ts';
import type { Kind } from './wallpaper.ts';
import groups from './wallpapers.json';
import { WORDS } from './words.ts';

const $ = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, more: Partial<HTMLElementTagNameMap[K]> = {}, ...inside: Node[]) => {
  const e = Object.assign(document.createElement(tag), more);
  e.append(...inside);
  return e;
};

export class Take {
  private kind: Kind = matchMedia('(pointer: coarse)').matches ? 'movil' : 'pc';
  private near = false;
  private mine: { stage: Stage; choice: number[] } | null = null;
  private picture = el('canvas');

  /** `make` opens the box where they make their own. */
  constructor(make: (kind: Kind) => void) {
    for (const input of document.querySelectorAll<HTMLInputElement>('#take-kind input')) {
      input.checked = input.value === this.kind;
      input.onchange = () => ((this.kind = input.value as Kind), this.show());
    }
    this.picture.setAttribute('aria-hidden', 'true');
    const button = el('button', { type: 'button', textContent: WORDS.makeMine });
    button.onclick = () => make(this.kind);
    const own = el('li', { className: 'own', id: 'take-own', hidden: true }, this.picture, el('h3', { textContent: WORDS.withYours }), button);
    // The picture opens it as well.
    this.picture.onclick = () => make(this.kind);
    for (const g of groups) {
      const list = el('ul');
      if (g.name === 'Hojitas') list.append(own);
      for (const w of g.items) {
        const see = el('a', { target: '_blank', rel: 'noopener' }, el('img', { alt: w.about, decoding: 'async' }));
        const get = el('a', { className: 'get', textContent: WORDS.download });
        get.setAttribute('aria-label', `${WORDS.download}: ${w.name}`);
        const li = el('li', {}, see, el('h3', { textContent: w.name }), get);
        li.dataset.id = w.id;
        list.append(li);
      }
      if (groups.length > 1) $('#take-lists').append(el('h3', { className: 'group', textContent: g.name }));
      $('#take-lists').append(list);
    }
    this.show();
    // It begins just under the screen, so this is somebody who went there.
    new IntersectionObserver(([e], seen) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      this.near = true;
      this.show();
    }).observe($('#take-lists'));
  }

  /** Theirs, as it is now. */
  wear(stage: Stage, choice: number[]) {
    this.mine = { stage, choice };
    $('#take-own').hidden = false;
    void this.draw();
  }

  private show() {
    const { kind } = this;
    $('#take-lists').dataset.kind = kind;
    for (const li of document.querySelectorAll<HTMLElement>('#take-lists li[data-id]')) {
      const [see, get] = li.querySelectorAll('a');
      const name = `${li.dataset.id}-${kind}`;
      see.href = get.href = `fondos/${name}.png`;
      get.download = `hojitas-${name}.png`;
      if (this.near) li.querySelector('img')!.src = `fondos/vista/${name}.webp`;
    }
    void this.draw();
  }

  private async draw() {
    if (!this.near || !this.mine) return;
    const { paint } = await import('./wallpaper.ts');
    const { picture, mine, kind } = this;
    [picture.width, picture.height] = kind === 'pc' ? [640, 360] : [360, 780];
    paint(picture, mine.stage, mine.choice, STANCES[1], 0);
  }
}
