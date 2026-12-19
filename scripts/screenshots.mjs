// Captures README / Devpost screenshots of the demo workspace.
// Usage: npm run build && npx vite preview --port 4173 &  then  node scripts/screenshots.mjs
// Needs Google Chrome installed (macOS path below, or set CHROME=/path/to/chrome).
// Uses Chrome's DevTools protocol directly, so no extra npm packages are required.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.env.BASE_URL ?? 'http://localhost:4173/';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = 'docs/screenshots';
const PORT = 9333;
mkdirSync(OUT, { recursive: true });

const profile = mkdtempSync(join(tmpdir(), 'cortex-shots-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, '--headless=new', `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try {
    target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page');
  } catch {}
}
if (!target) throw new Error('Chrome did not start');

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
});
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const n = ++id;
    pending.set(n, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
const click = (text) => evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.innerText.trim().startsWith(${JSON.stringify(text)})); b?.click(); return !!b; })()`);
const shot = async (name) => {
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, 'base64'));
  console.log('saved', name);
};
const go = async (hash, wait = 1500) => {
  await evaluate(`location.hash = ${JSON.stringify(hash)}`);
  await sleep(wait);
};

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE });
await sleep(2500);
await click('Skip');
await sleep(1500);

// Run the guided demo's diagnostic so the screenshots show the full story.
await click('Guided demo');
await sleep(1500);
await click('Auto-play');
for (let i = 0; i < 40; i++) {
  await sleep(1000);
  if (await evaluate(`/Reflection/.test(document.querySelector('#main')?.innerText ?? '')`)) break;
}
await sleep(1200);
await click('See results');
await sleep(1500);
await evaluate(`[...document.querySelectorAll('[aria-label="Exit guided demo"]')].forEach(b => b.click())`);
await sleep(600);
await shot('03-diagnostic-results');

await go('#/overview');
await shot('01-overview');
await go('#/map?concept=geo-similarity&trace=1', 2500);
await shot('02-knowledge-map');
await go('#/lab?m=mc-additive-proportion');
await shot('04-misconception-lab');
await go('#/path?regenerate=1', 2000);
await shot('05-learning-path');
await go('#/studio?concept=alg-proportions');
await evaluate(`[...document.querySelectorAll('[role=tab]')].find(t => t.innerText.includes('Explore'))?.click()`);
await sleep(1000);
await shot('06-lesson-visualization');
await go('#/practice');
await shot('07-practice-arena');
await go('#/analytics', 2000);
await shot('08-analytics');
await go('#/settings');
await evaluate(`[...document.querySelectorAll('h2,h3')].find(h => /How mastery works/i.test(h.innerText))?.scrollIntoView()`);
await sleep(600);
await shot('09-how-mastery-works');

// Mobile view
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await go('#/overview', 1500);
await shot('10-mobile-overview');

ws.close();
chrome.kill();
