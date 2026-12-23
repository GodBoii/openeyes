// Threshold sweep on the dumped outputs: recall / precision per confidence cut. usage: node sweep.mjs dump.json
// A = even pictures (thresholds are chosen here), B = odd pictures (reported)
import { readFileSync } from 'node:fs'; import { decodeMoney, MONEY_CLASSES, MONEY_LIMITS } from '../../web/core/money.js';
const sets = JSON.parse(readFileSync(process.argv[2]));
for (const k of ['note', 'coin']) for (const half of [0, 1]) {
  const pos = [], ghosts = { neg: [], other: [] }; let total = 0, neg = 0, other = 0;
  for (const [n, L] of Object.entries(sets)) for (const it of L.filter((_, i) => i % 2 === half)) {
    const b = readFileSync(it.raw), f = new Float32Array(b.buffer, b.byteOffset, b.length / 4), d = decodeMoney({ dets: f.subarray(0, 72), probs: f.subarray(72) }, { w: it.width, h: it.height }).filter((e) => e.kind === k);
    if (n.startsWith('negative')) { if (n.includes('other')) other++; else neg++; if (d.length) ghosts[n.includes('other') ? 'other' : 'neg'].push(d[0].conf); continue; }
    if (!/^(real|lowlight)/.test(n)) continue;
    for (const [c, x, y] of it.gt) { const [cur, v, kind] = MONEY_CLASSES[c]; if (kind !== k) continue; total++; const e = d.find((e) => x > e.box[0] && y > e.box[1] && x < e.box[0] + e.box[2] && y < e.box[1] + e.box[3]); if (e) pos.push([e.conf, e.currency === cur && e.value === v]); }
  }
  console.log(k, half ? 'B' : 'A', 'objects', total); for (const t of [0.3, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9]) { const p = pos.filter((q) => q[0] >= t), r = p.filter((q) => q[1]).length; console.log('  conf>=' + t, 'spoken', (100 * p.length / total).toFixed(1) + '%', 'right', (100 * r / Math.max(1, p.length)).toFixed(1) + '%', 'ghost images', ghosts.neg.filter((c) => c >= t).length + '/' + neg, 'other currency', ghosts.other.filter((c) => c >= t).length + '/' + other); }
}
