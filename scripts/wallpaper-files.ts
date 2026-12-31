/** The wallpapers' files and list, for the scripts that make and add them. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import type { Page } from './browser.ts';

export type Kind = 'movil' | 'pc';
export interface Wallpaper {
  id: string;
  name: string;
  /** What is on it, for whoever can't see it. */
  about: string;
}
/** The first group is on top. Their names are shown once there is more than one. */
export interface Group {
  name: string;
  items: Wallpaper[];
}

const FILES = 'public/fondos';
const LIST = 'src/page/wallpapers.json';
export const KINDS: Kind[] = ['movil', 'pc'];

export const readList = async (): Promise<Group[]> => JSON.parse(await readFile(LIST, 'utf8').catch(() => '[]'));

/** In place of the group with that name, or as a new one before the others. */
export async function putGroup(group: Group) {
  const list = await readList();
  const at = list.findIndex((g) => g.name === group.name);
  if (at < 0) list.unshift(group);
  else list[at] = group;
  await writeFile(LIST, `${JSON.stringify(list, null, 2)}\n`);
}

/** Keeps a finished picture, and the small one the page shows. */
export async function keep(page: Page, id: string, kind: Kind, png: Buffer) {
  await mkdir(`${FILES}/vista`, { recursive: true });
  await writeFile(`${FILES}/${id}-${kind}.png`, png);
  const small = await page.run<string>(`(async () => {
    const picture = await createImageBitmap(await (await fetch('data:image/png;base64,${png.toString('base64')}')).blob());
    const width = ${kind === 'pc' ? 640 : 360};
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = Math.round((picture.height / picture.width) * width);
    const c = canvas.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', 0.82);
  })()`);
  const view = Buffer.from(small.split(',')[1], 'base64');
  await writeFile(`${FILES}/vista/${id}-${kind}.webp`, view);
  console.log(`${id}-${kind}: ${Math.round(png.length / 1024)} KB, on the page ${Math.round(view.length / 1024)} KB`);
}
