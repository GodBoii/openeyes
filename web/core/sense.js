// Color, light, faces and money: small senses that need little or no model.

/** sRGB 0..255 -> [L, a, b] */
export function lab(r, g, b) {
  const f = (c) => { c /= 255; return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92; };
  r = f(r); g = f(g); b = f(b);
  const k = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = k((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), y = k(r * 0.2126 + g * 0.7152 + b * 0.0722), z = k((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/** Returns {name, mod} where mod is '', 'light' or 'dark'. */
export function nameColor(L, a, b) {
  const C = Math.hypot(a, b), h = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
  if (L < 14 && C < 14) return { name: 'black', mod: '' };
  // Room light tints white and grey things: a faint yellow or green is not a colour,
  // and a white cup in the shade looks grey to a camera. Say so.
  if (C < 8 || (C < 11 && L < 35) || (C < 13 && h > 95 && h < 175)) return L > 60 && L <= 88 ? { name: 'whitegray', mod: '' } : L > 88 ? { name: 'white', mod: '' } : L < 20 ? { name: 'black', mod: '' } : { name: 'gray', mod: L < 38 ? 'dark' : '' };
  if (h >= 55 && h < 105 && C < 24 && L > 66) return L > 90 && C < 12 ? { name: 'white', mod: '' } : { name: 'beige', mod: '' };
  const m = (d, l) => (L > l ? 'light' : L < d ? 'dark' : '');
  if (h < 14 || h >= 342) return L > 62 ? { name: 'pink', mod: '' } : L < 30 ? { name: 'burgundy', mod: '' } : { name: C < 42 && L > 45 ? 'pink' : 'red', mod: '' };
  if (h < 43) return L > 68 && C < 45 ? { name: 'pink', mod: '' } : L < 26 ? { name: 'burgundy', mod: '' } : C < 40 ? { name: 'brown', mod: m(32, 60) } : { name: 'red', mod: '' };
  if (h < 74) return L > 56 && C > 42 ? { name: 'orange', mod: '' } : L > 72 ? { name: 'beige', mod: '' } : { name: 'brown', mod: m(32, 58) };
  if (h < 100) return L > 62 ? { name: 'yellow', mod: '' } : L > 45 && C > 45 ? { name: 'yellow', mod: 'dark' } : { name: h < 88 ? 'brown' : 'olive', mod: '' };
  if (h < 122) return L > 80 && C > 40 ? { name: 'yellow', mod: '' } : L < 55 ? { name: 'olive', mod: '' } : { name: 'green', mod: m(35, 72) };
  if (h < 172) return { name: 'green', mod: m(35, 72) };
  if (h < 225) return { name: 'turquoise', mod: m(35, 80) };
  if (h < 307) return L > 66 ? { name: 'lightblue', mod: '' } : L < 27 ? { name: 'navy', mod: '' } : { name: 'blue', mod: '' };
  if (h < 322) return { name: 'purple', mod: m(28, 68) };
  return L > 60 ? { name: 'pink', mod: '' } : { name: 'purple', mod: m(28, 68) };
}
/** rgb: Uint8 array of a small centre patch. */
export function describeColor(L, rgb) {
  const n = rgb.length / 3, pts = []; let lum = 0;
  for (let i = 0; i < n; i++) { const p = lab(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]); pts.push(p); lum += p[0]; }
  lum /= n;
  // Three clusters are enough for "blue with white"; folds and shadows merge by name.
  let c = [0.15, 0.5, 0.85].map((q) => [...pts].sort((a, b) => a[0] - b[0])[Math.floor(q * (n - 1))].slice()), own = new Uint8Array(n);
  const d2 = (p, q) => 0.35 * (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  for (let it = 0; it < 8; it++) {
    const s = c.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < n; i++) { let b = 0; for (let k = 1; k < 3; k++) if (d2(pts[i], c[k]) < d2(pts[i], c[b])) b = k; own[i] = b; for (let j = 0; j < 3; j++) s[b][j] += pts[i][j]; s[b][3]++; }
    c = s.map((v, k) => (v[3] ? [v[0] / v[3], v[1] / v[3], v[2] / v[3], v[3]] : [...c[k].slice(0, 3), 0]));
  }
  const by = {};
  for (const k of c) { if (!k[3]) continue; const q = nameColor(k[0], k[1], k[2]); const e = by[q.name] || (by[q.name] = { ...q, share: 0, top: 0 }); e.share += k[3] / n; if (k[3] > e.top) { e.top = k[3]; e.mod = q.mod; } }
  const say = (q) => { const w = L.raw('color.names.' + q.name); return q.mod ? L.t('color.' + q.mod, { c: w }) : w; };
  const list = Object.values(by).sort((a, b) => b.share - a.share), a = list[0], b = list[1];
  let t = say(a);
  if (b && b.share > 0.36) t = L.t('color.two', { a: say(a), b: say(b) }); else if (b && b.share > 0.16) t = L.t('color.mostly', { a: say(a), b: say(b) });
  t = t[0].toUpperCase() + t.slice(1) + '.';
  return { text: lum < 9 ? t + ' ' + L.t('color.lowLight') : t, key: list.filter((q) => q.share > 0.16).map((q) => q.name + q.mod).join('+'), lum };
}

/** Light: 0..100. lux (phone light sensor) wins over the picture, which auto exposure flattens. */
export function lightLevel(rgb, lux) {
  let s = 0, l = 0, r = 0, w = Math.sqrt(rgb.length / 3);
  for (let i = 0; i < rgb.length; i += 3) { const y = 0.2126 * rgb[i] + 0.7152 * rgb[i + 1] + 0.0722 * rgb[i + 2]; s += y; if ((i / 3) % w < w / 2) l += y; else r += y; }
  const n = rgb.length / 3, mean = s / n / 255; let v;
  if (lux != null && lux >= 0) v = Math.min(100, Math.log10(1 + lux) / 4 * 100); else v = Math.min(100, Math.pow(mean, 0.8) * 110);
  const cuts = lux != null && lux >= 0 ? [20, 40, 68, 85] : [9, 24, 62, 84];
  const level = cuts.filter((c) => v >= c).length, bal = (r - l) / (s || 1);
  return { value: Math.round(v), level, balance: bal, freq: Math.round(180 * Math.pow(2, v / 100 * 3)) };
}

/** YuNet outputs (640x640 letterboxed square) -> faces with eye, nose and mouth points. */
export function decodeFaces(out, size, min = 0.75) {
  const r = [];
  for (const st of [8, 16, 32]) {
    const g = size / st, cls = out['cls_' + st], obj = out['obj_' + st], bb = out['bbox_' + st], kp = out['kps_' + st];
    for (let i = 0; i < g * g; i++) {
      const conf = Math.sqrt(Math.min(1, Math.max(0, cls[i])) * Math.min(1, Math.max(0, obj[i]))); if (conf < min) continue;
      const cx = i % g, cy = (i / g) | 0, x = (cx + bb[i * 4]) * st, y = (cy + bb[i * 4 + 1]) * st, w = Math.exp(bb[i * 4 + 2]) * st, h = Math.exp(bb[i * 4 + 3]) * st, p = [];
      for (let k = 0; k < 5; k++) p.push((kp[i * 10 + 2 * k] + cx) * st, (kp[i * 10 + 2 * k + 1] + cy) * st);
      r.push({ key: 'face', conf, box: [x - w / 2, y - h / 2, x + w / 2, y + h / 2], pts: p });
    }
  }
  r.sort((a, b) => b.conf - a.conf); const keep = [];
  for (const f of r) if (!keep.some((k) => { const x = Math.min(k.box[2], f.box[2]) - Math.max(k.box[0], f.box[0]), y = Math.min(k.box[3], f.box[3]) - Math.max(k.box[1], f.box[1]); return x > 0 && y > 0 && x * y > 0.3 * Math.min((k.box[2] - k.box[0]) * (k.box[3] - k.box[1]), (f.box[2] - f.box[0]) * (f.box[3] - f.box[1])); })) keep.push(f);
  return keep;
}
const REF = [38.2946, 51.6963, 73.5318, 51.5014, 56.0252, 71.7366, 41.5493, 92.3655, 70.7299, 92.2041];
/** Quad in source pixels that maps the face onto the 112x112 pose the expression model expects. */
export function faceQuad(p) {
  let sx = 0, sy = 0, dx = 0, dy = 0; for (let i = 0; i < 5; i++) { sx += REF[2 * i]; sy += REF[2 * i + 1]; dx += p[2 * i]; dy += p[2 * i + 1]; } sx /= 5; sy /= 5; dx /= 5; dy /= 5;
  let a = 0, b = 0, n = 0; for (let i = 0; i < 5; i++) { const x = REF[2 * i] - sx, y = REF[2 * i + 1] - sy, u = p[2 * i] - dx, v = p[2 * i + 1] - dy; a += x * u + y * v; b += x * v - y * u; n += x * x + y * y; } a /= n; b /= n;
  const q = []; for (const [x, y] of [[0, 0], [112, 0], [112, 112], [0, 112]]) q.push(a * (x - sx) - b * (y - sy) + dx, b * (x - sx) + a * (y - sy) + dy);
  return q;
}
/** FER logits -> probability of a smile. We say nothing about other moods: too easy to get wrong. */
export function smile(label) { let s = 0, m = -1e9; for (const v of label) if (v > m) m = v; for (const v of label) s += Math.exp(v - m); return Math.exp(label[3] - m) / s; }

export function phraseFaces(L, n, smiling) {
  if (!n) return L.t('face.none');
  if (n === 1) return L.sentence([L.t('face.one'), smiling ? L.t('face.smiling') : '']) + '.';
  const many = L.t('face.many', { n: L.number(n, 'm') });
  return L.sentence([many, !smiling ? '' : smiling === n ? L.t('face.allSmiling') : smiling === 1 ? L.t('face.oneSmiling') : L.t('face.someSmiling', { n: L.number(smiling, 'm') })]) + '.';
}

const HEVEN = { 2: 'שני שקלים' };
export function moneyName(L, m) {
  const c = 'money.' + m.currency + '.';
  if (m.kind === 'note') return m.currency === 'USD' && m.value === 1 ? L.t(c + 'one') : L.t(c + 'note', { v: m.value });
  if (m.currency === 'ILS') return m.value >= 2 ? (L.code === 'he' && HEVEN[m.value] ? 'מטבע של ' + HEVEN[m.value] : L.t(c + 'coin', { v: m.value })) : m.value === 1 ? L.t(c + 'one') : m.value === 0.5 ? L.t(c + 'half') : L.t(c + 'agorot', { v: Math.round(m.value * 100) });
  const k = { 25: 'quarter', 10: 'dime', 5: 'nickel', 1: 'penny' }[Math.round(m.value * 100)];
  return k ? L.t(c + k) : L.t(c + 'coin', { v: Math.round(m.value * 100) });
}
export function moneyTotal(L, cur, sum) {
  const c = 'money.' + cur + '.', whole = Math.floor(sum + 1e-6), part = Math.round((sum - whole) * 100);
  const a = whole ? (cur === 'USD' && whole === 1 ? L.t(c + 'oneTotal') : L.t(c + 'total', { v: whole })) : '', b = part ? L.t(c + 'agorotTotal', { v: part }) : '';
  return a && b ? L.t(c + 'and', { a, b }) : a || b;
}
/** list: [{currency,value,kind,conf,sure}] */
export function phraseMoney(L, list) {
  if (!list.length) return L.t('money.none');
  if (list.some((m) => m.sure === false)) {
    const s = [...new Set(list.map((m) => moneyName(L, m)))];
    return L.t('money.unsure', { m: s.length > 3 ? s.slice(0, 3).join(', ') : s.join(', ') });
  }
  const g = new Map(); for (const m of list) { const n = moneyName(L, m), e = g.get(n) || { n: 0 }; e.n++; g.set(n, e); }
  let t = [...g].map(([n, e]) => (e.n > 1 ? L.t('money.several', { n: L.number(e.n, 'f'), m: n }) : n)).join(', ');
  t = t[0].toUpperCase() + t.slice(1) + '.';
  if (list.length > 1) for (const cur of ['ILS', 'USD']) { const q = list.filter((m) => m.currency === cur); if (q.length > 1) t += ' ' + L.t('money.sum', { v: moneyTotal(L, cur, q.reduce((s, m) => s + m.value, 0)) }); }
  return t;
}
