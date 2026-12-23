// Turns a spoken phrase (from an on-device recogniser) into an action.
import { FINDABLE } from './labels.js';
const clean = (s) => s.toLowerCase().replace(/[.,!?"'׳״]/g, '').replace(/[\u0591-\u05C7]/g, '').trim();
const has = (s, w) => (' ' + s + ' ').includes(' ' + w + ' ') || (/[\u05D0-\u05EA]/.test(w) && s.split(' ').some((q) => q === 'ה' + w || q === 'את' + w || q === 'ל' + w));

/** @returns {{type:'mode'|'find'|'action', value:string}|null} */
export function parseCommand(L, phrase) {
  const s = clean(phrase), v = L.raw('voice');
  const thing = FINDABLE.find((k) => { const t = L.raw('things.' + k), al = (v.aliases && v.aliases[k]) || []; return [t.one, t.many, ...al].some((w) => has(s, clean(w))); });
  if (v.find.some((w) => has(s, clean(w)))) return { type: 'find', value: thing || '' };
  for (const [k, words] of Object.entries(v.commands)) if (words.some((w) => has(s, clean(w)))) return ['stop', 'repeat', 'help'].includes(k) ? { type: 'action', value: k } : { type: 'mode', value: k };
  return thing ? { type: 'find', value: thing } : null;
}
