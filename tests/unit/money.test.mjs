import test from 'node:test'; import assert from 'node:assert/strict';
import { decodeMoney, mergeMoney, MONEY_SPEC, MONEY_CLASSES } from '../../web/core/money.js';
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
