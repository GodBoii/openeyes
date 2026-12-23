# Claims register

This is the one list of what OpenEyes may say about itself. A new or stronger public claim needs a row here first, with evidence. The orchestrator owns this file.

**Status**

- **Proven**: checked by an automatic test, or by a held-out evaluation that passed its gate in [GATE1.md](GATE1.md).
- **Core, not proven**: a main task that we keep. It is no statement about accuracy.
- **Beta**: experimental, and the app says so when the mode opens.
- **Removed**: may not be said, except as a warning or as history.

## What each mode does

| Mode | Status | Evidence so far | Worst confident mistake | What a blind user could wrongly believe |
|---|---|---|---|---|
| Read text | Core, not proven | One real Hebrew sign and two real English signs, the rest made for the test. No held-out set | A wrong dose, amount or phone number. Doubts are not repeated on a second page | “It read the whole page correctly” |
| Money, shekels | Core, not proven | One real photo of four notes, and 336 altered copies of them: 184 named, 0 wrong. The copies are not independent | Names one note and misses another. 17 of 36 altered two-note pictures | “This is all the money I am holding” |
| Money, dollars | Core, not proven | Same rules as shekels. Three test pictures. Evaluated separately from shekels | The same, or a foreign note taken for a dollar | The same |
| Around me | Beta | Fixed test pictures. Doors alone: 734 photos, 58 % found, 48 % of what is called a door is one | Silence before stairs or a glass door | “No warning means that the way is clear” |
| Find | Beta | Two test pictures | Points to the wrong thing | “It is not in this room” |
| Product | Beta | Two made labels | Wrong name or amount | “It would have warned me about the date” |
| Color | Beta | One picture and unit tests | Wrong color in poor light | “These clothes match” |
| Light | Beta | One picture and unit tests. Says a brightness and its side, never whether a lamp is on | “Dark” when the camera is covered | “I switched the light off” |
| People | Beta | One picture | Says that nobody is there when a person is turned away | “I am alone” |

## Public claims

| Claim | Where | Evidence | Conditions | Status | Owner |
|---|---|---|---|---|---|
| Images do not leave the device | site, README, app, release notes | Android: no internet permission in the built APK, checked in CI. Web: tests fail on a request to another address | Web tests cover Chromium only | Proven for those conditions | privacy-release-builder |
| Spoken words stay on the device | nowhere, must not be said. The warning in the release notes of 0.9.0 corrects “all of it happens on the phone” | Android can use an online voice | | Removed | privacy-release-builder |
| The web version uses only voices installed on the device | README, LIMITS | `web/app/speech.js` accepts only voices that the browser marks as local | Relies on what the browser says. No test yet | Checked in code | privacy-release-builder |
| Works offline | site, README | Web: a test cuts the network, reloads and reads a letter. Android: emulator in airplane mode | Chromium and emulator. No real phone, no iPhone | Proven for those conditions | privacy-release-builder |
| No face recognition | README, LIMITS | There is no such model in `web/models` or code that compares faces | | Proven | privacy-release-builder |
| Hebrew and English | site, README | Every string exists in both languages, checked by a test | Hebrew was not checked by a native speaker or on a real voice | Core, not proven | accessibility-evidence-builder |
| Free and open source | site, README, app | MIT license | | Proven | orchestrator |
| First words within seconds | MEASUREMENTS | CI machines and emulators | No real phone. Measured before modes said their warning first | Not a public promise | evaluation-builder |

## Removed claims

| Claim | Why |
|---|---|
| “100 % right when certain” for money | 4 of 142 certain answers in made-up shekel scenes were wrong and were left out. The limits were chosen on half of the same pictures |
| Totals and lists of banknotes | A missed note disappears without a word: 13 of 32 altered three-note pictures gave a confident wrong total |
| Names of coins | Shekel coins that were found had the right value in 43 % |
| Expiry dates | The app could name a lot number or a production date |
| Distances in meters, or in steps | Not calibrated on any phone |
| Whether stairs go up or down | Never evaluated |
| Whether someone smiles | Easy to get wrong, and not ours to say |
| “The light is on”, “the light is probably off” | The app measures brightness, not lamps. A dark room says only “Dark.” |
| “Find my keys” | It finds a kind of thing, not whose it is |
| “Nothing leaves the device” | True for images, not for words spoken by an online Android voice |
| “Free forever” | Nobody can promise that |
