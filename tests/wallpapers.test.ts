import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const groups: { name: string; items: { id: string; name: string; about: string }[] }[] = JSON.parse(readFileSync('src/page/wallpapers.json', 'utf8'));
const items = groups.flatMap((g) => g.items);

test('every wallpaper has its four files, and no file is there without being on the page', () => {
  const pictures = items.flatMap(({ id }) => [`${id}-movil`, `${id}-pc`]);
  assert.equal(new Set(pictures).size, pictures.length);
  const files = (folder: string) => readdirSync(folder, { withFileTypes: true }).filter((f) => f.isFile()).map((f) => f.name).sort();
  assert.deepEqual(files('public/fondos'), pictures.map((p) => `${p}.png`).sort());
  assert.deepEqual(files('public/fondos/vista'), pictures.map((p) => `${p}.webp`).sort());
});

test('they are as large as a phone and a PC need, and the small ones are small', () => {
  for (const { id } of items)
    for (const [kind, w, h] of [['movil', 1440, 3120], ['pc', 3840, 2160]] as const) {
      const png = readFileSync(`public/fondos/${id}-${kind}.png`);
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [w, h], `${id}-${kind}`);
      assert.ok(readFileSync(`public/fondos/vista/${id}-${kind}.webp`).length < 60_000, `${id}-${kind} on the page`);
    }
});

test('each says what is on it', () => {
  for (const w of items) assert.ok(w.name && w.about.length > 20, w.id);
});
