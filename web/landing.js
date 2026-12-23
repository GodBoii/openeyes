import { Eyes, shell } from './app/client.js';
import { Speaker } from './app/speech.js';
const en = {
  other: ['עברית', 'he'], can: [['eye', 'People, doors, stairs and things', '“Door on your right, about two meters.”'], ['text', 'Signs, letters and menus', '“Your appointment is on Tuesday at 10:30.”'], ['money', 'Banknotes and coins', '“50 shekel note.”'], ['find', 'Finding something', '“Cup found, slightly to your left. Turn left.”'], ['product', 'Groceries and dates', '“Amount: one liter. I think it expires March 14, 2027.”'], ['color', 'Clothes and colors', '“Mostly navy blue, with white.”'], ['light', 'Is the light on?', '“Dark. The light is probably off.”'], ['face', 'Someone is there, never who', '“One person in front of you, smiling.”']],
  andL: ['Download the file on your phone and open it.', 'If Android asks, allow installing from your browser.', 'Choose a language, allow the camera, and listen.'], iosL: ['Open the page and choose a language.', 'Allow the camera and listen. The first visit downloads about 90 MB, after that it works offline.', 'To keep it: Share, then “Add to Home Screen”.'],
  picks: { room: 'A room', sign: 'A street sign', letter: 'A letter', label: 'A package', money: 'A banknote' }, loading: 'Getting the models ready: {p} percent. This happens once.', looking: 'Looking…', done: 'Computed in this browser. The picture was not sent anywhere.', failed: 'This browser could not load the models. Please try the app page.', title: document.title,
};
const he = {
  other: ['English', 'en'], skip: 'דילוג לתוכן', h1: 'מכוונים את הטלפון. שומעים מה יש שם.', lead: 'OpenEyes מתאר בקול את העולם לאנשים עיוורים ולקויי ראייה: אנשים, דלתות, מדרגות, שלטים, מכתבים וכסף. הכול קורה בטלפון עצמו, בעברית ובאנגלית, וחינם לתמיד.', open: 'פתיחה בדפדפן', apk: 'הורדה לאנדרואיד', roomAlt: 'חדר עם דלת משמאל, פתח מימין וכיסא אדום.', bubble: 'כיסא מעט ימינה, במרחק כארבעה מטרים.',
  demoH: 'לנסות כאן, עכשיו', demoP: 'בוחרים תמונה. אותם מודלים שפועלים באפליקציה יסתכלו עליה בדפדפן הזה ויגידו מה הם רואים.', heard0: 'התשובה תופיע כאן ותושמע בקול.', live: 'להשתמש במצלמה שלך', canH: 'מה שומעים',
  privH: 'התמונות שלך לא יוצאות מהטלפון.', privP: 'אין חשבון, אין ענן ואין מעקב. אפליקציית האנדרואיד אפילו לא מבקשת הרשאת אינטרנט, ולכן לא הייתה יכולה לשלוח תמונה גם לו רצתה. גרסת הדפדפן עובדת בלי אינטרנט אחרי הביקור הראשון.', safeH: 'מה הוא לא יכול', safeP: 'OpenEyes עוזר להתמצא, והוא טועה לפעמים. הוא לא מחליף מקל נחייה, כלב נחייה או זהירות ליד כבישים. כשהוא לא בטוח, הוא אומר ״נראה לי״.',
  getH: 'איך מתחילים', andH: 'אנדרואיד', iosH: 'אייפון, מחשב וכל מכשיר אחר', joinH: 'נבנה על ידי מי שבא לעזור', joinP: 'OpenEyes הוא פרויקט קהילתי ברישיון MIT. אפשר לעזור גם בלי לכתוב קוד.', j1: 'לדווח על תיאור שגוי', j2: 'להוסיף שפה', j3: 'לנסות עם חבר עיוור או לקוי ראייה', j4: 'לראות את קוד המקור', foot: 'חינם וקוד פתוח, לתמיד.', credits: 'קרדיטים לתמונות ולמודלים',
  can: [['eye', 'אנשים, דלתות, מדרגות וחפצים', '״דלת מימינך, במרחק כשני מטרים.״'], ['text', 'שלטים, מכתבים ותפריטים', '״הפגישה נקבעה ליום שלישי בשעה 10:30.״'], ['money', 'שטרות ומטבעות', '״שטר של 50 שקל.״'], ['find', 'למצוא משהו', '״מצאתי כוס, מעט שמאלה. לפנות שמאלה.״'], ['product', 'מצרכים ותאריכים', '״כמות: ליטר אחד. נראה לי שהתוקף עד 14 במרץ 2027.״'], ['color', 'בגדים וצבעים', '״בעיקר כחול כהה, עם לבן.״'], ['light', 'האור דולק?', '״חשוך. כנראה שהאור כבוי.״'], ['face', 'יש כאן מישהו, אף פעם לא מי', '״אדם אחד לפניך, עם חיוך.״']],
  andL: ['מורידים את הקובץ בטלפון ופותחים אותו.', 'אם אנדרואיד שואל, מאשרים התקנה מהדפדפן.', 'בוחרים שפה, מאשרים מצלמה ומקשיבים.'], iosL: ['פותחים את הדף ובוחרים שפה.', 'מאשרים מצלמה ומקשיבים. בביקור הראשון יורדים כ-90 מגה, ואחר כך הכול עובד בלי אינטרנט.', 'כדי לשמור: שיתוף, ואז ״הוספה למסך הבית״.'],
  picks: { room: 'חדר', sign: 'שלט רחוב', letter: 'מכתב', label: 'אריזה', money: 'שטר כסף' }, loading: 'מכין את המודלים: {p} אחוז. זה קורה פעם אחת.', looking: 'מסתכל…', done: 'חושב בדפדפן הזה. התמונה לא נשלחה לשום מקום.', failed: 'הדפדפן הזה לא הצליח לטעון את המודלים. אפשר לנסות את עמוד האפליקציה.', title: 'OpenEyes: מכוונים את הטלפון, שומעים מה יש שם',
};
const $ = (id) => document.getElementById(id), root = new URL('./', location.href);
document.querySelectorAll('[data-l]').forEach((e) => { en[e.dataset.l] ??= e.textContent; }); document.querySelectorAll('[data-la]').forEach((e) => { en[e.dataset.la] ??= e.alt; });
let D = en, code = 'en', eyes, up, strings = {}, pick = null, speaker; const files = () => ({ room: 'room.jpg', sign: 'sign.jpg', letter: code === 'he' ? 'letter-he.jpg' : 'letter-en.jpg', label: code === 'he' ? 'label-he.jpg' : 'label-en.jpg', money: code === 'he' ? 'money-he.jpg' : 'money-en.jpg' }), modes = { room: 'scene', sign: 'text', letter: 'text', label: 'product', money: 'money' };
function set(c) {
  code = c; D = c === 'he' ? he : en; document.documentElement.lang = c; document.documentElement.dir = c === 'he' ? 'rtl' : 'ltr'; document.title = D.title;
  document.querySelectorAll('[data-l]').forEach((e) => { e.textContent = D[e.dataset.l] ?? en[e.dataset.l]; }); document.querySelectorAll('[data-la]').forEach((e) => { e.alt = D[e.dataset.la] ?? en[e.dataset.la]; });
  document.querySelectorAll('[data-ll]').forEach((e) => { e.innerHTML = D[e.dataset.ll].map((x) => `<li>${x}</li>`).join(''); });
  $('can').innerHTML = D.can.map(([i, t, q]) => `<div><svg class="icon" aria-hidden="true"><use href="assets/icons.svg#${i}"/></svg><dt>${t}</dt><dd>${q}</dd></div>`).join('');
  $('picks').innerHTML = Object.entries(files()).map(([k, f]) => `<button data-pick="${k}" aria-pressed="false"><img src="assets/demo/${f}" alt="" loading="lazy"><span>${D.picks[k]}</span></button>`).join('');
  $('lang').lang = D.other[1]; $('lang').querySelector('span').textContent = D.other[0]; $('heard').textContent = D.heard0; $('status').textContent = ''; speaker?.stop(); eyes?.post({ type: 'pause' }); try { localStorage.setItem('oe-lang', c); } catch { /* */ }
}
const want = new URLSearchParams(location.search).get('lang') || (() => { try { return localStorage.getItem('oe-lang'); } catch { return null; } })() || (/^(he|iw)/i.test(navigator.language) ? 'he' : 'en');
set(want === 'he' ? 'he' : 'en');
$('lang').onclick = () => set(D.other[1]);
async function start() {
  if (up) return up; const live = document.createElement('div'); // text is already in a live region; no second one needed
  speaker = new Speaker({ live, onStart: (all) => { $('heard').textContent = all; $('status').textContent = D.done; } });
  eyes = new Eyes({ preload: ['objects', 'seg'], then: ['depth', 'text_det', 'text_rec', 'money'] }); eyes.max = 1280; eyes.speaking = () => speaker.speaking;
  eyes.on('progress', ({ p }) => { if (pick) $('status').textContent = p < 100 ? D.loading.replace('{p}', p) : D.looking; }).on('event', (e) => { if (e.kind === 'say' && pick) speaker.say(e.text, e); }).on('loadError', () => { $('status').textContent = D.failed; });
  return (up = new Promise((r) => eyes.on('ready', r)));
}
$('picks').onclick = async (e) => {
  const b = e.target.closest('[data-pick]'); if (!b) return; const k = b.dataset.pick; pick = k; const c = code;
  document.querySelectorAll('[data-pick]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('status').textContent = D.looking; $('heard').textContent = '';
  const u = start(); speaker.unlock(); speaker.stop(); const im = $('shot'); im.src = 'assets/demo/' + files()[k]; im.alt = D.picks[k]; await im.decode().catch(() => {}); eyes.source = im;
  for (const x of ['en', c]) strings[x] ||= await (await fetch(new URL(`core/i18n/${x}.json`, root))).json();
  await u; if (pick !== k || code !== c) return; speaker.setLang(strings[c].speech_tag); eyes.post({ type: 'start', lang: c, strings: strings[c], fallback: strings.en, mode: modes[k] });
  clearTimeout(start.t); start.t = setTimeout(() => eyes.post({ type: 'pause' }), 25000); // rest after answering
};
shell(root);
