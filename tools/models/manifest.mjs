// Writes web/models/models.json (size and content hash of every model).
import { createHash } from 'node:crypto'; import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const d = new URL('../../web/models/', import.meta.url), o = {};
for (const f of readdirSync(d).filter((x) => x.endsWith('.onnx')).sort()) { const b = readFileSync(new URL(f, d)); o[f.replace('.onnx', '')] = { file: f, bytes: b.length, sha: createHash('sha256').update(b).digest('hex').slice(0, 16) }; }
writeFileSync(new URL('models.json', d), JSON.stringify(o, null, 1) + '\n'); console.log(Object.keys(o).join(' '));
