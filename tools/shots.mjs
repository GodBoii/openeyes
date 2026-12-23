// Takes the screenshots used in the README and on the website, from the real app.
//   node tools/shots.mjs [only]
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import { mkdirSync } from 'node:fs';
const out = new URL('../docs/media/', import.meta.url).pathname; mkdirSync(out, { recursive: true });
const sv = spawn('node', [new URL('serve.mjs', import.meta.url).pathname, '8124'], { env: { ...process.env, PREFIX: '/openeyes' }, stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 600));
const b = await chromium.launch(), S = [['room-he', 'room.jpg', 'scene', 'he', 'light', 'כיסא'], ['text-he', 'letter-he.jpg', 'text', 'he', 'dark', 'הפגישה נקבעה'], ['product-en', 'label-en.jpg', 'product', 'en', 'light', 'Expires'], ['money-he', 'money.jpg', 'money', 'he', 'dark', 'שקל'], ['money-en', 'money.jpg', 'money', 'en', 'light', 'shekel'], ['stairs-en', 'stairs-up.jpg', 'scene', 'en', 'dark', 'Careful, stairs']];
for (const [name, img, mode, lang, theme, want] of S) {
  if (process.argv[2] && !name.includes(process.argv[2])) continue;
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: theme }), p = await c.newPage();
  await p.addInitScript((LANG) => { const s = JSON.parse(localStorage.getItem('openeyes') || '{}'); localStorage.setItem('openeyes', JSON.stringify({ ...s, noVoiceTold: LANG, safety: true, seen: true })); }, lang);
  // No voice is installed on the build machine; a phone has one, so its notice is not shown here.
  await p.goto(`http://localhost:8124/openeyes/app/?image=/openeyes/__test/${img}&mode=${mode}`); await p.waitForFunction(() => self.crossOriginIsolated && document.querySelector('[data-lang]') && window.__openeyes); await p.waitForTimeout(400);
  if (name === 'stairs-en') await p.screenshot({ path: out + 'welcome.png' });
  await p.click(`[data-lang=${lang}]`); await p.waitForFunction(() => window.__openeyes.firstMs > 0, null, { timeout: 120000 }); await p.waitForFunction((w) => document.querySelector('#lastText').textContent.includes(w), want, { timeout: 60000, polling: 50 }); await p.waitForTimeout(250); await p.screenshot({ path: `${out}${name}.png` }); console.log(name, await p.evaluate(() => window.__openeyes.speaker.log.map((x) => x.text).join(' | '))); await c.close();
}
await b.close(); sv.kill();
