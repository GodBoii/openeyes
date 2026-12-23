// Text detection post-processing, reading order (right-to-left aware) and honesty.
const CHARS = '!"#$%\'()*+,-./0123456789:;=?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]_abcdefghijklmnopqrstuvwxyzé־אבגדהוזחטיךכלםמןנסעףפץצקרשת–•₪€■±&';
export const HEB = /[\u0590-\u05FF]/;
const count = (s, r) => (s.match(r) || []).length;
export const isHebrew = (s) => count(s, /[\u05D0-\u05EA]/g) > count(s, /[A-Za-z]/g);

/** Greedy CTC with per-character certainty. */
export function ctc(index, prob) {
  let text = '', last = 0, sum = 0, n = 0, low = 1;
  for (let t = 0; t < index.length; t++) {
    const k = index[t];
    if (k && k !== last) { text += k === 121 ? ' ' : (CHARS[k - 1] || ''); sum += prob[t]; n++; if (prob[t] < low) low = prob[t]; }
    last = k;
  }
  text = text.replace(/\s+/g, ' ').trim();
  return { text, conf: n ? sum / n : 0, low: n ? low : 0 };
}

/** The surer of two readings. A lost letter is the more common mistake, so a longer
 *  reading wins when nearly as sure. Doubled capitals are usually one wide letter read
 *  twice, doubled small letters ("floor") are usually real. */
export function surer(a, b) {
  const v = (x) => x.conf + x.low * 0.1, n = (x) => x.text.replace(/(.)\1+/g, '$1').length, dbl = (x) => (x.text.match(/([a-z])\1/g) || []).length;
  return v(b) - v(a) + (n(b) > n(a) ? 0.06 : n(b) < n(a) ? -0.06 : 0.03 * Math.sign(dbl(b) - dbl(a))) > 0 ? b : a;
}

/** Text map -> tilted word boxes -> lines. Coordinates come back in frame pixels. */
export function findLines(map, w, h, frameW, frameH, thresh = 60) {
  const seen = new Uint8Array(w * h), comps = [];
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || map[s] < thresh) continue;
    const st = [s], px = []; seen[s] = 1; let c = 0;
    while (st.length) {
      const p = st.pop(), x = p % w; px.push(p); c += map[p];
      if (x > 0 && !seen[p - 1] && map[p - 1] >= thresh) { seen[p - 1] = 1; st.push(p - 1); }
      if (x < w - 1 && !seen[p + 1] && map[p + 1] >= thresh) { seen[p + 1] = 1; st.push(p + 1); }
      if (p >= w && !seen[p - w] && map[p - w] >= thresh) { seen[p - w] = 1; st.push(p - w); }
      if (p < w * h - w && !seen[p + w] && map[p + w] >= thresh) { seen[p + w] = 1; st.push(p + w); }
    }
    if (px.length >= 6 && c / px.length > 130) comps.push(px);
  }
  if (!comps.length) return { angle: 0, lines: [], weak: false };
  let ms = 0, mn = 0; for (const px of comps) for (const p of px) { ms += map[p]; mn++; } const weak = ms / mn < 240; // faint or blurred print
  // Page tilt: weighted median of the main axis of long words.
  const an = [];
  for (const px of comps) {
    let mx = 0, my = 0; for (const p of px) { mx += p % w; my += (p / w) | 0; } mx /= px.length; my /= px.length;
    let a = 0, b = 0, d = 0; for (const p of px) { const x = p % w - mx, y = ((p / w) | 0) - my; a += x * x; b += x * y; d += y * y; }
    const t = Math.sqrt((a - d) * (a - d) + 4 * b * b), l1 = (a + d + t) / 2, l2 = (a + d - t) / 2;
    if (l1 > 5 * (l2 + px.length * 0.1)) an.push([0.5 * Math.atan2(2 * b, a - d), Math.sqrt(l1)]);
  }
  let angle = 0;
  if (an.length) {
    // Doubling the angle makes +90 and -90 degrees neighbours.
    let sx = 0, sy = 0; for (const [q, k] of an) { sx += Math.cos(2 * q) * k; sy += Math.sin(2 * q) * k; }
    const mean = Math.atan2(sy, sx) / 2;
    const near = an.map(([q, k]) => { let e = q - mean; while (e > Math.PI / 2) e -= Math.PI; while (e < -Math.PI / 2) e += Math.PI; return [e, k]; }).sort((p, q) => p[0] - q[0]);
    let tot = near.reduce((p, q) => p + q[1], 0) / 2, i = 0; while (i < near.length - 1 && (tot -= near[i][1]) > 0) i++;
    angle = mean + near[i][0]; if (Math.abs(angle) < 0.012) angle = 0;
  }
  const co = Math.cos(angle), si = Math.sin(angle), words = [];
  for (const px of comps) {
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const p of px) { const x = p % w + 0.5, y = ((p / w) | 0) + 0.5, u = x * co + y * si, v = -x * si + y * co; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
    const W = u1 - u0 + 1, H = v1 - v0 + 1, d = W * H * 1.35 / (2 * (W + H));
    if (H + 2 * d < 4) continue;
    words.push({ u0: u0 - d, u1: u1 + d, v0: v0 - d, v1: v1 + d });
  }
  const lines = joinWords(words), sx = frameW / w, sy = frameH / h;
  const pt = (u, v) => [(u * co - v * si) * sx, (u * si + v * co) * sy];
  for (const l of lines) {
    const box = (u0, u1, v0, v1) => { const p = (v1 - v0) * 0.05, e = (v1 - v0) * (weak ? 0.25 : 0.17); return [...pt(u0 - e, v0 - p), ...pt(u1 + e, v0 - p), ...pt(u1 + e, v1 + p), ...pt(u0 - e, v1 + p)]; };
    l.quad = box(l.u0, l.u1, l.v0, l.v1);
    for (const w of l.words) w.quad = box(w.u0, w.u1, l.v0, l.v1);
    l.heightPx = (l.v1 - l.v0) * sy;
  }
  return { angle, lines, weak };
}

