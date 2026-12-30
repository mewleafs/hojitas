import { choose, fit, missing, readCode, readKit, writeCode, type Kit } from '../character/index.ts';
import { Alive } from './alive.ts';
import { photo } from './photo.ts';
import { Thumbs } from './thumbs.ts';
import { hasLocked, readPasted } from './won.ts';
import { WORDS } from './words.ts';

const $ = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const canvas = $<HTMLCanvasElement>('#hojita');
const KEEP = 'hojita';
const KEEP_WON = 'hojita-won';

/** A page inside an app may not be allowed to keep anything. */
const kept = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const keep = (key: string, v: string) => {
  try {
    localStorage.setItem(key, v);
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
let copied: 'no' | 'yes' | 'byHand' | 'linkByHand' = 'no';
let noPhoto = false;
let calm = 0;
let calmShare = 0;
/** The level reached on each of the kit's tracks. */
let levels: number[] = [];
/** They just came with what they won. */
let welcome: 'welcome' | 'loaded' | null = null;
/** Somebody else's, from a link they shared. */
let guest: number[] | null = null;

/** What an option still needs from them, or nothing when it's theirs. */
const needOf = (slot: number, option: number) => missing(kit!, kit!.slots.map((_, i) => (i === slot ? option : 0)), levels)[0];
/** The choice without what isn't theirs. */
const theirs = (to: number[]) => to.map((n, i) => (needOf(i, n) ? 0 : n));
const fill = (text: string, words: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k) => String(words[k]));

const command = () => `!${kit?.command ?? 'hojita'} ${writeCode(choice)}`;

const link = () => `${location.origin}${location.pathname}#${writeCode(choice)}`;

function chosen(k: Kit, code: string | null): number[] | null {
  const read = code ? readCode(code) : null;
  return read?.ok ? fit(k, read.choice) : null;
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

/** What to do for a locked part, over it. */
let told: HTMLElement | null = null;
function tell(label: HTMLElement | null) {
  told = label;
  const tip = $('#tip');
  tip.hidden = !label;
  if (!label) return;
  tip.querySelector('b')!.textContent = label.dataset.todo!;
  tip.querySelector('span')!.textContent = label.dataset.level!;
  const at = label.querySelector('canvas')!.getBoundingClientRect();
  const middle = at.width ? at.left + at.width / 2 : label.getBoundingClientRect().left + label.offsetWidth / 2;
  const left = Math.max(12, Math.min(document.documentElement.clientWidth - tip.offsetWidth - 12, middle - tip.offsetWidth / 2));
  tip.style.left = `${left}px`;
  tip.style.top = `${(at.width ? at.top : label.getBoundingClientRect().top) - tip.offsetHeight - 12}px`;
  tip.style.setProperty('--tail', `${Math.max(18, Math.min(tip.offsetWidth - 18, middle - left))}px`);
}

function drawOptions() {
  if (!kit) return;
  tell(null);
  const slot = kit.slots[open];
  const legend = document.createElement('legend');
  legend.textContent = slot.name;
  $('#options').replaceChildren(
    legend,
    ...slot.options.map((o, n) => {
      const need = needOf(open, n);
      const label = document.createElement('label');
      const input = document.createElement('input');
      Object.assign(input, { type: 'radio', name: slot.id, value: String(n), checked: choice[open] === n });
      // Not `onchange`: the leaves already chosen, hidden by a hat, come back with a click too.
      input.onclick = (e) => {
        if (need) return e.preventDefault(), tell(label);
        change(choose(kit!, choice, open, n));
        middle($('#options'), label, 'smooth');
      };
      const picture = document.createElement('canvas');
      picture.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      name.textContent = o.name;
      label.append(input, picture, name);
      if (need) {
        label.className = 'shut';
        input.setAttribute('aria-disabled', 'true');
        label.append($<HTMLTemplateElement>('#lock').content.cloneNode(true));
        const count = need.track.counts[need.level - 1];
        label.dataset.todo = fill(need.track.todo[count > 1 ? 1 : 0], { n: count });
        label.dataset.level = `${fill(WORDS.level, { track: need.track.name, level: need.level })}${need.reached ? ` ${fill(WORDS.reached, { level: need.reached })}` : ''}`;
        const how = document.createElement('i');
        how.textContent = `. ${label.dataset.todo}. ${label.dataset.level}`;
        label.append(how);
        label.onpointerenter = (e) => e.pointerType === 'mouse' && tell(label);
        label.onpointerleave = (e) => e.pointerType === 'mouse' && tell(null);
        input.onfocus = () => input.matches(':focus-visible') && tell(label);
        input.onblur = () => tell(null);
      }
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
  document.body.classList.toggle('guest', !!guest);
  $('#won').hidden = !kit || !hasLocked(kit);
  $('#copy').classList.toggle('done', copied === 'yes');
  $('#copy-label').textContent = guest ? t.mine : copied === 'yes' ? t.copied : t.copy;
  $('#share-label').textContent = t.share;
  $('#code').textContent = command();
  $('#next').textContent = guest ? t.guest : noPhoto ? t.noPhoto : copied === 'yes' ? t.nextNow : copied === 'byHand' || copied === 'linkByHand' ? t[copied] : welcome ? t[welcome] : t.next;
  const hand = $<HTMLInputElement>('#by-hand');
  hand.hidden = copied !== 'byHand' && copied !== 'linkByHand';
  hand.value = copied === 'linkByHand' ? link() : command();
  $('#trouble').hidden = !trouble;
  $('#trouble').textContent = trouble ? t[trouble] : '';
  for (const b of document.querySelectorAll<HTMLButtonElement>('#copy, #random, #share')) b.disabled = !kit;
  if (kit) canvas.setAttribute('aria-label', t.picture.replace('{parts}', kit.slots.flatMap((s, i) => (s.options[(guest ?? choice)[i]].id === 'none' ? [] : [`${s.name}: ${s.options[(guest ?? choice)[i]].name}`])).join(', ')));
}

function change(to: number[]) {
  if (!kit) return;
  choice = fit(kit, to);
  copied = 'no';
  noPhoto = false;
  welcome = null;
  keep(KEEP, writeCode(choice));
  alive?.wear(choice);
  drawPictures();
  show();
}

function random() {
  if (!kit) return;
  const now = String(choice);
  let to = choice;
  // Every part at once is too much: what can be left out often is. Only what they can use.
  const can = kit.slots.map((s, i) => s.options.map((_, n) => n).filter((n) => !needOf(i, n)));
  while (String(to) === now) to = fit(kit, kit.slots.map((s, i) => (s.options[0].id === 'none' && Math.random() < 0.55 ? 0 : can[i][Math.floor(Math.random() * can[i].length)])));
  change(to);
  drawOptions();
}

/** Browsers inside apps often have only the old way. */
function copyOldWay(text: string): boolean {
  const hand = $<HTMLInputElement>('#by-hand');
  hand.hidden = false;
  hand.value = text;
  hand.select();
  const ok = document.execCommand('copy');
  hand.hidden = true;
  return ok;
}

/** Where to paste the code from chat. */
function openWon(error = '') {
  $('#won-error').textContent = error;
  const box = $<HTMLDialogElement>('#won-box');
  if (!box.open) box.showModal();
}

/** Takes in a code from chat; what's wrong with it, or nothing. */
function use(text: string): string {
  const got = kit && readPasted(kit, text);
  if (!got) return WORDS.wonTypo;
  if (got.won) {
    levels = got.won.levels;
    keep(KEEP_WON, got.won.code);
  }
  choice = theirs(got.look ? fit(kit!, got.look) : choice);
  if (got.look) keep(KEEP, writeCode(choice));
  alive?.wear(choice);
  welcome = got.won ? 'welcome' : 'loaded';
  copied = 'no';
  return '';
}

/** Whether it could. */
const toClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyOldWay(text);
  }
};

/** A link that shows this Hojita to anybody: the phone's own way to send it, or copied. */
async function share() {
  noPhoto = false;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      return await navigator.share({ title: WORDS.shareTitle, url: link() });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const ok = await toClipboard(link());
  copied = ok ? 'no' : 'linkByHand';
  show();
  if (!ok) return $<HTMLInputElement>('#by-hand').select();
  clearTimeout(calmShare);
  $('#share-label').textContent = WORDS.shared;
  calmShare = window.setTimeout(() => ($('#share-label').textContent = WORDS.share), 2500);
}

function shareMenu(on: boolean) {
  $('#share-menu').hidden = !on;
  $('#share').setAttribute('aria-expanded', String(on));
}

/** The picture in the box, until the next one. */
let photoUrl = '';
/** A picture to keep: saved at once with a mouse. On a phone it's shown first, as browsers inside apps often can't save a file. */
async function takePhoto(background: boolean) {
  if (!thumbs) return;
  let file: File;
  try {
    file = new File([await photo(thumbs.stage, choice, background)], background ? 'hojita.png' : 'hojita-sin-fondo.png', { type: 'image/png' });
  } catch {
    noPhoto = true;
    return show();
  }
  noPhoto = false;
  show();
  URL.revokeObjectURL(photoUrl);
  photoUrl = URL.createObjectURL(file);
  const save = $<HTMLAnchorElement>('#photo-save');
  save.href = photoUrl;
  save.download = file.name;
  if (!matchMedia('(pointer: coarse)').matches) return save.click();
  $<HTMLImageElement>('#photo').src = photoUrl;
  const send = $('#photo-send');
  send.hidden = !navigator.canShare?.({ files: [file] });
  // Closing the phone's own box without sending it is fine.
  send.onclick = () => void navigator.share({ files: [file] }).catch(() => {});
  $<HTMLDialogElement>('#photo-box').showModal();
}

/** From somebody else's to their own. */
function leave() {
  guest = null;
  history.replaceState(null, '', location.pathname);
  alive?.wear(choice);
  show();
  drawOptions();
}

async function copy() {
  if (guest) return leave();
  noPhoto = false;
  clearTimeout(calm);
  if (await toClipboard(command())) {
    copied = 'yes';
    calm = window.setTimeout(() => {
      $('#copy').classList.remove('done');
      $('#copy-label').textContent = WORDS.copy;
    }, 2500);
  } else {
    copied = 'byHand';
  }
  show();
  alive?.cheer();
  if (copied === 'byHand') $<HTMLInputElement>('#by-hand').select();
}

// A mouse's wheel only goes up and down; the rows go sideways.
for (const row of [$('#tabs'), $('#options')])
  row.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || row.scrollWidth <= row.clientWidth) return;
      e.preventDefault();
      row.scrollLeft += e.deltaMode ? e.deltaY * 40 : e.deltaY;
    },
    { passive: false },
  );
