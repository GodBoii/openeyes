// Decides what deserves to be said now. The rule of thumb is a calm companion:
// speak when something is new, nearer or dangerous, otherwise stay quiet.
import { phraseFact, bucket, iou } from './scene.js';
import { side } from './lang.js';

const DANGER = new Set(['stairs', 'escalator', 'obstacle', 'car', 'bus', 'truck', 'motorcycle', 'bicycle', 'scooter']);

export class Narrator {
  constructor(L) { this.L = L; this.reset(); }
  reset() { this.said = new Map(); this.prev = []; this.lastAny = -1e9; this.lastSentence = ''; this.first = true; this.quietSince = 0; }

  /** Uncertain things must be seen in two consecutive looks before they are spoken. */
  steady(facts) {
    const ok = facts.filter((f) => f.sure || this.prev.some((p) => p.key === f.key && (iou(p.box, f.box) > 0.15 || side(p.x) === side(f.x))));
    this.prev = facts; return ok;
  }

  /** Things in the same place share one sentence: "Cup, plate ahead of you, very close." */
  tell(facts) {
    const out = [], simple = (f) => f.sure && !DANGER.has(f.key) && f.key !== 'wall' && !f.text;
    for (const f of facts) {
      const mate = simple(f) && out.find((g) => simple(g[0]) && side(g[0].x) === side(f.x) && bucket(g[0].dist) === bucket(f.dist));
      if (mate) mate.push(f); else out.push([f]);
    }
    const L = this.L; return out.map((g) => (g.length === 1 ? phraseFact(L, g[0]) : L.sentence([L.t('speech.item', { thing: g.map((f) => L.thing(f.key, f.n)).join(', '), where: L.where(g[0].x) }), L.distance(g[0].dist)]))).join('. ') + '.';
  }

  /** @returns {{text:string, urgent:boolean}|null} urgent: a near danger is said, and said first */
  next(facts, now, { speaking = false, force = false } = {}) {
    const pool = this.first || force ? facts : this.steady(facts);
    if (this.first) this.prev = facts;
    // Guesses are worth hearing for doors, stairs and people, or when nothing is certain.
    const certain = pool.filter((f) => f.sure).length;
    let guesses = 0; const worth = pool.filter((f) => f.sure || ['door', 'stairs', 'person'].includes(f.key) || (certain < 2 && guesses++ < 2));
    const news = [];
    for (const f of worth) {
      const k = f.key, s = side(f.x), b = bucket(f.dist), old = this.said.get(k);
      const danger = DANGER.has(k) && f.sure && f.dist != null && f.dist < 2.5;
      let is = force || !old || now - old.seen > 9000;
      if (!is) {
        const e = old.places.get(s), quiet = now - old.at;
        if (!e) is = quiet > (danger ? 2500 : 5000) && !(adjacent(s, old.lastSide) && quiet < 8000);
        else if (b >= 0 && e.b >= 0 && b < e.b) is = quiet > (danger ? 2000 : 4000);
        else if (f.n > old.n && quiet > 6000) is = true;
      }
      if (old) old.seen = now;
      if (is) news.push({ f, danger });
    }
    const urgent = news.some((n) => n.danger);
    if (speaking && !urgent && !force) return null;
    if (!news.length) return null;
    if (urgent) news.sort((a, b) => b.danger - a.danger); // it interrupts what is being said, so it must not come third in the sentence
    const max = this.first || force ? 4 : 2, pick = (urgent && !force && !this.first ? news.filter((n) => n.danger) : news).slice(0, max);
    const text = this.tell(pick.map((n) => n.f));
    if (!force && text === this.lastSentence && now - this.lastAny < 15000) return null;
    for (const { f } of pick) {
      const s = side(f.x), old = this.said.get(f.key) || { places: new Map() };
      old.places.set(s, { b: bucket(f.dist) }); old.at = now; old.seen = now; old.n = f.n; old.lastSide = s; this.said.set(f.key, old);
    }
    this.first = false; this.lastAny = now; this.lastSentence = text;
    return { text, urgent };
  }
}
const ORDER = ['left', 'slightLeft', 'ahead', 'slightRight', 'right'];
const adjacent = (a, b) => Math.abs(ORDER.indexOf(a) - ORDER.indexOf(b)) <= 1;
