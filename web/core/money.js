// Money recognition: pure decoding, no DOM, no wording. Shared by the web app and Android (QuickJS).
// The host cuts MONEY_SPEC.quad(frame), a square around the whole frame (outside = black), to size x size,
// RGB 0..255 planar, and runs models/money.onnx. Everything else is inside the model: exposure gain,
// mean/std, a detector that proposes up to 12 objects, and a second network that reads each one.

export const MONEY_CLASSES = [
  ['ILS', 20, 'note'], ['ILS', 50, 'note'], ['ILS', 100, 'note'], ['ILS', 200, 'note'],
  ['USD', 1, 'note'], ['USD', 2, 'note'], ['USD', 5, 'note'], ['USD', 10, 'note'],
  ['USD', 20, 'note'], ['USD', 50, 'note'], ['USD', 100, 'note'],
  ['ILS', 0.1, 'coin'], ['ILS', 0.5, 'coin'], ['ILS', 1, 'coin'], ['ILS', 2, 'coin'], ['ILS', 5, 'coin'], ['ILS', 10, 'coin'],
  ['USD', 0.01, 'coin'], ['USD', 0.05, 'coin'], ['USD', 0.1, 'coin'], ['USD', 0.25, 'coin'],
];

export const MONEY_SPEC = {
  size: 640, range: [0, 255], mean: [0, 0, 0], std: [1, 1, 1], // identity on purpose, see above
  outputs: ['dets', 'probs'], slots: 12, classes: 22, // class 21 = "not money"
  /** Square around the whole frame, in frame pixels. */
  quad({ w, h }) { const s = Math.max(w, h), x = (w - s) / 2, y = (h - s) / 2; return [x, y, x + s, y, x + s, y + s, x, y + s]; },
};

// Honesty thresholds, chosen on held-out data (tools/money/REPORT.md). Coins are always harder than notes.
export const MONEY_LIMITS = {
  note: { detect: 0.2, think: 0.4, certain: 0.65 },
  coin: { detect: 0.3, think: 0.55, certain: 0.8 },
};

function overlap(a, b) {
  const w = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]);
  const h = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);
  if (w <= 0 || h <= 0) return [0, 0];
  const i = w * h, p = a[2] * a[3], q = b[2] * b[3];
  return [i / (p + q - i), i / Math.min(p, q)];
}

export function moneyLevel(kind, conf) {
  const t = MONEY_LIMITS[kind];
  return conf >= t.certain ? 'certain' : conf >= t.think ? 'think' : 'unknown';
}

/**
 * outputs: {dets, probs}. dets: slots x [x0, y0, x1, y1, P(object), kind 0 note / 1 coin], coordinates 0..1
 * of the letterboxed input. probs: slots x 22. meta: {w, h} of the original frame.
 * Returns detections, best first. conf is P(object) and P(value) combined; `alt` is the runner-up value.
 */
export function decodeMoney(outputs, meta) {
  const { dets, probs } = outputs, C = MONEY_SPEC.classes, w = (meta && meta.w) || 1, h = (meta && meta.h) || 1, side = Math.max(w, h);
  const found = [];
  for (let n = 0; n < MONEY_SPEC.slots; n++) {
    const o = n * 6, p = dets[o + 4], kind = dets[o + 5] > 0.5 ? 'coin' : 'note';
    if (!(p >= MONEY_LIMITS[kind].detect)) continue;
    let best = -1, next = -1, pb = -1, pn = -1;
    for (let c = 0; c < C - 1; c++) {
      if (MONEY_CLASSES[c][2] !== kind) continue;
      const q = probs[n * C + c];
      if (q > pb) { next = best; pn = pb; best = c; pb = q; } else if (q > pn) { next = c; pn = q; }
    }
    if (probs[n * C + C - 1] > pb) continue; // the reader says: this is not money
    const map = (v, len) => Math.min(1, Math.max(0, ((v - 0.5) * side) / len + 0.5));
    const x0 = map(dets[o], w), y0 = map(dets[o + 1], h), x1 = map(dets[o + 2], w), y1 = map(dets[o + 3], h);
    if (x1 - x0 < 0.01 || y1 - y0 < 0.01) continue;
    const [currency, value] = MONEY_CLASSES[best], a = MONEY_CLASSES[next], k = Math.sqrt(p);
    found.push({ currency, value, kind, conf: k * pb, seen: p, box: [x0, y0, x1 - x0, y1 - y0], alt: { currency: a[0], value: a[1], conf: k * pn } });
  }
  found.sort((a, b) => b.seen - a.seen);
  const keep = [];
  for (const d of found) {
    if (!keep.some((e) => { const [iou, inside] = overlap(d.box, e.box); return d.kind === e.kind ? iou > 0.45 || inside > 0.85 : iou > 0.6; })) keep.push(d);
  }
  for (const d of keep) d.level = moneyLevel(d.kind, d.conf);
  return keep.sort((a, b) => b.conf - a.conf);
}

/**
 * Temporal voting. history: detections of the last frames, oldest first (about 3 to 5 frames).
 * Returns one entry per object, [{currency, value, kind, conf, sure, level, box}], largest value first.
 * When frames disagree an object is at most "think" (sure: false). Objects nobody can read are left out,
 * unless opts.unknown is set; then they come back with value null.
 */
export function mergeMoney(history, opts = {}) {
  const frames = history.filter(Boolean), out = [];
  for (const kind of ['note', 'coin']) {
    const per = frames.map((f) => f.filter((d) => d.kind === kind));
    const counts = per.map((f) => f.length).sort((a, b) => a - b);
    const total = counts.length ? counts[Math.floor(counts.length / 2)] : 0; // median: one-frame ghosts vanish
    if (!total) continue;
    const slots = new Map(); // "currency value #n", so two equal notes are two slots
    for (const f of per) {
      const n = new Map();
      for (const d of f) {
        const key = d.currency + ' ' + d.value, c = (n.get(key) || 0) + 1, id = key + ' ' + c; n.set(key, c);
        const s = slots.get(id) || { currency: d.currency, value: d.value, sum: 0, hits: 0 };
        s.sum += d.conf; s.hits++; s.box = d.box; slots.set(id, s);
      }
    }
    const active = per.filter((f) => f.length).length;
    for (const s of [...slots.values()].sort((a, b) => b.sum - a.sum).slice(0, total)) {
      const vote = s.hits / active, conf = (s.sum / s.hits) * Math.sqrt(vote); let level = moneyLevel(kind, conf);
      if (level === 'certain' && vote < 0.75) level = 'think';
      const known = level !== 'unknown'; if (!known && !opts.unknown) continue;
      out.push({ currency: known ? s.currency : null, value: known ? s.value : null, kind, conf, sure: level === 'certain', level, box: s.box });
    }
  }
  return out.sort((a, b) => (a.kind === b.kind ? b.value - a.value : a.kind === 'note' ? -1 : 1));
}
