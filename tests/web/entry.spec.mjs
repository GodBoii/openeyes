// What is really spoken when a mode is entered. A quick stand-in voice records every utterance that starts.
import { test, expect } from '@playwright/test'; import { readFileSync, mkdirSync, appendFileSync } from 'node:fs';
const log = (s) => { mkdirSync('/tmp/oe', { recursive: true }); appendFileSync('/tmp/oe/web.txt', s + '\n'); console.log(s); };
const S = Object.fromEntries(['en', 'he'].map((l) => [l, JSON.parse(readFileSync(new URL(`../../web/core/i18n/${l}.json`, import.meta.url)))])), MODES = Object.keys(S.en.modes);
const voice = () => {
  const heard = window.__heard = []; let now = null;
  class U { constructor(t) { this.text = t; this.volume = 1; } } Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: U });
  const synth = { getVoices: () => [{ lang: 'en-US', name: 'e', localService: true }, { lang: 'he-IL', name: 'h', localService: true }], addEventListener() {}, resume() {}, cancel() { if (now) clearTimeout(now); now = null; },
    speak(u) { if (!u.volume) return; heard.push(u.text); now = setTimeout(() => { now = null; u.onend?.(); }, 60 + u.text.length * 12); } };
  Object.defineProperty(window, 'speechSynthesis', { value: synth });
};
const open = async (page, mode) => { await page.goto(`app/?image=/openeyes/__test/room.jpg${mode ? '&mode=' + mode : ''}`); await page.waitForFunction(() => self.crossOriginIsolated && document.querySelector('[data-lang]') && window.__openeyes); await page.waitForTimeout(200); };

for (const lang of ['en', 'he']) test(`every entry names its mode once, whole and first (${lang})`, async ({ page }) => {
  const s = S[lang], tag = lang === 'he' ? 'ניסיוני' : 'xperimental', l = (m) => s.modeStart[m], looking = s.find.start.split('{')[0]; await page.addInitScript(voice);
  const step = async (name, label, then, act, voiceCommand) => { // until a spoken command is understood, the old mode still speaks
    await page.evaluate(() => { window.__heard.length = 0; }); await act();
    await page.waitForFunction(([a, b]) => { const t = window.__heard.join(' '); return (!a || t.includes(a)) && (!b || t.includes(b)); }, [label, then], { timeout: 60000 }); await page.waitForTimeout(900);
    const all = await page.evaluate(() => window.__heard), at = voiceCommand ? all.indexOf(label.split(/(?<=\.) /)[0]) : 0, heard = all.slice(Math.max(0, at)), t = heard.join(' '); log(`ENTRY web ${lang} | ${name} | ${heard.slice(0, 7).join(' ¦ ')}`);
    if (label) expect(t.startsWith(label), `${name}: ${t}`).toBe(true);
    for (const m of MODES) expect(t.split(l(m)).length - 1, `${name}, label of ${m}: ${t}`).toBe(l(m) === label ? 1 : 0);
    expect(t.split(tag).length - 1, `${name}, experimental: ${t}`).toBe(label?.includes(tag) ? 1 : 0); if (then) expect(t).toContain(then);
    if (label && label !== l('money')) for (const x of [s.money.none, s.money.unknown]) expect(t, `${name}: an answer of another mode`).not.toContain(x);
  };
  const tap = (m) => () => page.click(`[data-mode=${m}]`), start = () => page.click(`[data-lang=${lang}]`);
  await open(page); await step('opens, default mode', l('scene'), null, start);
  for (const m of ['text', 'money', 'product', 'color', 'light', 'face', 'scene']) await step(`switch to ${m}`, l(m), null, tap(m));
  await step('same mode again: scene', null, null, async () => { await tap('scene')(); await page.waitForFunction(() => window.__heard.length); });
  await step('switch to find', l('find'), s.find.choose, tap('find')); await step('choose what to find', null, looking, () => page.click('[data-thing=chair]'));
  await step('find again', null, s.find.choose, tap('find')); await step('leave find without choosing', l('scene'), null, () => page.click('#things .close'));
  await step('find with a target at once (voice)', l('find'), looking, () => page.evaluate((t) => window.__openeyes.eyes.post({ type: 'command', text: t }), lang === 'he' ? 'חפש כיסא' : 'find a chair'), true);
  for (const m of MODES.slice(1)) { await open(page, m); await step(`opens in ${m}`, l(m), m === 'find' ? s.find.choose : null, start); }
  await expect(page.locator('html')).toHaveAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
});
