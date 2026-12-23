// Cuts a (possibly tilted) piece out of a picture and scales it for a model.
// Android has the same routine in Sampler.kt; tests compare the two numerically.

/** @param img {data: RGBA bytes, w, h} */
export function makePyramid(img) { return { levels: [img] }; }
function half(s) {
  const w = s.w >> 1, h = s.h >> 1, d = new Uint8Array(w * h * 4), a = s.data, W = s.w * 4;
  for (let y = 0, o = 0; y < h; y++) for (let x = 0, i = y * 2 * W; x < w; x++, i += 8, o += 4) {
    d[o] = (a[i] + a[i + 4] + a[i + W] + a[i + W + 4] + 2) >> 2; d[o + 1] = (a[i + 1] + a[i + 5] + a[i + W + 1] + a[i + W + 5] + 2) >> 2; d[o + 2] = (a[i + 2] + a[i + 6] + a[i + W + 2] + a[i + W + 6] + 2) >> 2;
  }
  return { data: d, w, h };
}
/** out: Float32 planar RGB (chw) or Uint8 interleaved when bytes = true */
export function sample(pyr, quad, W, H, bytes = false) {
  const ux = (quad[2] - quad[0]) / W, uy = (quad[3] - quad[1]) / W, vx = (quad[6] - quad[0]) / H, vy = (quad[7] - quad[1]) / H;
  const step = Math.max(Math.hypot(ux, uy), Math.hypot(vx, vy)); let lv = 0;
  for (let s = step; s > 1.5 && lv < 6; s /= 2) lv++;
  while (pyr.levels.length <= lv) { const l = pyr.levels[pyr.levels.length - 1]; if (l.w < 4 || l.h < 4) break; pyr.levels.push(half(l)); }
  lv = Math.min(lv, pyr.levels.length - 1);
  const { data: a, w, h } = pyr.levels[lv], k = 1 / (1 << lv), n = W * H, out = bytes ? new Uint8Array(n * 3) : new Float32Array(n * 3);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const sx = (quad[0] + ux * (x + 0.5) + vx * (y + 0.5)) * k - 0.5, sy = (quad[1] + uy * (x + 0.5) + vy * (y + 0.5)) * k - 0.5;
    if (sx < -1 || sy < -1 || sx > w || sy > h) continue;
    const x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0;
    const xa = x0 < 0 ? 0 : x0 > w - 1 ? w - 1 : x0, xb = x0 + 1 > w - 1 ? w - 1 : x0 + 1, ya = y0 < 0 ? 0 : y0 > h - 1 ? h - 1 : y0, yb = y0 + 1 > h - 1 ? h - 1 : y0 + 1;
    const p = (ya * w + xa) * 4, q = (ya * w + xb) * 4, r = (yb * w + xa) * 4, s = (yb * w + xb) * 4, A = (1 - fx) * (1 - fy), B = fx * (1 - fy), C = (1 - fx) * fy, D = fx * fy;
    for (let c = 0; c < 3; c++) {
      const v = a[p + c] * A + a[q + c] * B + a[r + c] * C + a[s + c] * D;
      if (bytes) out[i * 3 + c] = Math.round(v); else out[c * n + i] = v;
    }
  }
  return out;
}
