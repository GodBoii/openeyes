// Name, amount and expiry date from package text, with an honest certainty.
const EXP = /(best\s*(before|by|if)|use\s*by|sell\s*by|exp(iry|ires|\.|:|\b)|bbe?\b|לשימוש\s*עד|להשתמש\s*(עד|לפני)|עדיף\s*(להשתמש|לצרוך)|תאריך\s*אחרון|לשיווק\s*עד|תוקף|בתוקף|תפוגה|פג\s)/i;
const MFG = /(mfg|mfd|manufactured|produced|prod\.|packed|pkd|ייצור|יוצר|נארז|אריזה\s*:)/i;
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const HMON = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const year = (s) => (s.length === 2 ? 2000 + +s : +s);
const ok = (d, m, y) => m >= 1 && m <= 12 && (d == null || (d >= 1 && d <= new Date(y, m, 0).getDate())) && y >= 2015 && y <= 2045;

export function findDates(text, dayFirst = true) {
  const r = []; let m; const s = text.replace(/[Oo](?=\d)|(?<=\d)[Oo]/g, '0');
  const add = (d, mo, y, i, amb) => { if (ok(d, mo, y)) r.push({ d, m: mo, y, at: i, ambiguous: !!amb }); };
  const used = []; const free = (i, n) => !used.some(([a, b]) => i < b && i + n > a) && used.push([i, i + n]);
  const run = (re, f) => { re.lastIndex = 0; while ((m = re.exec(s))) if (free(m.index, m[0].length)) f(m); };
  run(/(?<!\d)(20\d\d)[.\/-](\d{1,2})[.\/-](\d{1,2})(?!\d)/g, (x) => add(+x[3], +x[2], +x[1], x.index));
  run(/(?<!\d)(\d{1,2})\s?[.\/-]\s?(\d{1,2})\s?[.\/-]\s?(20\d\d|\d\d)(?!\d)/g, (x) => {
    let a = +x[1], b = +x[2]; const amb = a <= 12 && b <= 12 && a !== b;
    if (b > 12 || (amb && !dayFirst)) [a, b] = [b, a];
    add(a, b, year(x[3]), x.index, amb);
  });
  run(/(?<!\d)(\d{1,2})[\s.\/-]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s.,\/-]*(20\d\d|\d\d)(?!\d)/gi, (x) => add(+x[1], MON.indexOf(x[2].toLowerCase()) + 1, year(x[3]), x.index));
  run(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s.,\/-]*(\d{1,2})[\s,.\/-]+(20\d\d|\d\d)(?!\d)/gi, (x) => add(+x[2], MON.indexOf(x[1].toLowerCase()) + 1, year(x[3]), x.index));
  run(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s.,\/-]*(20\d\d)(?!\d)/gi, (x) => add(null, MON.indexOf(x[1].toLowerCase()) + 1, +x[2], x.index));
  run(new RegExp('(?:(\\d{1,2})\\s*ב?)?(' + HMON.join('|') + ')\\s*(20\\d\\d|\\d\\d)(?!\\d)', 'g'), (x) => add(x[1] ? +x[1] : null, HMON.indexOf(x[2]) + 1, year(x[3]), x.index));
  run(/(?<![\d.\/-])(\d{1,2})[.\/-](20\d\d)(?!\d)/g, (x) => add(null, +x[1], +x[2], x.index));
  return r;
}