function joinWords(words) {
  words.sort((a, b) => a.u0 - b.u0);
  const lines = [];
  for (const w of words) {
    const h = w.v1 - w.v0, c = (w.v0 + w.v1) / 2; let best = null, bd = 1e9;
    for (const l of lines) {
      const last = l.last, lh = last.v1 - last.v0, gap = w.u0 - l.u1, H = Math.min(h, lh);
      const ov = Math.min(w.v1, last.v1) - Math.max(w.v0, last.v0);
      if (ov < 0.5 * H || Math.max(h, lh) > 2.4 * H || gap > 1.1 * Math.max(h, lh) || gap < -1.2 * H) continue;
      const d = Math.abs(c - (last.v0 + last.v1) / 2) + Math.max(0, gap); if (d < bd) { bd = d; best = l; }
    }
    if (best) { best.u1 = Math.max(best.u1, w.u1); best.v0 = Math.min(best.v0, w.v0); best.v1 = Math.max(best.v1, w.v1); best.hs.push(h); best.last = w; best.words.push(w); } else lines.push({ u0: w.u0, u1: w.u1, v0: w.v0, v1: w.v1, hs: [h], last: w, words: [w] });
  }
  for (const l of lines) { l.h = l.hs.sort((a, b) => a - b)[l.hs.length >> 1]; delete l.last; delete l.hs; }
  return lines;
}

