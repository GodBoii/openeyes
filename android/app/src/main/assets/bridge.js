// Connects the shared core (web/core/engine.js) to Kotlin. No logic lives here.
import { Engine, makeLang, parseCommand } from 'core/engine.js';

const TYPES = { f: Float32Array, i: Int32Array, u: Uint8Array };
const bytes = (b) => new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
let engine = null;
const emit = (e) => __emit(JSON.stringify(e));

// Commands queued by the UI (new mode, new language) take effect between model
// runs, so changing mode never waits for a long page to finish.
function drain() {
  for (;;) {
    const c = __command(); if (!c) return;
    const m = JSON.parse(c);
    if (m.type === 'lang') { const L = makeLang(m.code, __text(`core/i18n/${m.code}.json`), __text('core/i18n/en.json')); if (engine) engine.setLang(L); else engine = new Engine(host, L, m.today ? { today: new Date(m.today) } : {}); }
    else if (!engine) continue; // nothing to change before a language is chosen
    else if (m.type === 'mode') engine.setMode(m.mode, m.target || undefined);
    else if (m.type === 'again') engine.again();
    else if (m.type === 'phrase') emit({ type: 'command', phrase: m.phrase, result: parseCommand(engine.L, m.phrase) });
  }
}
const host = {
  has: (name) => __has(name), // still opening? Describe without it for now
  async infer(name, quad, w, h) {
    drain();
    const flat = __infer(name, JSON.stringify(quad), w, h), out = {}; // [name, type, bytes, name, type, bytes, ...]
    for (let i = 0; i < flat.length; i += 3) { const b = bytes(flat[i + 2]); out[flat[i]] = flat[i + 1] === 'u' ? b : new TYPES[flat[i + 1]](b.buffer, b.byteOffset, b.byteLength / 4); }
    drain();
    return out;
  },
  async pixels(quad, w, h) { return bytes(__pixels(JSON.stringify(quad), w, h)); },
  emit,
};
globalThis.__oe = { drain, async tick(now, w, h, focal, speaking, lux) { drain(); return await engine.tick(now, { frame: { w, h, focal: focal || undefined }, speaking, lux: lux < 0 ? null : lux }); } };
