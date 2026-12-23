// From raw model outputs to a list of things with side, distance and certainty,
// and from that list to calm sentences.
import { OBJECTS365, ADE, HEIGHTS } from './labels.js';
import { side, bucket } from './lang.js';

export const SURE = 0.5, MAYBE = 0.33;
const FOCAL = 0.75; // focal length / long image side, typical phone main camera

const iou = (a, b) => {
  const x = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), y = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const i = x * y; return i / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - i || 1);
};
const inside = (a, b) => { // share of a that lies in b
  const x = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), y = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  return x * y / ((a[2] - a[0]) * (a[3] - a[1]) || 1);
};
export function nms(list, t = 0.55) {
  list.sort((a, b) => b.conf - a.conf);
  const keep = [];
  for (const o of list) if (!keep.some((k) => k.key === o.key && (iou(k.box, o.box) > t || inside(o.box, k.box) > 0.85))) keep.push(o);
  return keep;
}

/** objects.onnx -> [{key, conf, box:[x0,y0,x1,y1]}] normalised */
export function decodeObjects(out, min = MAYBE) {
  const r = [];
  for (let i = 0; i < out.score.length; i++) {
    const key = OBJECTS365[out.label[i]], conf = out.score[i];
    if (!key || conf < min) continue;
    const cx = out.box[i * 4], cy = out.box[i * 4 + 1], w = out.box[i * 4 + 2], h = out.box[i * 4 + 3];
    r.push({ key, conf, box: [Math.max(0, cx - w / 2), Math.max(0, cy - h / 2), Math.min(1, cx + w / 2), Math.min(1, cy + h / 2)] });
  }
  return nms(r);
}

const DOOR_KEYS = ['door', 'stairs']; // handles were trained too, but are found too rarely to be useful
const DOOR_MIN = [0.22, 0.2], DOOR_SURE = [0.42, 0.3]; // measured on Open Images validation photos
/** Centre-heatmap head in seg.onnx: heat [3,g,g] (already peak-only), ltrb [4,g,g]. */
export function decodeDoors(out, g) {
  const r = [], n = g * g;
  for (let c = 0; c < DOOR_KEYS.length; c++) for (let i = 0; i < n; i++) {
    const conf = out.heat[c * n + i];
    if (conf < DOOR_MIN[c]) continue;
    const x = ((i % g) + 0.5) / g, y = (Math.floor(i / g) + 0.5) / g;
    r.push({ key: DOOR_KEYS[c], conf, sure: conf >= DOOR_SURE[c], box: [Math.max(0, x - out.ltrb[i]), Math.max(0, y - out.ltrb[n + i]), Math.min(1, x + out.ltrb[2 * n + i]), Math.min(1, y + out.ltrb[3 * n + i])] });
  }
  return nms(r, 0.45);
}

/** Connected regions of the segmentation map, for doors, stairs, signs, poles. */
export function segRegions(label, conf, g) {
  const seen = new Uint8Array(g * g), r = [], share = {};
  for (let s = 0; s < g * g; s++) {
    const role = ADE[label[s]];
    if (role) share[role] = (share[role] || 0) + 1 / (g * g);
    if (seen[s] || !role || role === 'floor' || role === 'ground' || role === 'wall') continue;
    const st = [s]; seen[s] = 1; let n = 0, c = 0, x0 = g, x1 = 0, y0 = g, y1 = 0;
    while (st.length) {
      const p = st.pop(), x = p % g, y = (p / g) | 0; n++; c += conf[p];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const q of [x > 0 ? p - 1 : -1, x < g - 1 ? p + 1 : -1, p - g, p + g]) {
        if (q >= 0 && q < g * g && !seen[q] && ADE[label[q]] === role) { seen[q] = 1; st.push(q); }
      }
    }
    if (n >= g * g * 0.006) r.push({ key: role, conf: c / n, area: n / (g * g), box: [x0 / g, y0 / g, (x1 + 1) / g, (y1 + 1) / g] });
  }
  return { regions: r, share };
}

const percentile = (a, p) => (a.length ? a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : null);
export function depthAt(depth, box, p = 0.3) {
  if (!depth) return null;
  const { data, w, h } = depth, v = [];
  const mx = (box[2] - box[0]) * 0.2, my = (box[3] - box[1]) * 0.2;
  const x0 = Math.floor((box[0] + mx) * w), x1 = Math.max(x0 + 1, Math.ceil((box[2] - mx) * w));
  const y0 = Math.floor((box[1] + my) * h), y1 = Math.max(y0 + 1, Math.ceil((box[3] - my) * h));
  for (let y = y0; y < y1 && y < h; y++) for (let x = x0; x < x1 && x < w; x++) v.push(data[y * w + x]);
  return percentile(v, p);
}

