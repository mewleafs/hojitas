/** The installed Chrome or Edge without a window, driven from a script. It has a folder of its own, so it never touches anybody's open browser. */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PLACES = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

export interface Page {
  send(method: string, params?: object): Promise<any>;
  on(method: string, what: (params: any) => void): void;
  goto(url: string): Promise<void>;
  /** The value of what is written there; promises are waited for. */
  run<T = unknown>(code: string): Promise<T>;
}

export async function browse<T>(work: (page: Page) => Promise<T>): Promise<T> {
  const chrome = PLACES.find((p) => p && existsSync(p));
  if (!chrome) throw new Error('No Chrome or Edge found: say where it is in CHROME.');
  const folder = await mkdtemp(join(tmpdir(), 'hojitas-'));
  const child = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${folder}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const gone = new Promise((done) => child.once('exit', done));
  try {
    const address = await new Promise<string>((done, fail) => {
      let said = '';
      child.stderr.on('data', (d) => {
        const at = /ws:\/\/([^/]+)\//.exec((said += d));
        if (at) done(at[1]);
      });
      child.once('exit', () => fail(new Error(`The browser closed: ${said}`)));
    });
    const tab = ((await (await fetch(`http://${address}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[]).find((t) => t.type === 'page')!;
    const socket = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((done, fail) => ((socket.onopen = done), (socket.onerror = fail)));
    const waiting = new Map<number, { done(v: unknown): void; fail(e: Error): void }>();
    const heard: [string, (params: any) => void][] = [];
    let n = 0;
    socket.onmessage = (e) => {
      const m = JSON.parse(String(e.data));
      if (m.id) {
        const w = waiting.get(m.id);
        waiting.delete(m.id);
        if (m.error) w?.fail(new Error(m.error.message));
        else w?.done(m.result);
      } else for (const [method, what] of heard) if (method === m.method) what(m.params);
    };
    const page: Page = {
      send: (method, params = {}) =>
        new Promise((done, fail) => {
          waiting.set(++n, { done, fail });
          socket.send(JSON.stringify({ id: n, method, params }));
        }),
      on: (method, what) => void heard.push([method, what]),
      async goto(url) {
        const loaded = new Promise<void>((done) => {
          const one: [string, () => void] = ['Page.loadEventFired', () => (heard.splice(heard.indexOf(one), 1), done())];
          heard.push(one);
        });
        await page.send('Page.navigate', { url });
        await loaded;
      },
      async run(code) {
        const r = await page.send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      },
    };
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    return await work(page);
  } finally {
    child.kill();
    await gone;
    await rm(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}
