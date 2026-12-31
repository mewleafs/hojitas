/**
 * `pnpm wallpapers:add <folder>`: puts a set of finished pictures on the page, above the others, or in
 * place of the set with the same name. The folder has `list.json` (a `Group`: a name, and an id, a name
 * and what is on it for each) and for each `movil/<id>.png` and `pc/<id>.png`. See docs/wallpapers.md.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { browse } from './browser.ts';
import { keep, KINDS, putGroup, readList, type Group } from './wallpaper-files.ts';

const folder = process.argv[2];
if (!folder) throw new Error('Which folder?');
const group: Group = JSON.parse(await readFile(join(folder, 'list.json'), 'utf8'));
const taken = (await readList()).filter((g) => g.name !== group.name).flatMap((g) => g.items.map((w) => w.id));
for (const { id } of group.items) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`"${id}" goes into an address: only small letters, digits and dashes.`);
  if (taken.includes(id)) throw new Error(`Another set has "${id}" already.`);
}
// All of them first: half a set never gets onto the page.
const files = await Promise.all(group.items.flatMap(({ id }) => KINDS.map(async (kind) => ({ id, kind, png: await readFile(join(folder, kind, `${id}.png`)) }))));
await browse(async (page) => {
  await page.goto('data:text/html,');
  for (const { id, kind, png } of files) await keep(page, id, kind, png);
});
await putGroup(group);
