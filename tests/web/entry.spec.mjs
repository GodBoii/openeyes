// What is really spoken when a mode is entered. A quick stand-in voice records every utterance that starts.
import { test, expect, log } from './base.mjs'; import { readFileSync } from 'node:fs';
const S = Object.fromEntries(['en', 'he'].map((l) => [l, JSON.parse(readFileSync(new URL(`../../web/core/i18n/${l}.json`, import.meta.url)))])), MODES = Object.keys(S.en.modes);
const voice = () => {
  const heard = window.__heard = [], cut = window.__cut = []; let now = null, text = '';
  class U { constructor(t) { this.text = t; this.volume = 1; } } Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: U });
  const synth = { getVoices: () => [{ lang: 'en-US', name: 'e', localService: true }, { lang: 'he-IL', name: 'h', localService: true }], addEventListener() {}, resume() {}, cancel() { if (now) { clearTimeout(now); cut.push(text); } now = null; },
    speak(u) { if (!u.volume) return; heard.push(text = u.text); now = setTimeout(() => { now = null; u.onend?.(); }, 60 + u.text.length * 12); } };
  Object.defineProperty(window, 'speechSynthesis', { value: synth });
};
const open = async (page, mode) => { await page.goto(`app/?image=/openeyes/__test/room.jpg${mode ? '&mode=' + mode : ''}`); await page.waitForFunction(() => self.crossOriginIsolated && document.querySelector('[data-lang]') && window.__openeyes); await page.waitForTimeout(200); };

for (const lang of ['en', 'he']) test(`every entry names its mode once, whole and first (${lang})`, async ({ page }) => {
  const s = S[lang], tag = lang === 'he' ? 'ניסיוני' : 'xperimental', l = (m) => s.modeStart[m], looking = s.find.start.split('{')[0]; await page.addInitScript(voice);
  const step = async (name, label, then, act, voiceCommand) => { // until a spoken command is understood, the old mode still speaks
    await page.evaluate((v) => { const clear = () => { window.__heard.length = 0; }; if (v) clear(); else document.addEventListener('click', clear, { capture: true, once: true }); }, !!voiceCommand); await act(); // from the press on, not from a moment before it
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

const DANGER = { en: 'Careful, stairs ahead of you, close by.', he: 'זהירות, מדרגות לפניך, קרוב.' };
for (const lang of ['en', 'he']) test(`a near danger interrupts a label and a status line, an ordinary answer waits (${lang})`, async ({ page }) => {
  const s = S[lang], D = DANGER[lang], old = lang === 'he' ? 'תשובה ישנה.' : 'Old answer.', first = s.modeStart.scene.split(/(?<=\.) /)[0]; await page.addInitScript(voice); await page.addInitScript(() => localStorage.setItem('openeyes', '{"safety":true,"seen":true}')); await open(page); await page.click(`[data-lang=${lang}]`);
  await page.waitForFunction(() => window.__openeyes.firstMs > 0 && !window.__openeyes.speaker.speaking, null, { timeout: 60000 });
  // The engine's own looks are held back, so that only the events of this test are heard. They take the same way as real ones.
  const play = (steps) => page.evaluate(async ([steps, ms]) => {
    const { eyes, speaker } = window.__openeyes, post = eyes.post.bind(eyes); post({ type: 'pause' }); eyes.post = () => {}; await new Promise((r) => setTimeout(r, 400)); speaker.stop(); document.querySelector('[data-mode=color]').click(); speaker.stop(); window.__heard.length = window.__cut.length = 0;
    for (const [what, x, o] of steps) { if (what === 'press') document.querySelector(`[data-mode=${x}]`).click(); else if (what === 'pause') document.querySelector('#pause').click(); else if (what === 'status') speaker.say(x); else if (what === 'wait') await new Promise((r) => setTimeout(r, x)); else eyes.dispatchEvent(new CustomEvent('event', { detail: { kind: 'say', text: x, mode: 'scene', urgent: false, add: false, ...o } })); }
    await new Promise((r) => setTimeout(r, ms)); eyes.post = post; return { heard: [...window.__heard], cut: [...window.__cut] };
  }, [steps, 2500]);
  const show = (name, r) => log(`DANGER web ${lang} | ${name} | heard: ${r.heard.join(' ¦ ')} | cut off: ${r.cut.join(' ¦ ') || '-'}`), press = ['press', 'scene'], danger = ['answer', D, { urgent: true }], wait = ['wait', 60];
  let r = await play([press, wait, ['answer', old], danger]); show('label, answer waiting, danger', r); expect(r).toEqual({ heard: [first, D], cut: [first] });
  r = await play([press, wait, ['answer', old]]); show('label, ordinary answer', r); expect(r).toEqual({ heard: [...s.modeStart.scene.split(/(?<=\.) /), old], cut: [] });
  r = await play([press, ['wait', 1500], ['status', s.ui.loading], wait, danger]); show('status line, danger', r); expect(r.heard.slice(-2)).toEqual([s.ui.loading, D]); expect(r.cut).toEqual([s.ui.loading]);
  r = await play([press, wait, danger, wait, ['answer', old, { add: true }]]); show('danger, then a later addition', r); expect(r.heard).toEqual([first, D, old]);
  r = await play([press, wait, danger, wait, ['press', 'money']]); show('the user moves on during a danger', r); expect(r).toEqual({ heard: [first, D, ...s.modeStart.money.split(/(?<=\.) /)], cut: [first, D] });
  r = await play([press, wait, ['press', 'money'], wait, danger]); show('the user moves on during a label, a late danger of the old mode', r); expect(r).toEqual({ heard: [first, ...s.modeStart.money.split(/(?<=\.) /)], cut: [first] });
  r = await play([press, wait, ['pause']]); show('the user presses pause during a label', r); expect(r).toEqual({ heard: [first, s.ui.paused], cut: [first] });
});