/** Distance in metres: apparent size where the real size is known, depth model otherwise. */
export function distanceOf(o, depth, frame) {
  const d = depthAt(depth, o.box), H = HEIGHTS[o.key];
  const cut = o.box[1] < 0.02 || o.box[3] > 0.98;
  if (H && !cut) {
    const px = (o.box[3] - o.box[1]) * frame.h, s = H * (frame.focal || FOCAL * Math.max(frame.w, frame.h)) / px;
    if (d == null) return s;
    const ratio = s / d;
    // A sitting person looks further away than they are: trust depth when far apart.
    return ratio > 0.5 && ratio < 2 ? Math.sqrt(s * d) : (o.key === 'person' ? Math.min(s, d) : s);
  }
  return d;
}

/** Do the stairs lead up or down? Compares their 3D height with the floor in front. */
export function stairsDirection(label, g, depth, box, frame) {
  if (!depth) return null;
  const f = frame.focal || FOCAL * Math.max(frame.w, frame.h), pts = [], st = [];
  for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) {
    const u = (x + 0.5) / g, v = (y + 0.5) / g, role = ADE[label[y * g + x]];
    const isS = u > box[0] && u < box[2] && v > box[1] && v < box[3] && role === 'stairs';
    if (!isS && role !== 'floor' && role !== 'ground') continue;
    const z = depth.data[Math.min(depth.h - 1, (v * depth.h) | 0) * depth.w + Math.min(depth.w - 1, (u * depth.w) | 0)];
    const Y = (v - 0.5) * frame.h / f * z;
    (isS ? st : pts).push([Y, z]);
  }
  if (pts.length < g * g * 0.03 || st.length < 8) return null;
  let n = pts.length, sz = 0, sy = 0, szz = 0, szy = 0;
  for (const [Y, z] of pts) { sz += z; sy += Y; szz += z * z; szy += z * Y; }
  const den = n * szz - sz * sz; if (Math.abs(den) < 1e-6) return null;
  const k = (n * szy - sz * sy) / den, b = (sy - k * sz) / n;
  const dev = percentile(st.map(([Y, z]) => Y - (k * z + b)), 0.5); // + is below the floor plane
  return dev < -0.18 ? 'up' : dev > 0.22 ? 'down' : null;
}

/** Very near surface in the walking corridor, not the floor. */
export function obstacle(depth, label, g) {
  if (!depth) return null;
  const v = [];
  for (let y = 0.25; y < 0.72; y += 0.03) for (let x = 0.33; x < 0.67; x += 0.03) {
    const role = ADE[label[((y * g) | 0) * g + ((x * g) | 0)]];
    if (role === 'floor' || role === 'ground') continue;
    v.push(depth.data[((y * depth.h) | 0) * depth.w + ((x * depth.w) | 0)]);
  }
  return v.length > 60 ? percentile(v, 0.25) : null;
}

const WORN = new Set(['hat', 'glasses', 'shoes', 'watch', 'bag', 'backpack', 'phone']);
const RANK = { stairs: 0, escalator: 0, person: 2, door: 3, car: 1.5, bus: 1.5, truck: 1.5, motorcycle: 1.5, bicycle: 1.8, scooter: 1.8, dog: 2.2, traffic_light: 2.5, pole: 2.6, sign: 3.5, obstacle: 0.5, door_handle: 9 };
const rank = (o) => (RANK[o.key] ?? 5) + (o.dist == null ? 0.6 : Math.min(o.dist, 8) * 0.12) + (o.sure ? 0 : 0.7) - (o.area || 0) * 0.8;

