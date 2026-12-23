<p align="center">
  <a href="https://office212.github.io/openeyes/"><img src="docs/media/hero.png" alt="OpenEyes. Point the phone, hear the world. Two phones: one says that stairs and a person are ahead, the other tells in Hebrew which banknote it sees." width="100%"></a>
</p>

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

> “Careful, stairs ahead of you, about five meters. Person slightly to your right, about four meters.”

OpenEyes is a voice in your pocket. Point the phone, and it says what is there. It is free, it speaks English and Hebrew, and it works with no internet.

| | |
|---|---|
| **Around me** | People, doors, stairs, furniture, signs and obstacles, with side and distance |
| **Read text** | Letters, menus and signs, in Hebrew and English. Also upside down |
| **Money** | Shekels and dollars, notes and coins |
| **Find** | “Find my keys.” Voice and vibration lead you there |
| **Product** | What it is, how much, and until when it is good |
| **Color** | The color of clothes and things |
| **Light** | A tone that rises with the light |
| **People** | Whether someone is in front of you, and smiling. Never who |

When it is not sure, it says “I think”. When it cannot read something, it says so.

<p align="center">
  <img src="docs/media/welcome.png" width="24%" alt="First screen: two large buttons, English and Hebrew">
  <img src="docs/media/text-he.png" width="24%" alt="Reading a Hebrew letter aloud">
  <img src="docs/media/product-en.png" width="24%" alt="Light theme, reading a food label and its expiry date">
  <img src="docs/media/room-he.png" width="24%" alt="Describing a room in Hebrew">
</p>

## A promise about your pictures

**What the camera sees never leaves your phone.** No account, no cloud, no ads, no statistics.

You do not have to take our word for it. The Android app does not ask for internet permission, so it has no way to send anything. The website keeps working in airplane mode. Both are checked by automatic tests on every change.

There is no face recognition here, and there never will be.

## Get it

**Android** (8 or newer): [download the app](https://github.com/office212/openeyes/releases/latest/download/openeyes.apk), open the file, and allow the installation if Android asks. Everything is inside. Nothing more is downloaded.

**iPhone, computer, anything else:** open [**office212.github.io/openeyes/app**](https://office212.github.io/openeyes/app/). The first visit downloads about SIZE_MB MB, after that it works offline. To keep it on the home screen, choose **Share → Add to Home Screen**.

Then choose a language, allow the camera, and listen. That is all.

> [!IMPORTANT]
> OpenEyes helps you understand what is around you. It does not replace a cane, a guide dog or your own judgment. It can miss things and it can be wrong. [What it cannot do](docs/LIMITS.md).

## Help it see better

You do not need to know programming.

- **It said something wrong?** [Tell us](https://github.com/office212/openeyes/issues/new?template=wrong-description.yml). It takes two minutes.
- **Blind or low vision?** [Test it](https://github.com/office212/openeyes/issues/new?template=offer-to-test.yml). Nothing teaches us more.
- **Speak another language?** [Translate it](CONTRIBUTING.md#add-a-language). All the words are in one file.
- **Write code?** [Start here](CONTRIBUTING.md#for-programmers). There is one brain in [`web/core`](web/core), shared by the website and the native Android app.

<h2 id="עברית" dir="rtl" align="right">עברית</h2>

<div dir="rtl" align="right">

**מכוונים את הטלפון, ושומעים מה יש סביב.**

OpenEyes הוא קול בכיס לאנשים עיוורים ולקויי ראייה. הוא מתאר מה נמצא לפניך ובאיזה מרחק, מקריא מכתבים, תפריטים ושלטים, מזהה שטרות ומטבעות, מוצא מפתחות, אומר מה כתוב על מוצר ועד מתי הוא בתוקף, ומזהה צבעים ואור.

**התמונות לא יוצאות מהטלפון.** אין הרשמה, אין ענן ואין מעקב. אפליקציית האנדרואיד אפילו לא מבקשת הרשאת אינטרנט.

<b><a href="https://office212.github.io/openeyes/app/">לפתוח בדפדפן</a></b> · <b><a href="https://github.com/office212/openeyes/releases/latest/download/openeyes.apk">להוריד לאנדרואיד</a></b>

OpenEyes לא מחליף מקל, כלב נחייה או שיקול דעת. הוא עלול לפספס ולטעות.

נתקלת בטעות? <a href="https://github.com/office212/openeyes/issues/new?template=wrong-description.yml">כדאי לספר לנו</a>, גם בעברית.

</div>

## Thanks

To the people who gave away the models, fonts, icons and photographs that make this possible: [models and libraries](docs/MODELS.md), [photo credits](docs/CREDITS.md). How it is built and tested: [PROGRAM.md](PROGRAM.md).

Free and open source, forever. [MIT](LICENSE).
