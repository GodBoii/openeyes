// Every file the site needs must be in the service worker's list, or offline breaks.
import { readFileSync, readdirSync, existsSync } from 'node:fs'; const w = new URL('../web/', import.meta.url), list = eval(readFileSync(new URL('sw.js', w), 'utf8').match(/const FILES = (\[[\s\S]*?\]);/)[1]); let bad = 0;
const all = ['core', 'core/i18n', 'app'].flatMap((d) => readdirSync(new URL(d + '/', w)).filter((f) => /\.(js|json|css|html)$/.test(f)).map((f) => d + '/' + f)); for (const f of all) if (!list.includes(f)) { bad++; console.log('not available offline: ' + f); }
for (const f of list) if (!f.endsWith('/') && !existsSync(new URL(f, w))) { bad++; console.log('listed but missing: ' + f); } console.log(bad ? 'FAIL' : 'ok'); process.exit(bad ? 1 : 0);
