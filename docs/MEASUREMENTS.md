# Measurements

Numbers from GitHub’s public test machines, on version 0.9.0. Every run repeats them and prints fresh ones in its summary: [web](https://github.com/office212/openeyes/actions/workflows/web.yml), [Android](https://github.com/office212/openeyes/actions/workflows/android.yml).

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

## Accessibility

- Every web screen, in both languages, light, dark and large text, passes the axe checks for WCAG 2.2 AA.
- Buttons are at least 48 pixels high. The app can be used with a keyboard alone.
- On Android, every control on every screen has a name, a role and a large touch area. Tests check it.
- Automatic checks find mistakes, they do not prove that something is pleasant to use. That needs people.

## Doors

A door that is really there must not be missed quietly, and a wall must not be called a door. On 734 photos from the Open Images validation set, labeled by people, our door detector alone finds 58 % of the labeled doors (99 of 172), and 48 % of what it calls a door is labeled as one. Among the doors it is sure of, 78 % are. The labels may miss some real doors. That is why most doors come with “I think”. For stairs the general scene model does most of the work.

## Money

Full tables: [tools/money/REPORT.md](../tools/money/REPORT.md). In short, one look at one picture:

| | Seen | Right value when seen | Right when it does not say “I think” |
|---|---|---|---|
| Dollar notes, 132 real photos | 95 % | 85 % | 100 % |
| The same, darkened by software | 93 % | 90 % | 100 % |
| Shekel notes, one real photo only | 11 of 12 | 11 of 11 | 100 % |
| Dollar coins, 57 | 79 % | 67 % | 100 % |
| Shekel coins, 46 | 76 % | 43 % | too few to say |

## What it says

Each picture must produce the same words on the web and on Android.

| Picture | Mode | Language | Spoken |
|---|---|---|---|
| room.jpg | scene | en | Door on your left, about three meters. Door on your right, about five meters. Chair slightly to your right, about four meters. Cabinet on your left, about four meters. Box slightly to your left, about five meters. Lamp on your right, about four meters. Trash can slightly to your left, about five meters. |
| room.jpg | scene | he | דלת משמאלך, במרחק כשלושה מטרים. דלת מימינך, במרחק כחמישה מטרים. כיסא מעט ימינה, במרחק כארבעה מטרים. ארון משמאלך, במרחק כארבעה מטרים. קופסה מעט שמאלה, במרחק כחמישה מטרים. מנורה מימינך, במרחק כארבעה מטרים. פח אשפה מעט שמאלה, במרחק כחמישה מטרים. |
| room.jpg | find chair | en | Looking for chair. Move the phone slowly from side to side. Chair found, slightly to your right, about four meters. |
| room.jpg | find chair | he | מחפש כיסא. להזיז את הטלפון לאט מצד לצד. מצאתי כיסא, מעט ימינה, במרחק כארבעה מטרים. |
| person-on-steps.jpg | scene | en | Careful, stairs ahead of you, about five meters. Person ahead of you, about four meters. I think there is a door ahead of you, about five meters. |
| person-on-steps.jpg | scene | he | זהירות, מדרגות לפניך, במרחק כחמישה מטרים. אדם לפניך, במרחק כארבעה מטרים. נראה לי שיש דלת לפניך, במרחק כחמישה מטרים. |
| person-on-steps.jpg | face | en | One person in front of you, smiling. |
| person-on-steps.jpg | face | he | אדם אחד לפניך, עם חיוך. |
| stairs-up.jpg | scene | en | Careful, stairs ahead of you, more than five meters away. Person slightly to your right, about four meters. |
| stairs-up.jpg | scene | he | זהירות, מדרגות לפניך, במרחק של יותר מחמישה מטרים. אדם מעט ימינה, במרחק כארבעה מטרים. |
| door-outside.jpg | scene | en | I think there are stairs ahead of you, about three meters. I think there is a door ahead of you, about four meters. Chair ahead of you, about four meters. I think there are two boxes ahead of you, about four meters. |
| door-outside.jpg | scene | he | נראה לי שיש מדרגות לפניך, במרחק כשלושה מטרים. נראה לי שיש דלת לפניך, במרחק כארבעה מטרים. כיסא לפניך, במרחק כארבעה מטרים. נראה לי שיש שתי קופסאות לפניך, במרחק כארבעה מטרים. |
| terrace.jpg | scene | en | Couch slightly to your left, about two meters. Chair on your left, about three meters. Cabinet slightly to your right, about four meters. Four pillows on your left, about five meters. |
| terrace.jpg | scene | he | ספה מעט שמאלה, במרחק כשני מטרים. כיסא משמאלך, במרחק כשלושה מטרים. ארון מעט ימינה, במרחק כארבעה מטרים. ארבע כריות משמאלך, במרחק כחמישה מטרים. |
| cup.jpg | find cup | en | Looking for cup. Move the phone slowly from side to side. Cup found, ahead of you, within arm's reach. |
| cup.jpg | find cup | he | מחפש כוס. להזיז את הטלפון לאט מצד לצד. מצאתי כוס, לפניך, במרחק נגיעה. |
| cup.jpg | color | en | Mostly white or light gray, with gray. |
| cup.jpg | color | he | בעיקר לבן או אפור בהיר, עם אפור. |
| sign-street.jpg | text | en | TECHNOLOGY CT STOP |
| sign-street.jpg | text | he | TECHNOLOGY CT STOP |
| sign-street.jpg | scene | en | Three signs ahead of you, about four meters. Sign ahead of you: STOP. |
| sign-street.jpg | scene | he | שלושה שלטים לפניך, במרחק כארבעה מטרים. שלט לפניך: STOP. |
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
| label-he.jpg (synthetic) | product | en | This looks like: חלב טרי. Amount: one liter. Expires March 14, 2027. |
| label-he.jpg (synthetic) | product | he | נראה שזה: חלב טרי. כמות: ליטר אחד. בתוקף עד 14 במרץ 2027. |
| label-en.jpg (synthetic) | product | en | This looks like: Oat Crackers. Amount: 250 grams. Expires August 22, 2027. |
| label-en.jpg (synthetic) | product | he | נראה שזה: Oat Crackers. כמות: 250 גרם. בתוקף עד 22 באוגוסט 2027. |
| room.jpg | light | en | Normal light. The light is on. |
| room.jpg | light | he | אור רגיל. האור דולק. |
| money-usd_20_note.jpg | money | en | 20 dollar bill. |
| money-usd_20_note.jpg | money | he | שטר של 20 דולר. |
| money-usd_5_note.jpg | money | en | I think this is a 5 dollar bill. Please check again. |
| money-usd_5_note.jpg | money | he | נראה לי שזה שטר של 5 דולר. כדאי לבדוק שוב. |
| money-usd_20_note_dark.jpg | money | en | 20 dollar bill. |
| money-usd_20_note_dark.jpg | money | he | שטר של 20 דולר. |
| money-ils_four_notes.jpg | money | en | I think this is a 200 shekel note, 50 shekel note, 20 shekel note. Please check again. |
| money-ils_four_notes.jpg | money | he | נראה לי שזה שטר של 200 שקל, שטר של 50 שקל, שטר של 20 שקל. כדאי לבדוק שוב. |
| money-ils_50_note.jpg | money | en | 50 shekel note. |
| money-ils_50_note.jpg | money | he | שטר של 50 שקל. |
| money-ils_200_note.jpg | money | en | 200 shekel note. |
| money-ils_200_note.jpg | money | he | שטר של 200 שקל. |
| money-ils_1_coin.jpg | money | en | I see money, but I can't tell how much. Turn it over, or hold it flat and closer. |
| money-ils_1_coin.jpg | money | he | אני רואה כסף, אבל לא מצליח לזהות כמה. כדאי להפוך אותו, או להחזיק אותו ישר וקרוב יותר. |
| money-ils_10_coins.jpg | money | en | I think this is a 10 shekel coin. Please check again. |
| money-ils_10_coins.jpg | money | he | נראה לי שזה מטבע של 10 שקלים. כדאי לבדוק שוב. |
| money-no_money_1.jpg | money | en | I don't see money. Hold one banknote flat, about twenty centimeters from the camera. |
| money-no_money_1.jpg | money | he | אני לא רואה כסף. כדאי להחזיק שטר אחד ישר, כעשרים סנטימטר מהמצלמה. |
| money-no_money_2.jpg | money | en | I don't see money. Hold one banknote flat, about twenty centimeters from the camera. |
| money-no_money_2.jpg | money | he | אני לא רואה כסף. כדאי להחזיק שטר אחד ישר, כעשרים סנטימטר מהמצלמה. |
