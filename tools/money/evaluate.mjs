// Scores raw model outputs with the real shared decoder. usage: node evaluate.mjs dump.json [--csv]
import { readFileSync } from 'node:fs';
import { decodeMoney, MONEY_CLASSES } from '../../web/core/money.js';
const sets = JSON.parse(readFileSync(process.argv[2])), out = {};
for (const [name, items] of Object.entries(sets)) {
  const r = { images: items.length, objects: 0, found: 0, right: 0, certain: 0, certainRight: 0, think: 0, thinkRight: 0, unknown: 0, falseImages: 0, falseCertain: 0, extra: 0 }, per = {}, conf = {};
  for (const it of items) {
    const buf = readFileSync(it.raw), f = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
    const d = decodeMoney({ dets: f.subarray(0, 72), probs: f.subarray(72, 336) }, { w: it.width, h: it.height }), used = new Set();
    for (const [c, cx, cy] of it.gt) {
      const [cur, v, kind] = MONEY_CLASSES[c]; r.objects++;
      let best = -1, bd = 9; d.forEach((e, i) => { if (used.has(i) || e.kind !== kind) return; const x = (cx - e.box[0]) / e.box[2] - 0.5, y = (cy - e.box[1]) / e.box[3] - 0.5, q = Math.hypot(x, y); if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5 && q < bd) { bd = q; best = i; } });
      const p = (per[cur + v] ||= { n: 0, found: 0, right: 0, wrongCertain: 0 }); p.n++;
      if (best < 0) continue; used.add(best); const e = d[best], ok = e.currency === cur && e.value === v; r.found++; r.right += ok; p.found++; p.right += ok; r[e.level]++; if (e.level !== 'unknown') r[e.level + 'Right'] += ok;
      if (!ok) { const k = cur + v + '>' + e.currency + e.value; conf[k] = (conf[k] || 0) + 1; if (e.level === 'certain') p.wrongCertain++; }
    }
    const x = d.filter((e, i) => !used.has(i) && e.level !== 'unknown'); r.extra += x.length; if (x.length) r.falseImages++; if (x.some((e) => e.level === 'certain')) r.falseCertain++;
  }
  out[name] = { ...r, per, confusions: Object.fromEntries(Object.entries(conf).sort((a, b) => b[1] - a[1]).slice(0, 8)) };
  const pc = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
  console.log(`\n## ${name}: ${r.images} images, ${r.objects} objects\nfound ${pc(r.found, r.objects)} | value right when found ${pc(r.right, r.found)} | certain ${pc(r.certain, r.objects)} (right ${pc(r.certainRight, r.certain)}) | think ${pc(r.think, r.objects)} (right ${pc(r.thinkRight, r.think)}) | images with spurious money ${r.falseImages} (certain ${r.falseCertain})`);
  if (r.objects) console.log(Object.entries(per).map(([k, p]) => `${k} ${p.right}/${p.found}/${p.n}${p.wrongCertain ? ' WC' + p.wrongCertain : ''}`).join('  '), '\nconfusions', JSON.stringify(out[name].confusions));
}
