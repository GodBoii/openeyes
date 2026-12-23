# Measurements

Numbers from GitHub’s public test machines, on version 0.9.0, except where a section says otherwise. Every run repeats them and prints fresh ones in its summary: [web](https://github.com/office212/openeyes/actions/workflows/web.yml), [Android](https://github.com/office212/openeyes/actions/workflows/android.yml).

**No real phone has been measured yet.** An emulator and a test server are not a phone. The first phone test will add its own table here.

## Speed

| | Goal | Android, mid-range profile (2 cores, 3 GB) | Android, standard profile (4 cores) | Web, Chromium |
|---|---|---|---|---|
| First description after opening, app already installed | under 3 s | 1.9 s | 1.7 s | 1.0 s |
| First description after choosing a language, very first visit | under 3 s | | 0.7 to 0.8 s | 1.3 s |
| One look around while walking, typical / slow | under 2 s | 0.8 / 0.8 s | 0.4 / 0.4 s | about 1 s |
| Reading starts, page held still | under 2 s | | | Hebrew 0.6 to 0.8 s, English 0.9 to 1.1 s |

- These use fixed pictures in place of the camera, so that every run is the same. With the emulator’s simulated camera the first words come after about 8 seconds, most of it the simulated camera itself starting.
- The first web visit was measured against a server on the same machine. On a real connection the download of about 90 MB comes on top, once.
- GitHub gives out faster and slower machines. On a slow one, the web times were up to twice as long.
- These times are from before each mode said its name and warning first. The first answer now waits until that is said.
- When nothing moves, the models rest and OpenEyes is quiet.

## Battery

| Android, one hour | Goal | Mid-range profile | Standard profile |
|---|---|---|---|
| Phone held still | at most 25 % | about 8 % | about 8 % |
| Walking, everything changes all the time | at most 25 % | about 14 % | about 16 % |

**This is an estimate, not a measurement.** An emulator has no battery. We measure processor time and assume 1.3 W for screen and camera, 0.75 W for each busy core, a phone core half as fast as the test machine, and a 5000 mAh battery.

## Privacy

- The built Android packages are opened and checked: no internet permission. The build fails if one appears.
- The Android walk-through runs in airplane mode.
- The browser tests fail if the page contacts any other address. A separate test switches the network off, reloads, and reads a letter.
- **Words are different from pictures.** On Android the phone’s own voice speaks them. If that voice works online, the words may reach its maker. No test covers this yet.

## Accessibility

- Every web screen, in both languages, light, dark and large text, passes the axe checks for WCAG 2.2 AA.
- Buttons are at least 48 pixels high. The app can be used with a keyboard alone.
- On Android, every control on every screen has a name, a role and a large touch area. Tests check it.
- Automatic checks find mistakes, they do not prove that something is pleasant to use. That needs people.

## Doors

A door that is really there must not be missed quietly, and a wall must not be called a door. On 734 photos from the Open Images validation set, labeled by people, our door detector alone finds 58 % of the labeled doors (99 of 172), and 48 % of what it calls a door is labeled as one. Among the doors it is sure of, 78 % are. The labels may miss some real doors. That is why most doors come with “I think”. For stairs the general scene model does most of the work.

## Money

**There is no accuracy number for money that we stand behind yet.** An earlier version of this page had a column that said the app was always right when it did not say “I think”. That was wrong and is withdrawn:

- In made-up scenes with shekel notes, 4 of 142 answers given without “I think” were wrong. The column left this out.
- The limits that decide when to say “I think” were chosen on half of the same pictures, and pictures of the same scenes are in both halves. So those numbers are not independent evidence.
- “132 real photos” were 132 banknotes, in fewer photos, from few rooms. For shekels there is one real photo.

What the recognizer did in one look, before any of the rules of the app: [tools/money/REPORT.md](../tools/money/REPORT.md).

The app has stricter rules since then: one note alone in the picture, three looks that agree, no coins and no totals. We tried these rules on altered copies of the four notes in that one real photo. **The copies are not independent of each other, so this is a check of the program and not a measure of accuracy.**

| Altered copies | Number | Result |
|---|---|---|
| One shekel note, turned, cut, folded, blurred, dark, with glare or small | 336 | 141 named, 43 named with “I think”, 152 not named, none named wrong |
| Two notes, the second one more and more blurred | 36 | **17 named one note and did not notice the other**, 19 asked for one note at a time |
| Three notes, the third one more and more blurred | 32 | 32 asked for one note at a time |

The second row is the most important one. A note that the camera misses is missed without a word.

We also showed 19 test pictures without shekels or dollars. None was named as money. One, a beach sign, got “I may be seeing money”, which is wrong guidance and is counted as such from now on.

## What it says

Each picture must produce the same words on the web and on Android. This table shows the current code, not the Android file 0.9.0. The name and warning that every mode says first are left out here. The words are what the app says, not proof that they are right.

| Picture | Mode | Language | Spoken |
|---|---|---|---|
| room.jpg | scene | en | Door, cabinet on your left, some distance away. Door on your right, some distance away. Chair slightly to your right, some distance away. Box slightly to your left, some distance away. Lamp on your right, some distance away. Trash can slightly to your left, some distance away. |
| room.jpg | scene | he | דלת, ארון משמאלך, במרחק מה. דלת מימינך, במרחק מה. כיסא מעט ימינה, במרחק מה. קופסה מעט שמאלה, במרחק מה. מנורה מימינך, במרחק מה. פח אשפה מעט שמאלה, במרחק מה. |
| room.jpg | find chair | en | Looking for chair. Move the phone slowly from side to side. Chair found, slightly to your right, some distance away. |
| room.jpg | find chair | he | מחפש כיסא. להזיז את הטלפון לאט מצד לצד. מצאתי כיסא, מעט ימינה, במרחק מה. |
| person-on-steps.jpg | scene | en | Careful, stairs ahead of you, some distance away. Person ahead of you, some distance away. I think there is a door ahead of you, some distance away. |
| person-on-steps.jpg | scene | he | זהירות, מדרגות לפניך, במרחק מה. אדם לפניך, במרחק מה. נראה לי שיש דלת לפניך, במרחק מה. |
| person-on-steps.jpg | face | en | One person in front of you. |
| person-on-steps.jpg | face | he | אדם אחד לפניך. |
| stairs-up.jpg | scene | en | Careful, stairs ahead of you, some distance away. Person slightly to your right, some distance away. |
| stairs-up.jpg | scene | he | זהירות, מדרגות לפניך, במרחק מה. אדם מעט ימינה, במרחק מה. |
| door-outside.jpg | scene | en | I think there are stairs ahead of you, some distance away. I think there is a door ahead of you, some distance away. Chair ahead of you, some distance away. I think there are two boxes ahead of you, some distance away. |
| door-outside.jpg | scene | he | נראה לי שיש מדרגות לפניך, במרחק מה. נראה לי שיש דלת לפניך, במרחק מה. כיסא לפניך, במרחק מה. נראה לי שיש שתי קופסאות לפניך, במרחק מה. |
| terrace.jpg | scene | en | Couch slightly to your left, close by. Chair, four pillows on your left, some distance away. Cabinet slightly to your right, some distance away. |
| terrace.jpg | scene | he | ספה מעט שמאלה, קרוב. כיסא, ארבע כריות משמאלך, במרחק מה. ארון מעט ימינה, במרחק מה. |
| cup.jpg | find cup | en | Looking for cup. Move the phone slowly from side to side. Cup found, ahead of you, very close. |
| cup.jpg | find cup | he | מחפש כוס. להזיז את הטלפון לאט מצד לצד. מצאתי כוס, לפניך, קרוב מאוד. |
| cup.jpg | color | en | Mostly white or light gray, with gray. |
| cup.jpg | color | he | בעיקר לבן או אפור בהיר, עם אפור. |
| sign-street.jpg | text | en | TECHNOLOGY CT STOP |
| sign-street.jpg | text | he | TECHNOLOGY CT STOP |
| sign-street.jpg | scene | en | Three signs ahead of you, some distance away. Sign ahead of you: STOP. |
| sign-street.jpg | scene | he | שלושה שלטים לפניך, במרחק מה. שלט לפניך: STOP. |
| sign-beach.jpg | text | en | KITSILANO BEACH |
| sign-beach.jpg | text | he | KITSILANO BEACH |
| sign-no-entry-he.jpg | text | en | שטח מעובד אין כניסה |
| sign-no-entry-he.jpg | text | he | שטח מעובד אין כניסה |
| sign-exit-he.jpg (synthetic) | text | en | יציאת חירום EMERGENCY EXIT |
| sign-exit-he.jpg (synthetic) | text | he | יציאת חירום EMERGENCY EXIT |
| letter-he.jpg (synthetic) | text | en | עיריית חיפה, מחלקת הרווחה שלום רב אנו שמחים להודיע כי בקשתך אושרה. הפגישה נקבעה ליום שלישי בשעה 10:30. יש להביא תעודת זהות ואישור תושבות. הכניסה מרחוב הנביאים 24 קומה 2 לשאלות ניתן להתקשר לטלפון 04-8356789. בברכה רונית לוי, מנהלת המחלקה |
| letter-he.jpg (synthetic) | text | he | עיריית חיפה, מחלקת הרווחה שלום רב אנו שמחים להודיע כי בקשתך אושרה. הפגישה נקבעה ליום שלישי בשעה 10:30. יש להביא תעודת זהות ואישור תושבות. הכניסה מרחוב הנביאים 24 קומה 2 לשאלות ניתן להתקשר לטלפון 04-8356789. בברכה רונית לוי, מנהלת המחלקה |
| letter-he-sideways-dim.jpg (synthetic) | text | en | עיריית חיפה, מחלקת הרווחה שלום רב, ו שמחים להודיע כי בקשתך אושרה. גישה נקבעה ליום שלישי בשעה שלישי בשעה 10:30. להביא ת ואישור תושבות. כניסה מר 24 קומה 2. לשאלות I am not sure about this line: לטלפון 04-8356789 בברכה. רונית לוי, מנהלת המחלקה The print is faint, so some words may be missing. More light helps. |
| letter-he-sideways-dim.jpg (synthetic) | text | he | עיריית חיפה, מחלקת הרווחה שלום רב, ו שמחים להודיע כי בקשתך אושרה. גישה נקבעה ליום שלישי בשעה שלישי בשעה 10:30. להביא ת ואישור תושבות. כניסה מר 24 קומה 2. לשאלות אני לא בטוח בשורה הזאת: לטלפון 04-8356789 בברכה. רונית לוי, מנהלת המחלקה הכתב חלש, אז ייתכן שחסרות מילים. עוד אור יעזור. |
| letter-en.jpg (synthetic) | text | en | Riverside Library Dear reader, The book you asked for has arrived. Please collect it before Friday at 5 pm. The front desk is on the ground floor, next to the main entrance. If you cannot come, call us at 555 0142 and we will keep it for another week. Kind regards, Dana Miller, Librarian |
| letter-en.jpg (synthetic) | text | he | Riverside Library Dear reader, The book you asked for has arrived. Please collect it before Friday at 5 pm. The front desk is on the ground floor, next to the main entrance. If you cannot come, call us at 555 0142 and we will keep it for another week. Kind regards, Dana Miller, Librarian |
| letter-en-upside-down.jpg (synthetic) | text | en | Riverside Library Dear reader, The book you asked for has arrived. Please collect it before Friday at 5 pm. The front desk is on the ground floor, next to the main entrance. If you cannot come, call us at 555 0142 and we will keep it for another week. Kind regards, Dana Miller, Librarian |
| letter-en-upside-down.jpg (synthetic) | text | he | Riverside Library Dear reader, The book you asked for has arrived. Please collect it before Friday at 5 pm. The front desk is on the ground floor, next to the main entrance. If you cannot come, call us at 555 0142 and we will keep it for another week. Kind regards, Dana Miller, Librarian |
| menu-he.jpg (synthetic) | text | en | תפריט צהריים מרק עדשים 28 שקלים סלט ירקות 34 שקלים שניצל עם אורז 58 שקלים דג ברוטב 64 שקלים לימונדה 14 שקלים |
| menu-he.jpg (synthetic) | text | he | תפריט צהריים מרק עדשים 28 שקלים סלט ירקות 34 שקלים שניצל עם אורז 58 שקלים דג ברוטב 64 שקלים לימונדה 14 שקלים |
| label-he.jpg (synthetic) | product | en | This looks like: חלב טרי. Amount: one liter. |
| label-he.jpg (synthetic) | product | he | נראה שזה: חלב טרי. כמות: ליטר אחד. |
| label-en.jpg (synthetic) | product | en | This looks like: Oat Crackers. Amount: 250 grams. |
| label-en.jpg (synthetic) | product | he | נראה שזה: Oat Crackers. כמות: 250 גרם. |
| room.jpg | light | en | Normal light. |
| room.jpg | light | he | אור רגיל. |
| money-usd_20_note.jpg | money | en | I see a 20 dollar bill. |
| money-usd_20_note.jpg | money | he | אני רואה שטר של 20 דולר. |
| money-usd_5_note.jpg | money | en | I think I see a 5 dollar bill. Please check again. |
| money-usd_5_note.jpg | money | he | נראה לי שאני רואה שטר של 5 דולר. כדאי לבדוק שוב. |
| money-usd_20_note_dark.jpg | money | en | I see a 20 dollar bill. |
| money-usd_20_note_dark.jpg | money | he | אני רואה שטר של 20 דולר. |
| money-ils_four_notes.jpg | money | en | There may be more than one note here. Show one note at a time. |
| money-ils_four_notes.jpg | money | he | ייתכן שיש כאן יותר משטר אחד. שטר אחד בכל פעם. |
| money-ils_50_note.jpg | money | en | I see a 50 shekel note. |
| money-ils_50_note.jpg | money | he | אני רואה שטר של 50 שקל. |
| money-ils_200_note.jpg | money | en | I see a 200 shekel note. |
| money-ils_200_note.jpg | money | he | אני רואה שטר של 200 שקל. |
| money-ils_1_coin.jpg | money | en | This may be a coin. I can't recognize coins reliably yet. |
| money-ils_1_coin.jpg | money | he | ייתכן שזה מטבע. אני עוד לא מזהה מטבעות בצורה אמינה. |
| money-ils_10_coins.jpg | money | en | This may be a coin. I can't recognize coins reliably yet. |
| money-ils_10_coins.jpg | money | he | ייתכן שזה מטבע. אני עוד לא מזהה מטבעות בצורה אמינה. |
| money-no_money_1.jpg | money | en | I don't see money. Hold one note flat, about twenty centimeters from the camera. |
| money-no_money_1.jpg | money | he | אני לא רואה כסף. כדאי להחזיק שטר אחד שטוח, כעשרים סנטימטר מהמצלמה. |
| money-no_money_2.jpg | money | en | I don't see money. Hold one note flat, about twenty centimeters from the camera. |
| money-no_money_2.jpg | money | he | אני לא רואה כסף. כדאי להחזיק שטר אחד שטוח, כעשרים סנטימטר מהמצלמה. |
