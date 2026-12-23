// Writes the reference numbers of web/core/sample.js that SamplerTest compares with.
//   node android/app/src/test/sampler-fixtures.mjs
import { writeFileSync } from 'node:fs';
import { makePyramid, sample } from '../../../../web/core/sample.js';
const w = 97, h = 61, d = new Uint8Array(w * h * 4);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) d[(y * w + x) * 4 + c] = (x * 7 + y * 13 * (c + 1) + ((x * y) % 31) * 5) & 255;
const cases = [
  { quad: [0, 0, 97, 0, 97, 61, 0, 61], w: 20, h: 14 }, { quad: [0, 0, 97, 0, 97, 97, 0, 97], w: 16, h: 16 },
  { quad: [20, 8, 70, 22, 64, 43, 14, 29], w: 48, h: 16 }, { quad: [90, 55, 10, 50, 11, 5, 91, 10], w: 13, h: 9 }, { quad: [-6, -6, 30, -6, 30, 20, -6, 20], w: 9, h: 7 },
];
for (const c of cases) { c.floats = [...sample(makePyramid({ data: d, w, h }), c.quad, c.w, c.h)].map((v) => +v.toFixed(4)); c.bytes = [...sample(makePyramid({ data: d, w, h }), c.quad, c.w, c.h, true)]; }
writeFileSync(new URL('./resources/sampler.json', import.meta.url), JSON.stringify({ w, h, cases }));
