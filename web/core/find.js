// Find mode: voice and vibration that guide the hand to one kind of thing.
import { article } from './scene.js';
import { side, bucket } from './lang.js';

export class Finder {
  constructor(L, target) { this.L = L; this.target = target; this.lastSeen = -1e9; this.lastSay = 0; this.state = 'start'; this.key = ''; this.began = null; this.hits = 0; }
  begin(now) { this.began = this.lastSay = now; return this.L.t('find.start', { thing: this.L.thing(this.target) }); }

  /** @returns {{say?:string, haptic:number, box?:number[]}} haptic 0..1 grows when centred and near */
  update(cands, now, speaking) {
    const L = this.L, thing = L.thing(this.target), a = article(L, thing, this.target), T = thing[0].toUpperCase() + thing.slice(1);
    const c = cands.filter((o) => o.key === this.target).sort((p, q) => (q.conf + q.area * 0.3) - (p.conf + p.area * 0.3))[0];
    if (!c) {
      this.hits = 0;
      if (this.state === 'track' && now - this.lastSeen > 2500) { this.state = 'lost'; this.key = ''; this.lastSay = now; return { say: L.t('find.lost', { thing }), haptic: 0 }; }
      if (this.state !== 'track' && now - this.lastSay > 7000 && !speaking) { this.lastSay = now; return { say: L.t('find.searching', { thing, a }), haptic: 0 }; }
      return { haptic: 0 };
    }
    this.hits++;
    const sure = c.conf >= 0.45, off = Math.abs(c.x - 0.5) * 2, near = c.dist == null ? 0.3 : Math.max(0, Math.min(1, (4 - c.dist) / 3.5));
    const haptic = Math.max(0.05, (1 - off) * (0.35 + 0.65 * near));
    if (!sure && this.hits < 2) return { haptic: 0, box: c.box };
    const isNew = this.state !== 'track'; this.state = 'track'; this.lastSeen = now;
    const s = side(c.x), b = bucket(c.dist), cy = (c.box[1] + c.box[3]) / 2, k = s + b + (cy < 0.2 ? 'u' : cy > 0.85 ? 'd' : '');
    let say;
    if (isNew) {
      say = sure ? L.sentence([L.t('find.found', { thing: T, where: L.where(c.x) }), L.distance(c.dist)]) : L.sentence([L.t('find.maybe', { thing, a, where: L.where(c.x) }), L.distance(c.dist)]);
    } else if (k !== this.key && now - this.lastSay > 1600 && !speaking) {
      const reach = b === 0 || (b === 1 && c.area > 0.3);
      say = reach && s === 'ahead' ? L.t('find.reach', { thing: T })
        : L.sentence([s.toLowerCase().includes('left') ? L.t('find.turnLeft') : s.toLowerCase().includes('right') ? L.t('find.turnRight') : cy < 0.2 ? L.t('find.up') : cy > 0.85 ? L.t('find.down') : L.t('find.straight'), L.distance(c.dist)]);
    }
    if (say) { this.key = k; this.lastSay = now; return { say: say.endsWith('.') ? say : say + '.', haptic, box: c.box }; }
    return { haptic, box: c.box };
  }
}
