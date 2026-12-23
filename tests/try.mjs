import { run, load } from './host.mjs';
const [mode, ...files] = process.argv.slice(2);
for (const f of files) { const img = await load(f); for (const c of (process.env.L || 'en,he').split(',')) { const r = await run(img, mode, c, { target: process.env.TARGET, ticks: +(process.env.TICKS || 2) }); console.log(f.split('/').pop(), c, '|', r.said.join(' ¦ ')); } }
