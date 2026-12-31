/**
 * A set of cursors for Windows as a zip:
 *
 *     node scripts/make-cursors.ts <file.zip> "<name>" <folder in Windows> [H… code | folder of pictures]
 *
 * With `--look` a picture of all of them is saved instead (`<file.png>`, then the same). A folder of
 * pictures is somebody else than a Hojita: see-through PNGs called like the acts in `src/cursors/draw.ts`.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
import { browse } from './browser.ts';

const look = process.argv.includes('--look');
const query = process.argv.find((a) => a.startsWith('--query='))?.slice(8) ?? '';
const [file, name = 'Hojita', folder = 'Hojita', who = ''] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!file) throw new Error('Say which file to write.');
const pictures = who && statSync(who, { throwIfNoEntry: false })?.isDirectory() ? who : '';
const server = await createServer({ server: { port: 1442, strictPort: false, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
try {
  await browse(async (page) => {
    page.on('Runtime.exceptionThrown', (e) => console.error(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text));
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 900, deviceScaleFactor: 1, mobile: false });
    await page.goto(new URL(`cursors.html?${query}${pictures ? '' : `&code=${who}`}`, server.resolvedUrls!.local[0]).href);
    for (let i = 0; !(await page.run('document.body.dataset.done')); i++) {
      if (i > 600) throw new Error('The page did not finish.');
      await new Promise((r) => setTimeout(r, 100));
    }
    if (pictures) {
      const files = Object.fromEntries(readdirSync(pictures).filter((f) => f.endsWith('.png')).map((f) => [f.slice(0, -4), `data:image/png;base64,${readFileSync(join(pictures, f)).toString('base64')}`]));
      await page.run(`window.use(${JSON.stringify(files)})`);
    }
    if (look) {
      const height = await page.run<number>('Math.ceil(document.body.getBoundingClientRect().height)');
      const { data } = await page.send('Page.captureScreenshot', { captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1500, height, scale: 1 } });
      writeFileSync(file, Buffer.from(data, 'base64'));
    } else {
      const from = Date.now();
      writeFileSync(file, Buffer.from(await page.run<string>(`window.set(${JSON.stringify(name)}, ${JSON.stringify(folder)})`), 'base64'));
      console.log(`${file}: ${Math.round(statSync(file).size / 1024)} KB in ${((Date.now() - from) / 1000).toFixed(1)} s`);
    }
  });
} finally {
  await server.close();
}
