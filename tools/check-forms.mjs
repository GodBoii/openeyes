// Validates the issue forms against GitHub's rules, so a broken form never reaches a tester.
import { readFileSync, readdirSync } from 'node:fs'; import * as yaml from 'js-yaml';
const d = new URL('../.github/ISSUE_TEMPLATE/', import.meta.url); let bad = 0; const fail = (f, m) => { bad++; console.log(`FAIL ${f}: ${m}`); };
const TOP = ['name', 'description', 'title', 'labels', 'assignees', 'projects', 'type', 'body'], ATTR = { markdown: ['value'], input: ['label', 'description', 'placeholder', 'value'], textarea: ['label', 'description', 'placeholder', 'value', 'render'], dropdown: ['label', 'description', 'options', 'multiple', 'default'], checkboxes: ['label', 'description', 'options'] };
for (const f of readdirSync(d).filter((x) => /\.ya?ml$/.test(x) && x !== 'config.yml')) {
  const y = yaml.load(readFileSync(new URL(f, d), 'utf8')), ids = new Set(), labels = new Set(); for (const k of ['name', 'description', 'body']) if (!y[k]) fail(f, 'missing ' + k); for (const k of Object.keys(y)) if (!TOP.includes(k)) fail(f, 'unknown key ' + k);
  if (!y.body.some((b) => b.type !== 'markdown')) fail(f, 'needs one field that is not markdown');
  for (const b of y.body) { const A = ATTR[b.type], a = b.attributes || {}; if (!A) { fail(f, 'unknown type ' + b.type); continue; } for (const k of Object.keys(a)) if (!A.includes(k)) fail(f, `${b.type} has unknown ${k}`); if (b.type === 'markdown') { if (!a.value) fail(f, 'empty markdown'); continue; }
    if (!a.label) fail(f, 'field without label'); if (labels.has(a.label)) fail(f, 'duplicate label'); labels.add(a.label); if (!/^[\w-]+$/.test(b.id || '')) fail(f, 'bad id ' + b.id); if (ids.has(b.id)) fail(f, 'duplicate id ' + b.id); ids.add(b.id); if (b.validations && Object.keys(b.validations).some((k) => k !== 'required')) fail(f, 'unknown validation');
    if (b.type === 'dropdown') { if (!a.options?.length) fail(f, 'no options'); for (const o of a.options || []) { if (typeof o !== 'string') fail(f, `option ${o} must be quoted text`); else if (/^none$/i.test(o)) fail(f, 'the option "None" is reserved by GitHub'); } if (new Set(a.options).size !== a.options?.length) fail(f, 'duplicate options'); } }
  console.log('ok   ' + f + ' (' + y.body.length + ' blocks)');
}
const c = yaml.load(readFileSync(new URL('config.yml', d), 'utf8')); for (const l of c.contact_links || []) if (!l.name || !l.url || !l.about) fail('config.yml', 'contact link needs name, url, about'); process.exit(bad ? 1 : 0);
