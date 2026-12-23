import test from 'node:test'; import assert from 'node:assert/strict';
import { decodeMoney, mergeMoney, oneNote, MONEY_SPEC, MONEY_CLASSES } from '../../web/core/money.js';
function blank() { return { dets: new Float32Array(72), probs: new Float32Array(264), n: 0 }; }
function put(o, cls, cx, cy, p = 0.95, pc = 0.97, half = 0.1) {
  const n = o.n++; o.dets.set([cx - half, cy - half, cx + half, cy + half, p, MONEY_CLASSES[cls] && MONEY_CLASSES[cls][2] === 'coin' ? 1 : 0], n * 6); o.probs[n * 22 + cls] = pc;
}
const d = (value, conf, currency = 'ILS', kind = 'note') => ({ currency, value, kind, conf });
test('decodes a clear note with its box and level', () => { const o = blank(); put(o, 3, .5, .5); const [r] = decodeMoney(o, { w: 640, h: 640 }); assert.equal(r.value, 200); assert.equal(r.currency, 'ILS'); assert.equal(r.level, 'certain'); assert.ok(Math.abs(r.box[2] - 0.2) < 1e-6); });
test('nothing in, nothing out', () => assert.deepEqual(decodeMoney(blank(), { width: 640, height: 480 }), []));
test('neighbouring peaks of one note count once, two notes count twice', () => { const o = blank(); put(o, 1, .2, .5); put(o, 1, .23, .5, 0.9); put(o, 1, .7, .5); assert.equal(decodeMoney(o, { w: 640, h: 640 }).length, 2); });
test('undoes the letterbox', () => { assert.deepEqual(MONEY_SPEC.quad({ w: 640, h: 320 }), [0, -160, 640, -160, 640, 480, 0, 480]); const o = blank(); put(o, 0, .5, .5); const [r] = decodeMoney(o, { w: 640, h: 320 }); assert.ok(Math.abs(r.box[1] + r.box[3] / 2 - 0.5) < 0.03); assert.ok(Math.abs(r.box[3] - 0.4) < 1e-6); });
test('unsure value is unknown, never a confident guess', () => { const o = blank(); put(o, 13, .5, .5, 0.9, 0.3); assert.equal(decodeMoney(o, { w: 640, h: 640 })[0].level, 'unknown'); });
test('merge: steady frames are certain', () => { const r = mergeMoney([[d(50, .95)], [d(50, .96)], [d(50, .94)]]); assert.equal(r.length, 1); assert.equal(r[0].sure, true); });
test('merge: one flicker lowers certainty', () => { const r = mergeMoney([[d(20, .95)], [d(200, .9)], [d(20, .95)]]); assert.equal(r.length, 1); assert.equal(r[0].value, 20); assert.equal(r[0].level, 'think'); });
test('merge: a one-frame ghost vanishes', () => assert.deepEqual(mergeMoney([[], [d(100, .9)], []]), []));
test('merge: two equal notes are counted', () => { const f = [d(100, .95), d(100, .93)]; const r = mergeMoney([f, f, f]); assert.equal(r.length, 2); assert.ok(r.every((m) => m.sure)); });
test('merge: weak evidence comes back without a value', () => { const r = mergeMoney([[d(1, .2, 'ILS', 'coin')], [d(2, .2, 'ILS', 'coin')]], { unknown: true }); assert.deepEqual([r[0].value, r[0].level], [null, 'unknown']); assert.deepEqual(mergeMoney([[d(1, .2, 'ILS', 'coin')]]), []); });
test('the reader can veto the detector', () => { const o = blank(); put(o, 1, .5, .5, 0.95, 0.4); o.probs[21] = 0.55; assert.deepEqual(decodeMoney(o, { w: 640, h: 640 }), []); });

// --- one note at a time ---
const F = { w: 640, h: 480 }, n = (value, o = {}) => ({ currency: 'ILS', value, kind: 'note', conf: 0.9, level: 'certain', box: [0.1, 0.2, 0.7, 0.4], ...o }), state = (...h) => oneNote(h, F).state, far = [0.05, 0.75, 0.2, 0.2];
test('one note: three looks that agree, and not one less', () => { assert.equal(state([n(50)]), 'wait'); assert.equal(state([n(50)], [n(50)]), 'wait'); assert.deepEqual(oneNote([[n(50)], [n(50)], [n(50)]], F), { state: 'one', currency: 'ILS', value: 50, sure: true }); });
test('one note: any doubt in three looks is spoken', () => { assert.equal(oneNote([[n(50)], [n(50, { level: 'think', conf: 0.5 })], [n(50)]], F).sure, false); assert.equal(state([n(50)], [n(20)], [n(50)]), 'unknown'); assert.equal(state([n(50)], [], [n(50)]), 'unknown'); assert.equal(state(...[0.2, 0.3, 0.2].map((conf) => [n(50, { conf, level: 'unknown' })])), 'unknown'); });
test('two notes are never named, counted or added, even when seen for one look only', () => { const f = [n(20), n(50, { box: far })]; assert.deepEqual(oneNote([f, f, f], F), { state: 'many' }); assert.equal(state([n(20)], f, [n(20)]), 'many'); assert.equal(state([n(20), n(20, { box: far })], [n(20)], [n(20)]), 'many'); });
test('a second thing that could not be read also stops the answer', () => { const a = [n(20)]; assert.equal(state(a, a, [n(20), n(100, { box: far, vetoed: true })]), 'many'); assert.equal(state(a, a, [n(20), n(1, { kind: 'coin', box: far, level: 'unknown' })]), 'many'); assert.equal(state(a, a, [n(20), n(100, { box: [0.3, 0.3, 0.1, 0.1], vetoed: true })]), 'one', 'a detail of the note itself'); });
test('coins are not named', () => { const c = [n(10, { kind: 'coin' })]; assert.deepEqual(oneNote([c, c, c], F), { state: 'coin' }); });
test('a note that is cut or small is not named', () => { for (const box of [[0, 0.2, 0.7, 0.4], [0.1, 0.2, 0.9, 0.4], [0.1, 0, 0.7, 0.4], [0.1, 0.5, 0.7, 0.5]]) assert.equal(state(...[1, 2, 3].map(() => [n(50, { box })])), 'cut'); assert.equal(state(...[1, 2, 3].map(() => [n(50, { box: [0.3, 0.3, 0.3, 0.2] })])), 'small'); });
test('nothing, or a ghost in one look, is no money', () => { assert.equal(state([], [], []), 'none'); assert.equal(state([], [n(100)], []), 'none'); });
test('vetoed objects come back only on request', () => { const o = blank(); put(o, 1, .5, .5, 0.95, 0.4); o.probs[21] = 0.55; assert.equal(decodeMoney(o, F, { vetoed: true })[0].vetoed, true); });
test('something weak at the edge or far away is never called a note', () => { const weak = { conf: 0.19, level: 'unknown' }; for (const box of [[0.5, 0.67, 0.5, 0.33], [0.3, 0.3, 0.3, 0.2]]) { assert.equal(state(...[1, 2, 3].map(() => [n(50, { ...weak, box })])), 'unknown'); assert.equal(state(...[1, 2, 3].map(() => [n(50, { ...weak, box, vetoed: true })])), 'none'); } });