/** Merge every source into one list of facts, most important first. */
export function buildScene({ objects = [], doors = [], seg, depth, frame }) {
  let list = objects.map((o) => ({ ...o, sure: o.conf >= SURE }));
  for (const d of doors) list.push({ ...d });
  const g = seg ? Math.sqrt(seg.label.length) : 0;
  let share = {};
  if (seg) {
    const s = segRegions(seg.label, seg.conf, g); share = s.share;
    for (const r of s.regions) {
      if (r.key === 'window' && r.area < 0.03) continue;
      if (r.key === 'pole' && r.box[3] < 0.55) continue;
      if (r.key === 'sign' && (r.area < 0.012 || r.conf < 0.55)) continue;
      const twin = list.find((o) => o.key === r.key && (iou(o.box, r.box) > 0.2 || inside(r.box, o.box) > 0.5 || inside(o.box, r.box) > 0.6));
      if (twin) { twin.conf = Math.max(twin.conf, r.conf); twin.sure = twin.sure || r.conf > 0.5; continue; }
      const min = r.key === 'door' ? 0.42 : r.key === 'stairs' ? 0.45 : 0.6;
      if (r.conf < min) continue;
      list.push({ ...r, sure: r.conf > 0.7 && r.area > 0.02 });
    }
  }
  // A door "seen" on a car, fridge or cabinet is not a door to walk through.
  list = list.filter((o) => o.key !== 'door' || !list.some((k) => ['car', 'truck', 'bus', 'train', 'fridge', 'cabinet', 'oven', 'microwave'].includes(k.key) && k.conf > 0.4 && inside(o.box, k.box) > 0.7));
  for (const o of list) {
    o.area = (o.box[2] - o.box[0]) * (o.box[3] - o.box[1]);
    o.x = (o.box[0] + o.box[2]) / 2; o.dist = distanceOf(o, depth, frame);
    if (o.key === 'stairs' && seg) o.dir = stairsDirection(seg.label, g, depth, o.box, frame);
  }
  // What people wear or carry belongs to them; it is not a thing in the way.
  // The running figure on an exit sign is not a person.
  const signs = list.filter((o) => o.key === 'sign'); list = list.filter((o) => o.key !== 'person' || !signs.some((s) => inside(o.box, s.box) > 0.8));
  const people = list.filter((o) => o.key === 'person');
  list = list.filter((o) => (o.key !== 'person' || o.area > 0.004) && !(WORN.has(o.key) && people.some((p) => inside(o.box, p.box) > 0.6)));
  const near = seg ? obstacle(depth, seg.label, g) : null;
  if (near != null && near < 0.65 && !list.some((o) => o.sure && o.box[0] < 0.6 && o.box[2] > 0.4 && o.area > 0.12)) {
    list.push({ key: (share.wall || 0) > 0.55 ? 'wall' : 'obstacle', conf: 0.7, sure: true, box: [0.33, 0.25, 0.67, 0.72], x: 0.5, dist: near, area: 0.15 });
  }
  return list.sort((a, b) => rank(a) - rank(b));
}

/** Same thing on the same side becomes one fact: "two chairs on your right". */
export function groupFacts(scene) {
  const m = new Map();
  for (const o of scene) {
    if (o.key === 'door_handle') continue;
    const k = o.key + '|' + side(o.x) + (o.key === 'stairs' ? '' : '|' + (o.sure ? 1 : 0)), e = m.get(k);
    if (e) { e.n++; if (o.dist != null && (e.dist == null || o.dist < e.dist)) e.dist = o.dist; e.conf = Math.max(e.conf, o.conf); e.sure = e.sure || o.sure; e.dir = e.dir || o.dir; } else m.set(k, { ...o, n: 1 });
  }
  let f = [...m.values()];
  // A crowd is one fact, not five.
  const ppl = f.filter((o) => o.key === 'person' && o.sure), total = ppl.reduce((s, o) => s + o.n, 0);
  if (ppl.length > 1 && total > 3) {
    const near = ppl.reduce((a, b) => ((b.dist ?? 99) < (a.dist ?? 99) ? b : a)), x = ppl.reduce((s, o) => s + o.x * o.n, 0) / total;
    f = f.filter((o) => !ppl.includes(o)); f.splice(0, 0, { ...near, n: total, x: Math.abs(x - 0.5) < 0.2 ? 0.5 : x });
  }
  // Drop the hedged copy when the same thing is already certain there.
  return f.filter((a) => a.sure || !f.some((b) => b !== a && b.sure && b.key === a.key && side(b.x) === side(a.x)));
}

export function phraseFact(L, f) {
  const where = L.where(f.x), dist = L.distance(f.dist);
  if (f.key === 'obstacle') return L.sentence([L.t('speech.obstacle')]);
  if (f.key === 'wall') return L.sentence([L.t('speech.wall'), dist]);
  if (f.key === 'stairs') {
    // f.dir (up or down) is worked out but never spoken: it was not evaluated, and "up" for stairs that go down can hurt.
    return L.sentence([L.t(f.sure ? 'speech.stairs' : 'speech.unsureStairs', { where }), dist]);
  }
  const thing = L.thing(f.key, f.n);
  if (f.key === 'sign' && f.text) return L.sentence([L.t('speech.signSays', { where, text: f.text })]);
  if (!f.sure) {
    const a = article(L, thing, f.key);
    return L.sentence([L.t(f.n > 1 || PLURAL.has(f.key) ? 'speech.unsureMany' : 'speech.unsure', { thing, where, a }), dist]);
  }
  return L.sentence([L.t('speech.item', { thing, where }), dist]);
}
const PLURAL = new Set(['glasses', 'scissors', 'shoes', 'stairs']);
export const article = (L, thing, key) => (PLURAL.has(key) || key === 'bread' ? '' : L.t(/^[aeiou]/i.test(thing) ? 'speech.an' : 'speech.a'));
export const factId = (f) => f.key + '|' + side(f.x) + '|' + f.n;
export { bucket, iou };