const UNIT = [['kg', /(\d+(?:[.,]\d+)?)\s*(kg|ק["״'׳]{0,2}ג|קילו(?:גרם)?)(?![\p{L}])/iu], ['ml', /(\d+(?:[.,]\d+)?)\s*(ml|מ["״'׳]{0,2}ל|מיליליטר)(?![\p{L}])/iu], ['g', /(\d+(?:[.,]\d+)?)\s*(g|gr|gram|grams|גרם|גר['׳]?|ג['׳])(?![\p{L}])/iu], ['l', /(\d+(?:[.,]\d+)?)\s*(l|lt|liter|litre|ליטר)(?![\p{L}])/iu], ['oz', /(\d+(?:[.,]\d+)?)\s*(?:fl\.?\s*)?(oz)(?![\p{L}])/iu], ['lb', /(\d+(?:[.,]\d+)?)\s*(lbs?)(?![\p{L}])/iu]];
export function findAmount(text) {
  let nutrition = null;
  for (const line of text.split('\n')) for (const [u, re] of UNIT) {
    const m = re.exec(line); if (!m) continue; const r = { value: m[1].replace(',', '.'), unit: u };
    if (/(per|ב-?|ל-?)\s*100|protein|fat|sugar|carb|sodium|serving|חלבון|שומן|סוכר|פחמימ|נתרן|מנה/i.test(line)) { nutrition = nutrition || null; continue; }
    if (+r.value > 0) return r;
  }
  return nutrition;
}

/** lines: [{text, conf, h}] in reading order */
export function parseProduct(lines, { dayFirst = true, today = new Date() } = {}) {
  const good = lines.filter((l) => l.conf > 0.7), r = {}, dates = [];
  lines.forEach((l, i) => {
    for (const d of findDates(l.text, dayFirst)) {
      const ctx = [lines[i - 1], l, lines[i + 1]].filter(Boolean).map((q) => q.text), own = l.text.slice(0, d.at + 1);
      dates.push({ ...d, conf: l.conf, low: l.low, exp: EXP.test(own) || EXP.test(l.text) || EXP.test(ctx[0]) || (ctx[2] && EXP.test(ctx[2])), mfg: MFG.test(own) && !EXP.test(own) });
    }
  });
  const v = (d) => d.y * 372 + d.m * 31 + (d.d || 31);
  let e = dates.filter((d) => d.exp && !d.mfg).sort((a, b) => v(b) - v(a))[0], key = !!e;
  if (!e) e = dates.filter((d) => !d.mfg).sort((a, b) => v(b) - v(a))[0];
  if (e) {
    const end = new Date(e.y, e.d ? e.m - 1 : e.m, e.d || 0), t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    r.expiry = { d: e.d, m: e.m, y: e.y, days: Math.round((end - t0) / 864e5), sure: key && e.conf > 0.85 && (e.low === undefined || e.low > 0.5) && !e.ambiguous };
  }
  r.amount = findAmount(good.map((l) => l.text).join('\n'));
  const named = good.filter((l) => (l.text.match(/\p{L}/gu) || []).length >= 3 && !EXP.test(l.text) && !findDates(l.text).length && !findAmount(l.text) && !/^[\d\s.,%]+$/.test(l.text) && l.conf > 0.8);
  const H = Math.max(0, ...named.map((l) => l.h || 0));
  const top = named.filter((l) => (l.h || 0) > H * 0.62).slice(0, 3);
  if (top.length) r.name = top.map((l) => l.text).join(' ');
  return r;
}

export function phraseDate(L, e) {
  const month = L.raw('months')[e.m - 1];
  return e.d ? L.t('product.dayMonthYear', { day: e.d, month, year: e.y }) : L.t('product.monthYear', { month, year: e.y });
}
export function phraseExpiry(L, e) {
  const s = [L.t(e.sure ? 'product.expiry' : 'product.expiryUnsure', { date: phraseDate(L, e) })]; if (e.sure && !s[0].endsWith('.')) s[0] += '.';
  if (e.days < 0) s.push(L.t('product.expired')); else if (e.days === 0) s.push(L.t('product.today')); else if (e.days === 1) s.push(L.t('product.tomorrow')); else if (e.days <= 60) s.push(L.t('product.days', { n: e.days }));
  return s.join(' ');
}
export const phraseAmount = (L, a) => L.t('product.weight', { text: +a.value === 1 ? L.raw('product.oneUnit.' + a.unit) : a.value + ' ' + L.raw('product.units.' + a.unit) }) + '.';
