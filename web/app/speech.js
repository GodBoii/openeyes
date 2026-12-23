// Calm speech. Only voices that live on the device are used: some browsers offer
// network voices, and those would send the text away.
export class Speaker {
  constructor({ live, onStart, onChunk, onVoiceMissing }) {
    this.onChunk = onChunk || (() => {});
    this.synth = window.speechSynthesis || null; this.live = live; this.onStart = onStart || (() => {}); this.onVoiceMissing = onVoiceMissing || (() => {});
    this.rate = 1; this.queue = []; this.current = null; this.tag = 'en-US'; this.voice = null; this.log = []; this.last = ''; this.until = 0;
    if (this.synth) { const f = () => this.pick(); this.synth.addEventListener?.('voiceschanged', f); }
  }
  setLang(tag) { this.tag = tag; this.pick(); clearTimeout(this.vt); this.vt = setTimeout(() => { this.pick(); if (!this.voice) this.onVoiceMissing(); }, 1500); }
  pick() {
    if (!this.synth) return; const base = this.tag.slice(0, 2), al = base === 'he' ? ['he', 'iw'] : [base];
    const v = this.synth.getVoices().filter((x) => al.includes(x.lang.slice(0, 2).toLowerCase()) && x.localService);
    const score = (x) => (x.lang.replace('_', '-') === this.tag ? 2 : 0) + (/enhanced|premium|natural|siri/i.test(x.name) ? 3 : 0) + (x.default ? 1 : 0) - (/eloquence|compact|espeak/i.test(x.name + x.voiceURI) ? 1 : 0);
    this.voice = v.sort((a, b) => score(b) - score(a))[0] || null;
  }
  get speaking() { return !!this.current || this.queue.length > 0 || performance.now() < this.until; }
  /** Unlock audio on iOS: must run inside the first tap. */
  unlock() { if (this.synth) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; this.synth.speak(u); } }
  /** True while the name and warning of a mode are being said: they are heard to the end, unless the user presses something or a danger is near. */
  get labelling() { return (!!this.current && this.isLabel) || this.queue.some((q) => q.label); }
  stop() { this.queue = []; this.current = null; this.isLabel = false; this.until = 0; this.token = (this.token || 0) + 1; this.synth?.cancel(); }
  say(text, { urgent = false, add = false, label = false } = {}) {
    if (!text) return; this.log.push({ t: performance.now(), text }); this.last = add && this.last ? (this.last + ' ' + text).slice(-1200) : text;
    if (urgent) this.stop(); // a near danger: now, and nothing from before it comes back
    else if (!add) { if (this.labelling) this.queue = this.queue.filter((q) => q.label); else this.stop(); }
    for (const p of split(text)) this.queue.push({ text: p, label }); this.onStart(this.last, text); if (!this.current) this.next();
  }
  next() {
    const q = this.queue.shift(); if (!q) { this.current = null; return; } const t = q.text; this.isLabel = q.label; this.onChunk(t);
    if (!this.voice) { // The screen reader speaks instead.
      this.live.textContent = ''; this.current = t; const k = this.token; setTimeout(() => { if (k === this.token) this.live.textContent = t; }, 30);
      setTimeout(() => { if (k === this.token) { this.current = null; this.next(); } }, 500 + t.length * 65); return;
    }
    const u = new SpeechSynthesisUtterance(t), k = this.token; u.voice = this.voice; u.lang = this.voice.lang; u.rate = this.rate; this.current = u;
    const done = () => { clearTimeout(g); if (k === this.token && this.current === u) { this.current = null; this.next(); } };
    const g = setTimeout(done, 4000 + t.length * 160 / this.rate); u.onend = u.onerror = done; this.synth.resume(); this.synth.speak(u);
  }
}
/** Long texts stall some engines, so speak sentence by sentence. */
export function split(t) {
  const r = []; for (let s of t.split(/(?<=[.!?:])\s+|\n+/)) { while (s.length > 170) { let i = s.lastIndexOf(',', 160); if (i < 50) i = s.lastIndexOf(' ', 160); if (i < 50) i = 160; r.push(s.slice(0, i + 1).trim()); s = s.slice(i + 1); } if (s.trim()) r.push(s.trim()); } return r;
}

/** Sound and vibration. Phones without vibration (iPhone) get soft ticks. */
export class Feel {
  constructor() { this.vibration = true; this.level = 0; this.tt = null; }
  audio() { if (!this.ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) this.ac = new A(); } if (this.ac?.state === 'suspended') this.ac.resume(); return this.ac; }
  tone(freq) {
    const a = this.audio(); if (!a) return;
    if (!this.osc) { this.osc = a.createOscillator(); this.gain = a.createGain(); this.gain.gain.value = 0; this.osc.type = 'sine'; this.osc.connect(this.gain).connect(a.destination); this.osc.start(); }
    this.osc.frequency.setTargetAtTime(freq, a.currentTime, 0.06); this.gain.gain.setTargetAtTime(this.duck ? 0.02 : 0.09, a.currentTime, 0.08); clearTimeout(this.tt); this.tt = setTimeout(() => this.quiet(), 900);
  }
  quiet() { if (this.gain) this.gain.gain.setTargetAtTime(0, this.ac.currentTime, 0.08); }
  haptic(level, once) {
    if (once) { this.pulse(level); return; } this.level = level; if (level > 0 && !this.timer) { const step = () => { if (this.level <= 0) { this.timer = null; return; } this.pulse(this.level); this.timer = setTimeout(step, 900 - 760 * this.level); }; step(); }
  }
  pulse(l) {
    if (this.vibration && navigator.vibrate?.(Math.round(18 + 50 * l))) return;
    const a = this.audio(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 300 + 700 * l; g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(0.12, a.currentTime + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.07); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 0.09);
  }
  off() { this.level = 0; this.quiet(); }
}
