/** The box where they choose how their Hojita's picture or wallpaper is, see it and keep it. */
import { fileOf, photo } from './photo.ts';
import { STANCES } from './poses.ts';
import { sign } from './sign.ts';
import type { Thumbs } from './thumbs.ts';
import type { Kind } from './wallpaper.ts';
import { WORDS } from './words.ts';

const $ = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q)!;

export class PhotoBox {
  private box = $<HTMLDialogElement>('#photo-box');
  private hill = $<HTMLInputElement>('#photo-hill');
  private thumbs: Thumbs;
  private choice: number[] = [];
  private stance = 0;
  /** A wallpaper for that screen, or only a picture. */
  private kind: Kind | '' = '';
  private place = 0;
  private url = '';
  /** The picture asked for last: one that comes later than a newer one is left out. */
  private asked = 0;

  constructor(thumbs: Thumbs) {
    this.thumbs = thumbs;
    this.row($('#stances'), STANCES, (n) => (this.stance = n));
    for (const input of document.querySelectorAll<HTMLInputElement>('#photo-kind input')) input.onchange = () => ((this.kind = input.value as Kind | ''), void this.show());
    this.hill.onchange = () => void this.take();
    $('#photo-close').onclick = () => this.box.close();
    this.box.onclick = (e) => {
      if (e.target === this.box) this.box.close();
    };
  }

  /** Things to choose from, each with a small picture. */
  private row(to: HTMLElement, things: { name: string }[], chosen: (n: number) => void) {
    to.append(
      ...things.map((s, n) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        Object.assign(input, { type: 'radio', name: to.id, checked: !n });
        input.onchange = () => {
          chosen(n);
          label.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
          void this.take();
        };
        const picture = document.createElement('canvas');
        picture.setAttribute('aria-hidden', 'true');
        const name = document.createElement('span');
        name.textContent = s.name;
        label.append(input, picture, name);
        return label;
      }),
    );
  }

  open(choice: number[], kind: Kind | '' = '') {
    this.choice = choice;
    this.kind = kind;
    $<HTMLInputElement>(`#photo-kind input[value='${kind}']`).checked = true;
    this.box.showModal();
    this.box.scrollTop = 0;
    this.box.querySelectorAll<HTMLCanvasElement>('#stances canvas').forEach((c, n) => this.thumbs.stand(c, STANCES[n], choice));
    void this.show();
  }

  /** For the kind it is now. */
  private async show() {
    const { kind } = this;
    this.box.dataset.kind = kind;
    $('#places').hidden = !kind;
    $('#photo-hill-label').hidden = !!kind;
    void this.take();
    if (!kind) return;
    try {
      const { paint, PLACES } = await import('./wallpaper.ts');
      const row = $('#places');
      if (!row.querySelector('canvas')) this.row(row, PLACES, (n) => (this.place = n));
      if (kind !== this.kind) return;
      row.querySelectorAll('canvas').forEach((c, n) => {
        [c.width, c.height] = kind === 'pc' ? [320, 180] : [180, 390];
        paint(c, this.thumbs.stage, this.choice, STANCES[0], n);
      });
    } catch {
      // `take` says it.
    }
  }

  /** The picture as it is chosen now. */
  private async file(): Promise<File> {
    const { kind, place, choice, hill } = this;
    const stance = STANCES[this.stance];
    const { stage } = this.thumbs;
    if (!kind) return new File([await photo(stage, choice, stance, hill.checked)], hill.checked ? 'hojita.png' : 'hojita-sin-fondo.png', { type: 'image/png' });
    const { paint, sizeOf, PLACES } = await import('./wallpaper.ts');
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = sizeOf(kind);
    paint(canvas, stage, choice, stance, place);
    await sign(canvas);
    return new File([await fileOf(canvas)], `mi-hojita-${PLACES[place].id}-${kind}.png`, { type: 'image/png' });
  }

  private async take() {
    const asked = ++this.asked;
    let file: File | null = null;
    try {
      file = await this.file();
    } catch {
      // Told below.
    }
    if (asked !== this.asked) return;
    $('#photo-error').textContent = file ? '' : WORDS.noPhoto;
    $('#photo').hidden = $('.photo-do').hidden = !file;
    if (!file) return;
    URL.revokeObjectURL(this.url);
    this.url = URL.createObjectURL(file);
    const picture = $<HTMLImageElement>('#photo');
    picture.src = this.url;
    picture.classList.toggle('alone', !this.kind && !this.hill.checked);
    const save = $<HTMLAnchorElement>('#photo-save');
    save.href = this.url;
    save.download = file.name;
    const files = [file];
    const send = $('#photo-send');
    send.hidden = !navigator.canShare?.({ files });
    // Closing the phone's own box without sending it is fine.
    send.onclick = () => void navigator.share({ files }).catch(() => {});
  }
}
