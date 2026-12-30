import { choose, fit, missing, readCode, readKit, writeCode, type Kit } from '../character/index.ts';
import { Alive } from './alive.ts';
import { Thumbs } from './thumbs.ts';
import { hasLocked, levelsIn } from './won.ts';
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
let copied: 'no' | 'yes' | 'byHand' = 'no';
let calm = 0;
/** The level reached on each of the kit's tracks. */
let levels: number[] = [];
/** They just came with what they won. */
let welcome = false;

const locked = (to = choice) => (kit ? missing(kit, to, levels) : []);
const fill = (text: string, words: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k) => String(words[k]));

const command = () => `!${kit?.command ?? 'hojita'} ${writeCode(choice)}`;

/** The choice in the address (`#HJRN`), or the one made here last time. */
function begin(k: Kit): number[] {
  for (const text of [location.hash.slice(1), kept(KEEP)]) {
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
      // Not `onchange`: the leaves already chosen, hidden by a hat, come back with a click too.
      input.onclick = () => {
        change(choose(kit!, choice, open, n));
        middle($('#options'), label, 'smooth');
      };
      const picture = document.createElement('canvas');
      picture.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      name.textContent = o.name;
      label.append(input, picture, name);
      const [need] = o.needs ? missing(kit!, kit!.slots.map((_, i) => (i === open ? n : 0)), levels) : [];
      if (need) {
        label.append($<HTMLTemplateElement>('#lock').content.cloneNode(true));
        const how = document.createElement('i');
        how.textContent = fill(WORDS.locked, { track: need.track.name, level: need.level });
        label.append(how);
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
  const needs = locked();
  $('#won').hidden = !kit || !hasLocked(kit);
  $('#copy').classList.toggle('done', copied === 'yes');
  $('#copy').classList.toggle('locked', !!needs.length);
  $('#copy-label').textContent = needs.length ? (needs.length > 1 ? fill(t.toWinMany, { n: needs.length }) : t.toWin) : copied === 'yes' ? t.copied : t.copy;
  $('#code').textContent = needs.length ? needs.map((n) => n.option.name).join(', ') : command();
  $('#next').textContent = needs.length
    ? needs.length > 1
      ? t.howMany
      : fill(t.how, { part: needs[0].option.name, track: needs[0].track.name, level: needs[0].level, how: needs[0].track.how })
    : copied === 'yes'
      ? t.nextNow
      : copied === 'byHand'
        ? t.byHand
        : welcome
          ? t.welcome
          : t.next;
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
  welcome = false;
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
  const theirs = kit.slots.map((s, i) => s.options.map((_, n) => n).filter((n) => !locked(kit!.slots.map((_, j) => (j === i ? n : 0))).length));
  while (String(to) === now) to = fit(kit, kit.slots.map((s, i) => (s.options[0].id === 'none' && Math.random() < 0.55 ? 0 : theirs[i][Math.floor(Math.random() * theirs[i].length)])));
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

/** What's left to win of what they're wearing, and where to paste the code from chat. */
function openWon(error = '') {
  const needs = locked();
  $('#needs').replaceChildren(
    ...needs.map((n) => {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = n.option.name;
      li.append(b, ` ${fill(WORDS.need, { track: n.track.name, level: n.level, how: n.track.how })}${n.reached ? ` ${fill(WORDS.reached, { level: n.reached })}` : ''}`);
      return li;
    }),
  );
  $('#won-error').textContent = error;
  const box = $<HTMLDialogElement>('#won-box');
  if (!box.open) box.showModal();
}

/** Takes in a code from chat; what's wrong with it, or nothing. */
function use(text: string): string {
  const got = kit && levelsIn(kit, text);
  if (!got) return WORDS.wonTypo;
  if (got === 'hojita') return WORDS.wonHojita;
  levels = got;
  welcome = true;
  copied = 'no';
  keep(KEEP_WON, text);
  return '';
}

async function copy() {
  if (locked().length) return openWon();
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
$('#random').onclick = random;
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
  choice = begin(kit);
  // The link from chat has their code: kept, and taken off the address.
  const link = new URLSearchParams(location.search).get('u');
  const before = kept(KEEP_WON);
  if (before) use(before);
  welcome = false;
  const error = link ? use(link) : '';
  if (link) history.replaceState(null, '', location.pathname + location.hash);
  if (!hasLocked(kit)) welcome = false;
  else if (error) openWon(error);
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
