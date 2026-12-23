<p align="center">
  <a href="https://office212.github.io/openeyes/"><img src="docs/media/hero.png" alt="OpenEyes. Point the phone, hear the world. Two phones: one names a 20 dollar bill, the other reads a Hebrew letter aloud." width="100%"></a>
</p>

## Project status

- **Looking for maintainers and contributors.** The original maintainer’s time is limited, so replies and merges may be slow. Forks are welcome. Start with the [handoff notes](docs/HANDOFF.md).
- **Experimental.** No blind or low-vision person has tested it yet. Never rely on it near roads or stairs.
- **The website is newer than the Android file.** The Android file is still 0.9.0 and still gives answers that were removed from the website: totals of banknotes, names of coins, expiry dates, distances in meters, whether stairs go up or down, whether a light is on, and whether someone smiles. Do not rely on them. See the [release warning](https://github.com/office212/openeyes/releases/tag/v0.9.0) and [what it cannot do](docs/LIMITS.md).

<p align="center">
  <a href="https://office212.github.io/openeyes/app/"><b>Open it in the browser</b></a> &nbsp;·&nbsp;
  <a href="https://github.com/office212/openeyes/releases/latest/download/openeyes.apk"><b>Download for Android</b></a> &nbsp;·&nbsp;
  <a href="https://office212.github.io/openeyes/"><b>Website</b></a> &nbsp;·&nbsp;
  <a href="#עברית"><b>עברית</b></a>
</p>

<p align="center">
  <a href="https://github.com/office212/openeyes/actions/workflows/web.yml"><img src="https://github.com/office212/openeyes/actions/workflows/web.yml/badge.svg?branch=main" alt="Web tests"></a>
  <a href="https://github.com/office212/openeyes/actions/workflows/android.yml"><img src="https://github.com/office212/openeyes/actions/workflows/android.yml/badge.svg?branch=main" alt="Android tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-FFC24B" alt="MIT license"></a>
</p>

## What it tells you

> “The appointment is on Tuesday at 10:30.”

OpenEyes is an experimental aid for blind and low-vision people. Point the phone, and it reads text aloud, names one banknote at a time, and says some of what is around you. It is free, it speaks English and Hebrew, and it works with no internet.

> [!WARNING]
> **OpenEyes makes mistakes. It does not replace a cane, a guide dog, or orientation and mobility training.** Never rely on it near roads or stairs. Nobody who is blind has tested it yet. [What it cannot do](docs/LIMITS.md).

| | |
|---|---|
| **Read text** | Letters, menus and signs, in Hebrew and English. Also upside down. It can misread numbers and names |
| **Money** | One shekel or dollar banknote at a time. It can miss another note. No totals, no coins, no check for fake notes |
| **Around me** (experimental) | People, doors, stairs, furniture and signs, with the side they are on and a rough “close” or “far” |
| **Find** (experimental) | “Find a cup.” Voice and vibration point you to it |
| **Product** (experimental) | What it looks like and how much. It does not check expiry dates |
| **Color** (experimental) | The color of clothes and things |
| **Light** (experimental) | A tone that rises with the light |
| **People** (experimental) | Looks for faces only. Never says who |

When it is not sure, it tries to say “I think”. It can also be wrong without knowing it.

<p align="center">
  <img src="docs/media/money-en.png" width="24%" alt="Naming a 20 dollar bill held in a hand">
  <img src="docs/media/text-he.png" width="24%" alt="Reading a Hebrew letter aloud">
  <img src="docs/media/product-en.png" width="24%" alt="Light theme, reading the name and amount on a food label">
  <img src="docs/media/room-he.png" width="24%" alt="Describing a room in Hebrew">
</p>

## A promise about your pictures

**What the camera sees never leaves your phone.** No account, no cloud, no ads, no statistics.

You do not have to take our word for it. The Android app does not ask for internet permission, so it has no way to send a picture. The website keeps working in airplane mode. Both are checked by automatic tests on every change.

One exception is about words, not pictures: on Android the phone’s own voice speaks them. If that voice works online, the words may reach its maker. The website uses only voices installed on the device.

There is no face recognition here, and there never will be.

## Get it

**Android** (8 or newer): [download the app](https://github.com/office212/openeyes/releases/latest/download/openeyes.apk), open the file, and allow the installation if Android asks. Everything is inside. Nothing more is downloaded.

> [!CAUTION]
> The Android file is still version 0.9.0, made before the changes described on this page. It still gives the answers listed under [Project status](#project-status), such as totals of banknotes, expiry dates and distances in meters. They can be wrong without a warning. Do not rely on them.

**iPhone, computer, anything else:** open [**office212.github.io/openeyes/app**](https://office212.github.io/openeyes/app/). The first visit downloads about 90 MB, after that it works offline. To keep it on the home screen, choose **Share → Add to Home Screen**.

Then choose a language, allow the camera, and listen. That is all.

## Help it see better

You do not need to know programming.

- **It said something wrong?** [Tell us](https://github.com/office212/openeyes/issues/new?template=wrong-description.yml). It takes two minutes.
- **Blind or low vision?** [Test it](https://github.com/office212/openeyes/issues/new?template=offer-to-test.yml). Nothing teaches us more.
- **Speak another language?** [Translate it](CONTRIBUTING.md#add-a-language). All the words are in one file.
- **Write code?** [Start here](CONTRIBUTING.md#for-programmers). There is one brain in [`web/core`](web/core), shared by the website and the native Android app. What is missing most is in the [handoff notes](docs/HANDOFF.md#known-gaps-most-important-first).

<h2 id="עברית" dir="rtl" align="right">עברית</h2>

<div dir="rtl" align="right">

**מצב הפרויקט**

- **מחפשים מתחזקים ותורמים.** הזמן של מי שהתחיל את הפרויקט מוגבל, ולכן תשובות ומיזוגים עלולים להתעכב. אפשר לפתוח עותק משלכם (fork) ולהמשיך ממנו. כדאי להתחיל מ<a href="docs/HANDOFF.md">מסמך ההעברה</a> (באנגלית).
- **ניסיוני.** אף אדם עיוור או לקוי ראייה עוד לא בדק אותו. אסור לסמוך עליו ליד כבישים או מדרגות.
- **האתר חדש יותר מהקובץ לאנדרואיד.** הקובץ הוא עדיין גרסה 0.9.0, והוא עדיין נותן תשובות שהוסרו מהאתר: סכום של כמה שטרות, שמות של מטבעות, תאריכי תפוגה, מרחקים במטרים, אם מדרגות עולות או יורדות, אם האור דולק ואם מישהו מחייך. אסור לסמוך עליהן. הפירוט נמצא ב<a href="https://github.com/office212/openeyes/releases/tag/v0.9.0">אזהרה בדף הגרסה</a> וב<a href="docs/LIMITS.md">רשימת המגבלות</a> (באנגלית).

**מכוונים את הטלפון, ושומעים מה יש סביב.**

**OpenEyes טועה לפעמים. הוא לא מחליף מקל נחייה, כלב נחייה או אימון בהתמצאות ובניידות.** אסור לסמוך עליו ליד כבישים או מדרגות. אף אדם עיוור עוד לא בדק אותו.

OpenEyes הוא כלי עזר ניסיוני לאנשים עיוורים ולקויי ראייה. הוא מקריא מכתבים, תפריטים ושלטים, ומזהה שטר כסף אחד בכל פעם, בלי סכומים ובלי מטבעות. באופן ניסיוני הוא גם מתאר מה נמצא סביב, עוזר לחפש חפצים, מקריא שם וכמות של מוצר (לא תאריך תפוגה), אומר צבע ואור, ומזהה פנים בלבד, בלי לומר של מי.

**התמונות לא יוצאות מהטלפון.** אין הרשמה, אין ענן ואין מעקב. אפליקציית האנדרואיד אפילו לא מבקשת הרשאת אינטרנט. יוצא דופן אחד נוגע למילים ולא לתמונות: באנדרואיד הקול של הטלפון אומר אותן, ואם הקול הזה עובד דרך האינטרנט, המילים עלולות להגיע ליצרן שלו.

<b><a href="https://office212.github.io/openeyes/app/">לפתוח בדפדפן</a></b> · <b><a href="https://github.com/office212/openeyes/releases/latest/download/openeyes.apk">להוריד לאנדרואיד</a></b>

הקובץ לאנדרואיד הוא עדיין גרסה 0.9.0, שנבנתה לפני השינויים שמתוארים כאן. היא עדיין נותנת את התשובות שרשומות למעלה תחת “מצב הפרויקט”, למשל סכום של כמה שטרות, תאריכי תפוגה ומרחק במטרים. הן עלולות להיות שגויות בלי שום אזהרה. אסור לסמוך עליהן.

נתקלת בטעות? <a href="https://github.com/office212/openeyes/issues/new?template=wrong-description.yml">כדאי לספר לנו</a>, גם בעברית.

</div>

## Thanks

To the people who gave away the models, fonts, icons and photographs that make this possible: [models and libraries](docs/MODELS.md), [photo credits](docs/CREDITS.md). How it is built and tested: [PROGRAM.md](PROGRAM.md).

Free and open source. [MIT](LICENSE).