// A tap anywhere else, or the page moving, puts what was told away.
addEventListener('pointerdown', (e) => !(e.target as Element).closest('.shut') && tell(null));
addEventListener('keydown', (e) => e.key === 'Escape' && tell(null));
addEventListener('scroll', () => tell(null), { passive: true });
$('#options').addEventListener('scroll', () => told && tell(told), { passive: true });
$('#random').onclick = random;
$('#share').onclick = () => shareMenu($('#share-menu').hidden);
$('#share-link').onclick = () => (shareMenu(false), void share());
$('#photo-hill').onclick = () => (shareMenu(false), void takePhoto(true));
$('#photo-alone').onclick = () => (shareMenu(false), void takePhoto(false));
addEventListener('pointerdown', (e) => !(e.target as Element).closest('#share, #share-menu') && shareMenu(false));
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || $('#share-menu').hidden) return;
  shareMenu(false);
  $('#share').focus();
});
addEventListener('hashchange', () => location.reload());
$('#photo-close').onclick = () => $<HTMLDialogElement>('#photo-box').close();
$('#photo-box').onclick = (e) => {
  if (e.target === e.currentTarget) $<HTMLDialogElement>('#photo-box').close();
};
$('#won').onclick = () => openWon();
$('#won-close').onclick = () => $<HTMLDialogElement>('#won-box').close();
$('#won-box').onclick = (e) => {
  if (e.target === e.currentTarget) $<HTMLDialogElement>('#won-box').close();
};
$('#won-form').onsubmit = (e) => {
  e.preventDefault();
  const input = $<HTMLInputElement>('#won-code');
  const error = use(input.value);
  $('#won-error').textContent = error;
  if (error) return input.focus();
  input.value = '';
  $<HTMLDialogElement>('#won-box').close();
  drawOptions();
  show();
  alive?.cheer();
};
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
  choice = chosen(kit, kept(KEEP)) ?? fit(kit, []);
  // The link from chat has their codes: kept, and taken off the address.
  const won = new URLSearchParams(location.search).has('u') || new URLSearchParams(location.search).has('h') ? location.search : '';
  const before = kept(KEEP_WON);
  if (before) use(before);
  choice = theirs(choice);
  welcome = null;
  const error = won ? use(won) : '';
  if (won) history.replaceState(null, '', location.pathname);
  else guest = chosen(kit, location.hash.slice(1));
  if (error && hasLocked(kit)) openWon(error);
  try {
    alive = new Alive(canvas, kit);
    const head = $('.scene header');
    new ResizeObserver(() => (alive!.top = head.clientHeight)).observe(head);
    alive.wear(guest ?? choice);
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
