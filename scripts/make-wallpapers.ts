/** `pnpm wallpapers [name]...`: paints the ready-made ones again (src/making/scenes.ts) into public/fondos, all or only those. */
import { createServer } from 'vite';
import { browse } from './browser.ts';
import { keep, KINDS, putGroup, type Wallpaper } from './wallpaper-files.ts';

const only = process.argv.slice(2);
const server = await createServer({ server: { port: 1441, strictPort: false, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
try {
  await browse(async (page) => {
    await page.goto(new URL('wallpapers.html', server.resolvedUrls!.local[0]).href);
    while (!(await page.run('document.body.dataset.done'))) await new Promise((r) => setTimeout(r, 100));
    const all = await page.run<Wallpaper[]>('window.scenes');
    for (const { id } of all.filter((s) => !only.length || only.includes(s.id)))
      for (const kind of KINDS) await keep(page, id, kind, Buffer.from((await page.run<string>(`window.wallpaper('${id}', '${kind}')`)).split(',')[1], 'base64'));
    await putGroup({ name: 'Hojitas', items: all });
  });
} finally {
  await server.close();
}
