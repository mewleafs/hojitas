/** The box where they choose how their Hojita's picture is, see it and keep it. */
import type { Kit } from '../character/index.ts';
import { photo } from './photo.ts';
import { STANCES } from './poses.ts';
import type { Thumbs } from './thumbs.ts';
import { WORDS } from './words.ts';

const $ = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q)!;

export class PhotoBox {
  private box = $<HTMLDialogElement>('#photo-box');
  private hill = $<HTMLInputElement>('#photo-hill');
  private thumbs: Thumbs;
  private kit: Kit;
  private choice: number[] = [];
  private stance = 0;
  private url = '';
  /** The picture asked for last: one that comes later than a newer one is left out. */
  private asked = 0;

  constructor(kit: Kit, thumbs: Thumbs) {
    this.kit = kit;
    this.thumbs = thumbs;
    $('#stances').append(
      ...STANCES.map((s, n) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        Object.assign(input, { type: 'radio', name: 'stance', checked: n === this.stance });
        input.onchange = () => {
          this.stance = n;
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
    this.hill.onchange = () => void this.take();
    $('#photo-close').onclick = () => this.box.close();
    this.box.onclick = (e) => {
      if (e.target === this.box) this.box.close();
    };
  }

  open(choice: number[]) {
    this.choice = choice;
    this.box.showModal();
    this.box.querySelectorAll('canvas').forEach((c, n) => this.thumbs.stand(c, STANCES[n], choice));
    void this.take();
  }

  private async take() {
    const asked = ++this.asked;
    const background = this.hill.checked;
    let file: File | null = null;
    try {
      file = new File([await photo(this.thumbs.stage, this.kit, this.choice, STANCES[this.stance], background)], background ? 'hojita.png' : 'hojita-sin-fondo.png', { type: 'image/png' });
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
    picture.classList.toggle('alone', !background);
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
