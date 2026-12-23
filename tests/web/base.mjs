// What every browser test starts from: it first makes sure that the website comes from the server of this run.
import { test as base, expect } from '@playwright/test'; import { appendFileSync } from 'node:fs'; import { join } from 'node:path'; import { dir } from './run.mjs';
export { expect }; export const log = (s) => { appendFileSync(join(dir, 'web.txt'), s + '\n'); console.log(s); };
export const test = base.extend({ ownServer: [async ({ request, baseURL }, use) => {
  for (const p of ['', 'app/']) expect((await request.get(baseURL + p)).headers()['x-openeyes-run'], `${baseURL}${p} must come from the server of this run`).toBe(process.env.OE_RUN); await use();
}, { auto: true }] });
