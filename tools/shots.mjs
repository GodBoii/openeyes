// Takes the screenshots used in the README and on the website, from the real app.
//   node tools/shots.mjs [only]
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import { mkdirSync } from 'node:fs';
const out = new URL('../docs/media/', import.meta.url).pathname; mkdirSync(out, { recursive: true });
const sv = spawn('node', [new URL('serve.mjs', import.meta.url).pathname, '8124'], { env: { ...process.env, PREFIX: '/openeyes' }, stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 600));
const b = await chromium.launch(), S = [['room-he', 'room.jpg', 'scene', 'he', 'light'], ['text-he', 'letter-he.jpg', 'text', 'he', 'dark'], ['product-en', 'label-en.jpg', 'product', 'en', 'light'], ['money-he', 'money.jpg', 'money', 'he', 'dark'], ['money-en', 'money.jpg', 'money', 'en', 'light'], ['stairs-en', 'stairs-up.jpg', 'scene', 'en', 'dark']];
for (const [name, img, mode, lang, theme] of S) {
  if (process.argv[2] && !name.includes(process.argv[2])) continue;
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: theme }), p = await c.newPage();
  await p.addInitScript(() => { Object.defineProperty(window, '__noVoiceNotice', { value: true }); });
  await p.goto(`http://localhost:8124/openeyes/app/?image=/openeyes/__test/${img}&mode=${mode}`); await p.waitForFunction(() => self.crossOriginIsolated && document.querySelector('[data-lang]') && window.__openeyes); await p.waitForTimeout(400);
  if (name === 'stairs-en') await p.screenshot({ path: out + 'welcome.png' });
  await p.click(`[data-lang=${lang}]`); await p.waitForFunction(() => window.__openeyes.firstMs > 0, null, { timeout: 120000 }); await p.waitForTimeout(6000); await p.screenshot({ path: `${out}${name}.png` }); console.log(name, await p.evaluate(() => window.__openeyes.speaker.log.map((x) => x.text).join(' | '))); await c.close();
}
await b.close(); sv.kill();
