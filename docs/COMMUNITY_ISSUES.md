# Issue drafts

Ready to copy into [new issues](https://github.com/office212/openeyes/issues/new/choose). None of them has been opened by this file. The first one is meant to be pinned.

## Which one to start with

| Draft | Good first issue | Needs evaluation care | Needs accessibility care |
|---|---|---|---|
| [1. The first tap is lost](#1-the-first-tap-is-lost-on-a-first-visit) | no | no | **yes** |
| [2. A failed download is silent](#2-a-failed-model-download-is-silent) | yes, with JavaScript | no | **yes**, new spoken words |
| [3. Doubts on a second page](#3-doubts-are-lost-on-a-second-page-of-text) | yes, with JavaScript | no | **yes**, changes speech |
| [4. Exact spoken sentences](#4-check-exact-spoken-sentences) | yes, with JavaScript. The Android half needs Kotlin | **yes** | no |
| [5. Tests before a release](#5-do-not-publish-a-release-whose-tests-did-not-pass) | yes, if you know GitHub Actions | no | no |
| [6. TalkBack cuts the warning](#6-talkback-can-cut-off-the-name-and-warning-of-a-mode) | no | no | **yes**, and a real phone |
| [7. A second banknote](#7-a-second-banknote-is-missed-without-a-word) | no | **yes** | no |
| [8. The beach sign](#8-a-beach-sign-gets-i-may-be-seeing-money) | no | **yes** | no |

**Evaluation care** means: no limit or rule is tuned on pictures that are later used as proof, and confident wrong answers are counted. The rules are in [GATE1.md](GATE1.md#evaluation-gates).

**Accessibility care** means: someone listens. Best is a person who uses a screen reader every day. New sentences are written in Hebrew and English, and the Hebrew is read aloud by someone who speaks it.

Every issue also follows the [checklist](../CONTRIBUTING.md#pull-request-checklist).

---

# Pinned issue

**Title:** Seeking maintainers and contributors · מחפשים מתחזקים ותורמים

**Labels:** `help wanted`

**Text:**

OpenEyes is an experimental aid for blind and low-vision people. Point the phone, and it reads text aloud, names one banknote at a time, and says some of what is around you, in Hebrew and English. Pictures stay on the device. The code is open, under the MIT license.

**The project is looking for people to carry it on.** The original maintainer’s time is limited. Replies and merges may be slow. You are welcome to fork it and go your own way.

**Please read this first**

- **No blind or low-vision person has tested it yet.** It has not been tried on a real phone either, only on emulators and in a browser.
- **It makes mistakes, and it can be wrong without saying so.** Never rely on it near roads or stairs. It does not replace a cane, a guide dog, or orientation and mobility training.
- **The Android file is old.** It is still version 0.9.0 and still gives answers that were removed from the website: totals of banknotes, names of coins, expiry dates, distances in meters, whether stairs go up or down, whether a light is on, and whether someone smiles. Do not rely on them.
- **On a first visit, the website can lose your first tap.** The page loads itself again once. If it goes quiet or shows the start again, press again.

**Who is needed**

- People who are blind or have low vision and want to say what is useful and what is not. Please test at home, sitting or standing still.
- Someone who uses TalkBack or VoiceOver on a real phone.
- Someone who speaks Hebrew as a first language and will listen to every sentence.
- Programmers: JavaScript for the shared core and the website, Kotlin for Android.
- Someone with experience in evaluating models honestly, with pictures that are kept apart from the start.
- Someone who wants to maintain the project over time.

**How to start**

- What is done, what is missing and how publishing works: [docs/HANDOFF.md](https://github.com/office212/openeyes/blob/main/docs/HANDOFF.md)
- How to run and test it, and the rules that do not change: [CONTRIBUTING.md](https://github.com/office212/openeyes/blob/main/CONTRIBUTING.md)
- What it cannot do: [docs/LIMITS.md](https://github.com/office212/openeyes/blob/main/docs/LIMITS.md)
- Want to help or to maintain? Write here what you would like to do. This page is public, so please leave out medical details.

<div dir="rtl">

## בעברית

OpenEyes הוא כלי עזר ניסיוני לאנשים עיוורים ולקויי ראייה. מכוונים את הטלפון, והוא מקריא טקסט, אומר איזה שטר כסף הוא רואה, שטר אחד בכל פעם, ומתאר חלק ממה שנמצא סביב, בעברית ובאנגלית. התמונות נשארות במכשיר. הקוד פתוח, ברישיון MIT.

**הפרויקט מחפש אנשים שימשיכו אותו.** הזמן של מי שהתחיל את הפרויקט מוגבל. תשובות ומיזוגים עלולים להתעכב. אפשר גם לפתוח עותק משלכם (fork) ולהמשיך בדרך שלכם, בלי לבקש רשות.

**חשוב לקרוא קודם**

- **אף אדם עיוור או לקוי ראייה עוד לא בדק אותו.** הוא גם לא נוסה על טלפון אמיתי, רק באמולטורים ובדפדפן.
- **הוא טועה, ולפעמים בלי לומר שהוא לא בטוח.** אסור לסמוך עליו ליד כבישים או מדרגות. הוא לא מחליף מקל נחייה, כלב נחייה או אימון בהתמצאות ובניידות.
- **הקובץ לאנדרואיד ישן.** זו עדיין גרסה 0.9.0, והיא עדיין נותנת תשובות שהוסרו מהאתר: סכום של כמה שטרות, שמות של מטבעות, תאריכי תפוגה, מרחקים במטרים, אם מדרגות עולות או יורדות, אם האור דולק ואם מישהו מחייך. אסור לסמוך עליהן.
- **בביקור הראשון האתר עלול לאבד את הלחיצה הראשונה.** הדף נטען מחדש פעם אחת. אם יש שקט, או שחזרתם למסך הפתיחה, צריך ללחוץ שוב.

**את מי מחפשים**

- אנשים עיוורים ולקויי ראייה שרוצים לומר מה מועיל ומה לא. כדאי לבדוק בבית, בישיבה או בעמידה במקום.
- מי שמשתמשים ב-TalkBack או ב-VoiceOver על טלפון אמיתי.
- מי שעברית היא שפת האם שלהם, ומוכנים להקשיב לכל משפט.
- מתכנתים: JavaScript לליבה המשותפת ולאתר, Kotlin לאנדרואיד.
- מי שיש להם ניסיון בבדיקה הוגנת של מודלים, עם תמונות ששמורות בצד מההתחלה.
- מי שרוצים לתחזק את הפרויקט לאורך זמן.

**איך מתחילים**

- מה כבר נעשה, מה חסר ואיך מפרסמים: [docs/HANDOFF.md](https://github.com/office212/openeyes/blob/main/docs/HANDOFF.md) (באנגלית)
- איך מריצים ובודקים, ואילו כללים לא משתנים: [CONTRIBUTING.md](https://github.com/office212/openeyes/blob/main/CONTRIBUTING.md) (באנגלית)
- מה הוא לא יכול לעשות: [docs/LIMITS.md](https://github.com/office212/openeyes/blob/main/docs/LIMITS.md) (באנגלית)
- רוצים לעזור או לתחזק? אפשר לכתוב כאן, גם בעברית, מה הייתם רוצים לעשות. הדף הזה ציבורי, אז כדאי לא לכתוב בו פרטים רפואיים.

</div>

---

# Starter issues

## 1. The first tap is lost on a first visit

**Labels:** `bug`, `accessibility`, `help wanted`

On a first visit the page loads itself again once, so that the browser can use several processor cores. It does not check whether someone has already pressed something.

- **Demo:** in a fresh browser profile, press a picture as soon as the buttons are there. The page loads again and shows “The answer will appear here, and be spoken.” Nothing says to press again.
- **App:** on a slow connection, choose a language and wait. The page loads again and returns to the choice of language.

Seen in Chromium on commit `b449447`. The reload is in `shell()` in `web/app/client.js`. The test in `tests/web/landing.spec.mjs` waits until the reload is over before it presses, so it cannot notice this.

**Done when**

- [ ] With a fresh profile, the first press in the demo is answered, also when it comes at once
- [ ] With a fresh profile and a slow connection, the app never returns to the choice of language after a tap
- [ ] If something still has to load, that is said aloud, in Hebrew and English
- [ ] Tests press at once, without waiting for the service worker, on a fast and on a slowed connection, and fail on the old code
- [ ] The app still works offline after the first visit, and the speed tests still pass

## 2. A failed model download is silent

**Labels:** `bug`, `accessibility`, `good first issue`

When a model cannot be downloaded, or the download hangs, nobody is told.

- **Demo:** let the server answer 503 for `money.onnx` and press the banknote. It says “Money. Show one note at a time. I can miss another note.” The status stays on “Looking…”, and nothing follows. `web/landing.js` does not listen to the `error` event. After a `loadError`, the promise in `start()` never ends, so another press does not help.
- **App:** errors while looking go only to `console.warn` in `web/app/app.js`.

**Done when**

- [ ] A failed or stalled download is said aloud and shown, with what to do next, in Hebrew and English
- [ ] “Stalled” means that nothing arrived for a while, not that the whole download is slow
- [ ] Pressing again tries again, and works once the connection is back
- [ ] The same message is not repeated over and over
- [ ] Tests cover an error, a stalled download and a recovery, in both languages

## 3. Doubts are lost on a second page of text

**Labels:** `bug`, `accessibility`, `good first issue`

Read text says “I am not sure about this line” for a doubtful line on the first page. When the picture changes to a second page, the whole page is read as one text and the doubts are dropped. With a doubtful line on each page:

| | Now | Wanted |
|---|---|---|
| Page 1 | Dear reader. I am not sure about this line: Pay 450 by Monday. | the same |
| Page 2 | Take two tablets daily. Never exceed 8 tablets. | Take two tablets daily. **I am not sure about this line:** Never exceed 8 tablets. |

In Hebrew the words are “אני לא בטוח בשורה הזאת:”. The code is `text()` in `web/core/engine.js`: as soon as `lastText` is set, `onLine` returns before it looks at `sure`.

**Done when**

- [ ] Every doubtful line is marked on every page, in Hebrew and English
- [ ] The same page, held still, is not read twice
- [ ] A unit test with two pages checks the exact sentences in both languages, and fails on the old code
- [ ] The limit for doubt itself does not change
- [ ] `docs/LIMITS.md` and `docs/GATE1.md` no longer list this gap

## 4. Check exact spoken sentences

**Labels:** `enhancement`, `good first issue`, `help wanted`

The picture tests look for some words (`contains`) and forbid others (`never`). A sentence with an extra banknote, or without its “I think”, can still pass. No claim should be called proven before this exists.

The files are `testdata/expected.json`, `tests/images.mjs`, `tests/web/app.spec.mjs` and `CoreTest.kt`. What is said today is in the table in [MEASUREMENTS.md](https://github.com/office212/openeyes/blob/main/docs/MEASUREMENTS.md).

**Done when**

- [ ] Every picture has the whole expected answer, in Hebrew and English, and the tests compare all of it
- [ ] A wrong value, an extra note, a total, or a missing or added “I think” fails, on the web and on Android
- [ ] The checker has its own tests, with sentences that were changed on purpose
- [ ] **A person has read every expected sentence and compared it with the picture.** Copying today’s output would only freeze today’s mistakes. Known mistakes are marked as known mistakes, for example the repeated words in `letter-he-sideways-dim.jpg`
- [ ] No limit and no spoken sentence was changed to make a test pass

This checks the program on known pictures. It is not a measure of accuracy.

## 5. Do not publish a release whose tests did not pass

**Labels:** `enhancement`, `good first issue`

`.github/workflows/release.yml` publishes from `main` or from a `v*` tag. It does not check whether the tests passed on that commit, and a tag can point to a commit that was never on `main`.

**Done when**

- [ ] Publishing stops with a clear message unless “Web and core” and “Android” both passed on exactly this commit, after a push in this repository
- [ ] A tag publishes only if its commit is on `main`
- [ ] This check comes before the signing secrets are used
- [ ] “Only check the signing secrets” and “Build and sign, do not publish” still work
- [ ] The job gets only the extra read permission that it needs
- [ ] `pages.yml` does not change
- [ ] Tried in a fork, with a throwaway key: tests passed, failed, still running, and missing

Never push a `v*` tag to this repository to try it.

## 6. TalkBack can cut off the name and warning of a mode

**Labels:** `bug`, `accessibility`, `help wanted`

When the phone has no voice for the chosen language and TalkBack is on, the Android app hands its words to TalkBack as announcements (`aloud()` in `Assistant.kt`). The app does not learn when they end. So it cannot keep an answer from cutting off, for example, “Money. Show one note at a time. I can miss another note.” Whether a near danger interrupts there is not known either.

This was found by reading the code. **Nobody has heard it on a phone.** The first step is to try it.

**Done when**

- [ ] Someone describes what really happens, with the phone, the Android version, the TalkBack version and the language
- [ ] The name and warning of a mode are heard whole, once, in Hebrew and English
- [ ] An ordinary answer waits for them, and a near danger does not
- [ ] The user can still move on by pressing something
- [ ] A test covers what can be tested without a phone, and a person confirms the rest on a real one

## 7. A second banknote is missed without a word

**Labels:** `help wanted`

If the detector does not see the second note at all, the app names the first one and says nothing about the other. In 36 altered pictures with two notes, 17 went this way. All of them were made from one photo, they are not in the repository, and the number is not a real-world rate.

The app says “I can miss another note” when the mode opens. That warning stays, whatever is improved.

**Done when**

- [ ] The gate **False single** in [GATE1.md](https://github.com/office212/openeyes/blob/main/docs/GATE1.md#evaluation-gates) passes: 0 in at least 300 held-out scenes with two or more notes, at least 100 of them with overlapping notes
- [ ] The wording, limits and rules were frozen before the held-out pictures were collected, and that commit is written down
- [ ] The report shows how much of the second note was visible, and how often a single note is no longer named
- [ ] Shekels and dollars are reported apart, and so are real and made pictures
- [ ] Totals stay off

**Smaller first steps:** collect real photos of two notes under a free license, or write the script that measures this. Check the rules for publishing pictures of banknotes in your country, and do not add flat, high-resolution scans.

## 8. A beach sign gets “I may be seeing money”

**Labels:** `bug`, `help wanted`

For `testdata/images/sign-beach.jpg`, money mode says “I may be seeing money, but I can't tell how much. Show one note flat and closer, or turn it over.” There is no money in the picture. It was 1 of 19 pictures without shekels or dollars. The numbers behind it are in [GATE1.md](https://github.com/office212/openeyes/blob/main/docs/GATE1.md#the-beach-sign).

To hear it: `TICKS=10 node tests/try.mjs money testdata/images/sign-beach.jpg`

**Done when**

- [ ] The gate **No money in view** in GATE1.md passes, on at least 300 held-out photos: none named without “I think”, and false money guidance in at most 5 %, with the upper 95 % limit at most 8 %
- [ ] **No limit is adjusted to this one picture.** It is known, so it proves nothing
- [ ] Real notes are not missed more often. The report shows both numbers
- [ ] The picture stays in the tests with what it should say: “I don't see money.”