/** Order lines the way a person reads: blocks top to bottom, columns by script side. */
export function readingOrder(lines, rtl) {
  if (lines.length < 2) return lines.map((l) => [l]);
  const rows = [], byV = [...lines].sort((a, b) => (a.v0 + a.v1) - (b.v0 + b.v1));
  for (const l of byV) {
    const c = (l.v0 + l.v1) / 2, r = rows.find((q) => Math.abs(q.c - c) < 0.45 * Math.min(q.h, l.v1 - l.v0) && !q.items.some((o) => Math.min(o.u1, l.u1) - Math.max(o.u0, l.u0) > 0.2 * Math.min(o.u1 - o.u0, l.u1 - l.u0)));
    if (r) { r.items.push(l); r.c = (r.c * (r.items.length - 1) + c) / r.items.length; } else rows.push({ c, h: l.v1 - l.v0, items: [l] });
  }
  rows.sort((a, b) => a.c - b.c);
  // Recursive cut: a clean vertical gutter with real paragraphs on both sides means columns.
  const cut = (rs) => {
    const all = rs.flatMap((r) => r.items), multi = rs.filter((r) => r.items.length > 1).length;
    if (rs.length >= 4 && multi >= 3) {
      const lo = Math.min(...all.map((l) => l.u0)), hi = Math.max(...all.map((l) => l.u1));
      for (let k = 6; k < 34; k++) {
        const x = lo + (hi - lo) * k / 40, L = all.filter((l) => l.u1 <= x), R = all.filter((l) => l.u0 >= x);
        if (L.length + R.length !== all.length || L.length < 3 || R.length < 3) continue;
        const wide = (g) => g.map((l) => (l.u1 - l.u0) / l.h).sort((a, b) => a - b)[g.length >> 1];
        if (Math.min(wide(L), wide(R)) < 6) continue; // price column: read row by row
        const f = (side) => cut(rs.map((r) => ({ ...r, items: r.items.filter((l) => side.includes(l)) })).filter((r) => r.items.length));
        return rtl ? [...f(R), ...f(L)] : [...f(L), ...f(R)];
      }
      // A full-width heading above columns: peel it off and retry.
      if (rs[0].items.length === 1) return [rs[0].items, ...cut(rs.slice(1))];
    }
    return rs.map((r) => r.items.sort((a, b) => (rtl ? b.u1 - a.u1 : a.u0 - b.u0)));
  };
  return cut(rows);
}

/**
 * Digits run left to right inside a right-to-left line, which a line reader
 * scrambles. `words` are the same line read word by word, already in reading
 * order; number words from there replace the ones in the line.
 */
export function mergeNumbers(line, words) {
  const num = (t) => (t.match(/\d/g) || []).length;
  // A sentence dot belongs after the number, not before it.
  for (const w of words) w.text = w.text.replace(/^([.,])(\d[\d:.,/-]*)$/, '$2$1');
  const a = line.text.split(' '), b = words.filter((w) => w.text);
  if (a.length === b.length) {
    let low = line.low, conf = line.conf; const t = a.map((x, i) => { if (!num(x) && !num(b[i].text)) return x; low = Math.min(low, b[i].low); conf = Math.min(conf, b[i].conf); return b[i].text; });
    return { text: t.join(' '), conf, low };
  }
  // Different word counts: keep line words, swap numbers in order when they pair up.
  const ia = a.map((x, i) => (num(x) ? i : -1)).filter((i) => i >= 0), nb = b.filter((w) => num(w.text));
  if (ia.length === nb.length) { const t = [...a]; ia.forEach((i, k) => { t[i] = nb[k].text; }); return { text: t.join(' '), conf: Math.min(line.conf, ...nb.map((w) => w.conf)), low: Math.min(line.low, ...nb.map((w) => w.low)) }; }
  const avg = b.reduce((s, w) => s + w.conf * w.text.length, 0) / (b.reduce((s, w) => s + w.text.length, 0) || 1);
  return { text: b.map((w) => w.text).join(' '), conf: avg * 0.97, low: Math.min(...b.map((w) => w.low)) };
}

/** Is there anything speakable, or only speckle read as letters? */
export function plausible(text, conf) {
  const s = text.replace(/\s/g, ''); if (!s) return false;
  const good = count(s, /[\p{L}\p{N}₪$€%]/gu); if (good / s.length < 0.5) return false;
  if (s.length === 1) return conf > 0.93 && /[\p{L}\p{N}]/u.test(s);
  if (count(s, /[\u05D0-\u05EA]/g) && count(s, /[A-Za-z]/g) && s.length < 5 && conf < 0.9) return false;
  return conf >= (s.length <= 3 ? 0.8 : 0.6);
}
export const SURE_TEXT = 0.8;

/** Share of words two readings have in common, to avoid reading a page twice. */
export function sameText(a, b) {
  const A = new Set(a.toLowerCase().split(/\s+/).filter((w) => w.length > 1)), B = new Set(b.toLowerCase().split(/\s+/).filter((w) => w.length > 1));
  if (!A.size || !B.size) return a === b;
  let n = 0; for (const w of A) if (B.has(w)) n++;
  return n / Math.min(A.size, B.size) > 0.6;
}
