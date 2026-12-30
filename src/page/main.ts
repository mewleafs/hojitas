import { choose, fit, readCode, readKit, writeCode, type Kit } from '../character/index.ts';
import { Alive } from './alive.ts';
import { Thumbs } from './thumbs.ts';
import { WORDS } from './words.ts';

const $ = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const canvas = $<HTMLCanvasElement>('#hojita');
const KEEP = 'hojita';

/** A page inside an app may not be allowed to keep anything. */
const kept = () => {
  try {
    return localStorage.getItem(KEEP);
  } catch {
    return null;
  }
};
const keep = (v: string) => {
  try {
    localStorage.setItem(KEEP, v);
  } catch {
    // It works the same, only without remembering.
  }
};

let kit: Kit | null = null;
let alive: Alive | null = null;
let thumbs: Thumbs | null = null;
let choice: number[] = [];
let open = 0;
let trouble: 'noDraw' | 'noKit' | null = null;
let copied: 'no' | 'yes' | 'byHand' = 'no';
let calm = 0;

const command = () => `!${kit?.command ?? 'hojita'} ${writeCode(choice)}`;

/** The choice in the address (`#HJRN`), or the one made here last time. */
function begin(k: Kit): number[] {
  for (const text of [location.hash.slice(1), kept()]) {
    const read = text ? readCode(text) : null;
    if (read?.ok) return fit(k, read.choice);
  }
  return fit(k, []);
}

/** Scrolls a row so that one of its things is in the middle. */
const middle = (row: HTMLElement, el: HTMLElement, behavior: ScrollBehavior) => row.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - row.clientWidth / 2, behavior });

function drawTabs() {
  $('#tabs').replaceChildren(
    ...kit!.slots.map((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = s.name;
      b.setAttribute('aria-pressed', String(i === open));
      b.onclick = () => {
        open = i;
        [...$('#tabs').children].forEach((el, n) => el.setAttribute('aria-pressed', String(n === i)));
        middle($('#tabs'), b, 'smooth');
        drawOptions();
      };
      return b;
    }),
  );
}

function drawOptions() {
  if (!kit) return;
  const slot = kit.slots[open];
  const legend = document.createElement('legend');
  legend.textContent = slot.name;
  $('#options').replaceChildren(
    legend,
    ...slot.options.map((o, n) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      Object.assign(input, { type: 'radio', name: slot.id, value: String(n), checked: choice[open] === n });
      input.onchange = () => change(choose(kit!, choice, open, n));
      const picture = document.createElement('canvas');
      picture.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      name.textContent = o.name;
      label.append(input, picture, name);
      return label;
    }),
  );
  middle($('#options'), $('#options input:checked').parentElement!, 'instant');
  drawPictures();
}

/** Each option on the Hojita as it is now. */
function drawPictures() {
  document.querySelectorAll<HTMLCanvasElement>('#options canvas').forEach((c, n) => thumbs?.draw(c, open, choose(kit!, choice, open, n)));
}

function show() {
  const t = WORDS;
  $('#code').textContent = command();
  $('#copy').classList.toggle('done', copied === 'yes');
  $('#copy-label').textContent = copied === 'yes' ? t.copied : t.copy;
  $('#next').textContent = copied === 'yes' ? t.nextNow : copied === 'byHand' ? t.byHand : t.next;
  const hand = $<HTMLInputElement>('#by-hand');
  hand.hidden = copied !== 'byHand';
  hand.value = command();
  $('#trouble').hidden = !trouble;
  $('#trouble').textContent = trouble ? t[trouble] : '';
  for (const b of document.querySelectorAll<HTMLButtonElement>('#copy, #random')) b.disabled = !kit;
  if (kit) canvas.setAttribute('aria-label', t.picture.replace('{parts}', kit.slots.flatMap((s, i) => (s.options[choice[i]].id === 'none' ? [] : [`${s.name}: ${s.options[choice[i]].name}`])).join(', ')));
}

function change(to: number[]) {
  if (!kit) return;
  choice = fit(kit, to);
  copied = 'no';
  keep(writeCode(choice));
  alive?.wear(choice);
  drawPictures();
  show();
}

function random() {
  if (!kit) return;
  const now = String(choice);
  let to = choice;
  // Every part at once is too much: what can be left out often is.
  while (String(to) === now) to = fit(kit, kit.slots.map((s) => (s.options[0].id === 'none' && Math.random() < 0.55 ? 0 : Math.floor(Math.random() * s.options.length))));
  change(to);
  drawOptions();
}

/** Browsers inside apps often have only the old way. */
function copyOldWay(): boolean {
  const hand = $<HTMLInputElement>('#by-hand');
  hand.hidden = false;
  hand.value = command();
  hand.select();
  const ok = document.execCommand('copy');
  hand.hidden = true;
  return ok;
}

async function copy() {
  clearTimeout(calm);
  try {
    await navigator.clipboard.writeText(command()).catch(() => {
      if (!copyOldWay()) throw new Error('not allowed');
    });
    copied = 'yes';
    calm = window.setTimeout(() => {
      $('#copy').classList.remove('done');
      $('#copy-label').textContent = WORDS.copy;
    }, 2500);
  } catch {
    copied = 'byHand';
  }
  show();
  alive?.cheer();
  if (copied === 'byHand') $<HTMLInputElement>('#by-hand').select();
}

$('#random').onclick = random;
$('#copy').onclick = () => void copy();
canvas.onclick = () => alive?.cheer();

show();
try {
  const r = await fetch('hojita.kit.json');
  kit = r.ok ? readKit(await r.json()) : null;
} catch {
  kit = null;
}
if (!kit) trouble = 'noKit';
else {
  choice = begin(kit);
  try {
    alive = new Alive(canvas, kit);
    const head = $('.scene header');
    new ResizeObserver(() => (alive!.top = head.clientHeight)).observe(head);
    alive.wear(choice);
    thumbs = new Thumbs(kit);
  } catch {
    trouble = 'noDraw';
    document.body.classList.add('no-pictures');
  }
  drawTabs();
  drawOptions();
  let wide = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== wide) drawPictures();
    wide = innerWidth;
  });
}
show();
