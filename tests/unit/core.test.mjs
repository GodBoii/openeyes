import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { Lang, side } from '../../web/core/lang.js'; import { phraseFact, groupFacts } from '../../web/core/scene.js'; import { Narrator } from '../../web/core/narrator.js'; import { Finder } from '../../web/core/find.js';
import { ctc, readingOrder, mergeNumbers, sameText, plausible } from '../../web/core/text.js'; import { findDates, findAmount, parseProduct, phraseExpiry } from '../../web/core/product.js';
import { Engine } from '../../web/core/engine.js'; import { describeColor, lightLevel, phraseFaces, phraseMoney } from '../../web/core/sense.js'; import { parseCommand } from '../../web/core/voice.js'; import { split } from '../../web/app/speech.js';
const S = (c) => JSON.parse(readFileSync(new URL(`../../web/core/i18n/${c}.json`, import.meta.url))), en = new Lang('en', S('en')), he = new Lang('he', S('he'), S('en'));
const thing = (key, x, dist, sure = true) => ({ key, x, dist, sure, conf: sure ? 0.8 : 0.4, n: 1, area: 0.1, box: [x - 0.1, 0.3, x + 0.1, 0.8] });

test('every language file has the same keys and placeholders as English', () => {
  const walk = (a, b, p) => { for (const k of Object.keys(a)) { if (['numbers', 'aliases', 'commands'].includes(k)) continue; assert.ok(k in b, p + k + ' is missing'); if (typeof a[k] === 'object' && !Array.isArray(a[k])) walk(a[k], b[k], p + k + '.'); else if (typeof a[k] === 'string') for (const m of a[k].match(/\{\w+\}/g) || []) if (m !== '{a}') assert.ok(b[k].includes(m), `${p}${k} lost ${m}`); } };
  for (const f of readdirSync(new URL('../../web/core/i18n/', import.meta.url))) if (f !== 'index.json') walk(S('en'), S(f.replace('.json', '')), f + ':');
});
test('direction and distance in plain words', () => {
  assert.equal(phraseFact(en, thing('door', 0.9, 2.1)), 'Door on your right, about two meters'); assert.equal(phraseFact(he, thing('door', 0.9, 2.1)), 'דלת מימינך, במרחק כשני מטרים');
  assert.equal(phraseFact(en, thing('door', 0.5, 1.2, false)), 'I think there is a door ahead of you, about one meter'); assert.equal(phraseFact(en, { ...thing('stairs', 0.5, 2), dir: 'down' }), 'Careful, stairs going down ahead of you, about two meters');
  assert.equal(phraseFact(he, { ...thing('door', 0.1, 3), n: 2 }), 'שתי דלתות משמאלך, במרחק כשלושה מטרים'); assert.equal(phraseFact(he, { ...thing('chair', 0.1, 3), n: 3 }), 'שלושה כיסאות משמאלך, במרחק כשלושה מטרים'); assert.equal(side(0.5), 'ahead');
});
test('narrator does not repeat itself, warns about danger, and says what is new', () => {
  const n = new Narrator(en); let c = 0; assert.ok(n.next([thing('chair', 0.5, 3)], 0)); for (let t = 500; t < 60000; t += 500) if (n.next([thing('chair', 0.5, 3 + (t % 1000) / 2000)], t)) c++; assert.equal(c, 0, 'same scene for a minute stays silent');
  const r = n.next([thing('chair', 0.5, 3), thing('stairs', 0.5, 1.5)], 61000, { speaking: true }); assert.ok(r.urgent); assert.match(r.text, /Careful, stairs/); assert.equal(n.next([thing('door', 0.2, 3)], 61500, { speaking: true }), null, 'a door waits for the sentence to end'); assert.match(n.next([thing('door', 0.2, 3)], 62000).text, /Door/);
});
test('narrator: guesses need two looks', () => { const n = new Narrator(en); n.next([thing('chair', 0.5, 3)], 0); assert.equal(n.next([thing('chair', 0.5, 3), thing('door', 0.2, 3, false)], 1000), null); assert.match(n.next([thing('chair', 0.5, 3), thing('door', 0.2, 3, false)], 2000).text, /I think/); });
test('a crowd is one fact', () => { const f = groupFacts([0.1, 0.3, 0.5, 0.7, 0.9].map((x) => thing('person', x, 3))); assert.equal(f.length, 1); assert.equal(phraseFact(en, f[0]), 'Five people ahead of you, about three meters'); });
test('find mode guides until within reach', () => {
  const f = new Finder(en, 'cup'); assert.match(f.begin(0), /Looking for cup/); assert.match(f.update([], 8000).say, /don't see a cup/); assert.match(f.update([thing('cup', 0.15, 2)], 9000).say, /Cup found, on your left, about two meters/);
  assert.match(f.update([thing('cup', 0.35, 2)], 11000).say, /Turn left/); const r = f.update([thing('cup', 0.5, 0.4)], 13000); assert.match(r.say, /within reach/); assert.ok(r.haptic > 0.8); assert.match(f.update([], 16000).say, /lost/);
});
test('dates', () => {
  const one = (s, d = true) => { const x = findDates(s, d)[0]; return x && [x.d, x.m, x.y].join('/'); };
  assert.equal(one('לשימוש עד: 14.03.2027'), '14/3/2027'); assert.equal(one('BEST BEFORE 22 AUG 2027'), '22/8/2027'); assert.equal(one('EXP 03/2028'), '/3/2028'); assert.equal(one('2027-01-31'), '31/1/2027'); assert.equal(one('12/25/26', false), '25/12/2026'); assert.equal(one('Jan 5, 2027'), '5/1/2027'); assert.equal(one('31.02.2027'), undefined, 'no such day'); assert.equal(one('04-8356789'), undefined); assert.equal(one('10:30'), undefined);
});
test('expiry is hedged when unclear and compared with today', () => {
  const p = (t, conf = 0.95) => parseProduct([{ text: t, conf, low: conf, h: 30 }], { today: new Date(2027, 2, 10) }).expiry; assert.equal(p('לשימוש עד 14.03.2027').sure, true); assert.equal(p('14.03.2027').sure, false); assert.equal(p('EXP 04.03.2027').sure, false, '4 March or 3 April'); assert.equal(p('EXP 14.03.2027', 0.7).sure, false);
  assert.equal(phraseExpiry(en, p('EXP 14.03.2027')), 'Expires March 14, 2027. In 4 days.'); assert.match(phraseExpiry(he, p('EXP 28.02.2027')), /בתוקף עד 28 בפברואר 2027. התאריך כבר עבר/); assert.equal(parseProduct([{ text: 'MFG 01.01.2026', conf: 0.95, h: 9 }, { text: 'EXP 20.01.2028', conf: 0.95, h: 9 }]).expiry.y, 2028);
});
test('amounts', () => { assert.deepEqual(findAmount('Net weight 250 g'), { value: '250', unit: 'g' }); assert.deepEqual(findAmount('תכולה: 1 ליטר'), { value: '1', unit: 'l' }); assert.deepEqual(findAmount('500 מ"ל'), { value: '500', unit: 'ml' }); assert.equal(findAmount('hello 5 people'), null); });
test('reading order', () => {
  const l = (n, u0, u1, v) => ({ n, u0, u1, v0: v, v1: v + 10, h: 10 }), names = (r) => r.flat().map((x) => x.n).join('');
  const two = [0, 1, 2, 3].flatMap((i) => [l('L' + i, 0, 100, i * 15), l('R' + i, 130, 230, i * 15)]); assert.equal(names(readingOrder(two, false)), 'L0L1L2L3R0R1R2R3'); assert.equal(names(readingOrder(two, true)), 'R0R1R2R3L0L1L2L3');
  const menu = [0, 1, 2, 3].flatMap((i) => [l('p' + i, 0, 20, i * 15), l('n' + i, 130, 230, i * 15)]); assert.equal(names(readingOrder(menu, true)), 'n0p0n1p1n2p2n3p3', 'dish then its price');
});
test('numbers inside Hebrew lines come from word reading', () => { const r = mergeNumbers({ text: 'לשימוש עד: 1.3.2027', conf: 0.9, low: 0.5 }, [{ text: 'לשימוש', conf: 0.9, low: 0.9 }, { text: 'עד:', conf: 0.9, low: 0.9 }, { text: '14.03.2027', conf: 0.95, low: 0.8 }]); assert.equal(r.text, 'לשימוש עד: 14.03.2027'); });
test('never invents text', () => { assert.equal(plausible('~!:', 0.9), false); assert.equal(plausible('xk', 0.6), false); assert.equal(plausible('EXIT', 0.97), true); assert.equal(plausible('blurred words', 0.4), false); assert.ok(sameText('hello big world', 'hello big world again')); assert.ok(!sameText('milk', 'bread')); assert.equal(ctc([0, 0], [1, 1]).text, ''); });
test('colors', () => { const p = (...c) => Uint8Array.from({ length: 576 * 3 }, (_, i) => c[i % 3]), d = (L, ...c) => describeColor(L, p(...c)).text; for (const [w, h, c] of [['Red', 'אדום', [200, 25, 30]], ['Blue', 'כחול', [30, 70, 190]], ['Navy blue', 'כחול כהה', [15, 25, 70]], ['White', 'לבן', [240, 240, 238]], ['Black', 'שחור', [14, 14, 15]], ['Green', 'ירוק', [40, 140, 60]], ['Yellow', 'צהוב', [245, 215, 40]], ['Orange', 'כתום', [240, 130, 30]], ['Gray', 'אפור', [128, 128, 128]], ['Pink', 'ורוד', [245, 160, 185]], ['Beige', "בז'", [222, 203, 170]], ['Purple', 'סגול', [110, 50, 140]]]) { assert.match(d(en, ...c), new RegExp('^' + w), w); assert.match(d(he, ...c), new RegExp('^' + h), h); } assert.match(d(en, 100, 65, 35), /rown/); });
test('light', () => { const p = (v) => new Uint8Array(3072).fill(v); assert.equal(lightLevel(p(4)).level, 0); assert.equal(lightLevel(p(110)).level, 2); assert.equal(lightLevel(p(110), 1).level, 0, 'the light sensor knows better than auto exposure'); assert.ok(lightLevel(p(200)).freq > lightLevel(p(50)).freq); });
test('people, never who', () => { assert.equal(phraseFaces(en, 1, 1), 'One person in front of you, smiling.'); assert.equal(phraseFaces(he, 2, 0), 'שני אנשים לפניך.'); });
test('money', () => { const m = (currency, value, kind, sure = true) => ({ currency, value, kind, sure, conf: 0.9 }); assert.equal(phraseMoney(en, [m('ILS', 50, 'note')]), '50 shekel note.'); assert.equal(phraseMoney(he, [m('ILS', 50, 'note')]), 'שטר של 50 שקל.'); assert.equal(phraseMoney(en, [m('USD', 1, 'note')]), 'One dollar bill.'); assert.equal(phraseMoney(en, [m('ILS', 100, 'note', false)]), 'I think this is a 100 shekel note. Please check again.'); assert.match(phraseMoney(en, [m('ILS', 20, 'note'), m('ILS', 0.5, 'coin')]), /Total: 20 shekels and 50 agorot/); assert.match(phraseMoney(he, [m('ILS', 2, 'coin')]), /מטבע של שני שקלים/); });
test('voice commands', () => { for (const [L, s, t, v] of [[en, 'find the door', 'find', 'door'], [en, 'Where are my keys? find keys', 'find', 'key'], [en, 'read this', 'mode', 'text'], [en, 'stop', 'action', 'stop'], [he, 'חפש את הדלת', 'find', 'door'], [he, 'תקרא', 'mode', 'text'], [he, 'איפה המפתחות', 'find', 'key'], [he, 'כסף', 'mode', 'money'], [he, 'שוב', 'action', 'repeat']]) assert.deepEqual(parseCommand(L, s), { type: t, value: v }, s); assert.equal(parseCommand(en, 'blue elephant'), null); });
test('long speech is cut at natural places', () => { assert.ok(split('word '.repeat(200)).every((x) => x.length <= 171)); assert.deepEqual(split('One. Two!'), ['One.', 'Two!']); });

test('a tap on another button drops the look in progress', async () => {
  let runs = 0; const said = [];
  const host = { pixels: async () => new Float32Array(1728).fill(120).map((v, i) => v + i % 40), emit: (e) => { if (e.type === 'say') said.push(e.text); }, infer: async () => { runs++; e.setMode('light'); return {}; } };
  const e = new Engine(host, en); e.setMode('text');
  assert.equal(await e.tick(1000, { frame: { w: 640, h: 480 } }), 0); assert.equal(runs, 1); assert.deepEqual(said, []);
});
