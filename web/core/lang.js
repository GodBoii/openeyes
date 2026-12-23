// Phrases. All wording lives in i18n/<lang>.json so that a translator never
// touches code. This file only fills the templates in.

export class Lang {
  constructor(code, strings, fallback) {
    this.code = code; this.s = strings; this.f = fallback || strings;
    this.rtl = strings.dir === 'rtl';
  }
  raw(path) {
    const get = (o) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
    const v = get(this.s);
    return v === undefined ? get(this.f) : v;
  }
  /** t('speech.near', {thing:'door'}) */
  t(path, vars) {
    const v = this.raw(path);
    if (typeof v !== 'string') return path;
    return v.replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? vars[k] : m));
  }
  gender(key) { const x = this.raw('things.' + key); return (x && x.g) || 'm'; }
  number(n, g) {
    const list = this.raw('numbers');
    const words = Array.isArray(list) ? list : list[g || 'm'];
    return words[n] || String(n);
  }
  /** "door", "two doors", "many people" */
  thing(key, n = 1) {
    const x = this.raw('things.' + key);
    if (!x) return key;
    if (n <= 1) return x.one;
    if (n > 10) return this.t('speech.many', { things: x.many });
    return this.t('speech.count', { n: this.number(n, x.g), things: x.many });
  }
  distance(m) {
    const d = this.raw('distance');
    if (m == null || !(m > 0)) return '';
    if (m < 0.6) return d.reach;
    if (m < 5.5) return d.about[Math.max(0, Math.round(m) - 1)];
    return m < 12 ? d.far : d.veryFar;
  }
  where(x) { return this.raw('where.' + side(x)); }
  sentence(parts) {
    const s = parts.filter(Boolean).join(', ');
    return s ? s[0].toUpperCase() + s.slice(1) : '';
  }
}

/** Horizontal position (0..1) to a spoken side. */
export function side(x) {
  return x < 0.22 ? 'left' : x < 0.4 ? 'slightLeft' : x <= 0.6 ? 'ahead' : x <= 0.78 ? 'slightRight' : 'right';
}
/** Round distance to the bucket that is actually spoken, so that jitter is not news. */
export const bucket = (m) => (m == null ? -1 : m < 0.6 ? 0 : m < 5.5 ? Math.round(m) : m < 12 ? 6 : 7);
