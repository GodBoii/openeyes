# Help OpenEyes see better

You do not have to be a programmer. The most useful thing you can do is use OpenEyes and tell us when it is wrong.

**Before you start:** the original maintainer’s time is limited. Replies and merges may be slow. [Forks](https://github.com/office212/openeyes/fork) are welcome, and you do not need to ask. What is done, what is missing and what to do first is in [docs/HANDOFF.md](docs/HANDOFF.md).

## It said something wrong

Open [**Wrong description**](https://github.com/office212/openeyes/issues/new?template=wrong-description.yml). Tell us what was in front of the phone, what it said, and what it should have said.

A photo helps a lot, but GitHub is public. **Do not send photos with faces, letters, addresses or bank cards.**

## Test on your phone

If you are blind or have low vision, your experience is worth more than any test we can write. [**Offer to test**](https://github.com/office212/openeyes/issues/new?template=offer-to-test.yml).

**Test at home, sitting or standing still.** Never test near roads or stairs, and never instead of a cane, a guide dog, or orientation and mobility training.

## Add a language

Every word that OpenEyes says is in one file. You need no programming, only patience.

1. Open [`web/core/i18n/en.json`](web/core/i18n/en.json) and press **Copy**.
2. In the folder [`web/core/i18n`](web/core/i18n), choose **Add file → Create new file**. Name it with your language code, for example `ar.json`.
3. Paste, and translate only the text on the right side of each colon. Leave words in curly brackets, such as `{thing}`, as they are. Move them to where they sound natural.
4. Choose **Propose changes**. An automatic test checks that nothing is missing.

A programmer then adds the language in three places: `web/core/i18n/index.json`, the file list in `web/sw.js`, and `LANGUAGES` in `Assistant.kt`.

Stuck, or prefer a different way? Open a [**Language request**](https://github.com/office212/openeyes/issues/new?template=language.yml).

Good spoken text is short. Read each sentence aloud: would you want to hear it forty times a day?

The website text is in [`web/landing.js`](web/landing.js). Reading text **in photos** works today in Hebrew and English. Other alphabets need another reading model.

## Add a test picture

The folder [`testdata`](testdata) has pictures together with what must be said about them. Both versions must pass every one. New pictures need a free license, a line in `expected.json`, and a line in [docs/CREDITS.md](docs/CREDITS.md).

## What does not change

These rules hold for every change, however useful the change is.

1. **Never rely on it near roads or stairs.** OpenEyes does not replace a cane, a guide dog, or orientation and mobility training. That warning stays where the promise is made.
2. **A confident wrong answer is the worst failure.** Silence, “I think” and “I don't know” are better. When safety and a feature disagree, safety wins.
3. **Hebrew first, not as a translation at the end.** Write the Hebrew sentence as a sentence that a person would say. A change that speaks is not finished without it.
4. **The Android app has no internet permission.** This is more than a promise: the ONNX Runtime library asks for that permission and contains its maker’s telemetry code. Our manifest removes the permission, and CI fails if it comes back.
5. **No face recognition, no identifying people, no guessing feelings.** Not as an option either.
6. **No tuning on held-out pictures.** If anything was changed after held-out results were seen, that set is used up. The rules are in [docs/GATE1.md](docs/GATE1.md#evaluation-gates).
7. **No invented numbers, tests, testers, recordings or quotes.** If nobody measured it, say so.
8. **No limit for “I am not sure” gets weaker, and no public claim gets stronger, without evidence** in [docs/CLAIMS.md](docs/CLAIMS.md).
9. No network calls with pictures or words, no analytics, no accounts.
10. New models and libraries need a license that allows free use for everyone. Add them to [docs/MODELS.md](docs/MODELS.md).

## For programmers

### The map

| Part | Where | What to know |
|---|---|---|
| Shared core | [`web/core`](web/core) | The brain of both versions, in plain JavaScript without browser code. `engine.js` runs the modes, `narrator.js` decides what is worth saying, `scene.js`, `text.js`, `money.js`, `product.js` and `sense.js` turn model output into facts |
| Words | [`web/core/i18n`](web/core/i18n) | Every sentence, in Hebrew and English |
| Web app | [`web/app`](web/app), [`web/sw.js`](web/sw.js) | `app.js` is the page, `worker.js` runs the core and the models, `speech.js` speaks. There is no build step: what is in `web/` is what is served |
| Landing page | `web/index.html`, `web/landing.js` | The demo uses the same core |
| Android app | [`android`](android) | Kotlin and Compose. It runs the same core in QuickJS. `Assistant.kt` joins everything, `Senses.kt` speaks and vibrates. The build copies `web/core` and `web/models` into the app |
| Models | [`web/models`](web/models) | ONNX files for both versions. Sources and licenses: [docs/MODELS.md](docs/MODELS.md). Training and export: `tools/models`, `tools/money` |
| Evaluation data | [`testdata`](testdata), [`tools/money`](tools/money) | `testdata/expected.json` holds 32 fixed cases. They check the program. **They are not a measure of accuracy**, and there is no held-out set for the gates yet. Sources: [tools/money/SOURCES.md](tools/money/SOURCES.md) |

How a sentence is made is in [PROGRAM.md](PROGRAM.md). A change in `web/core` reaches the website and the next Android build together.

### Run the website

You need Node.js. CI uses version 22.

```bash
npm ci
node tools/serve.mjs         # http://localhost:8080
node tools/serve.mjs 0       # any free port. The address is printed
```

### Run the tests

```bash
npm test                               # core logic, both languages, claims in the test data
node tests/images.mjs                  # the real models on every test picture
node tests/images.mjs room             # only pictures with "room" in the name or mode
node tests/try.mjs text my-photo.jpg   # hear what it would say about your own picture
node tools/check-forms.mjs             # issue forms
node tools/check-offline.mjs           # the offline file list
node tools/models/manifest.mjs && git diff --exit-code web/models/models.json
npx playwright install --with-deps chromium   # once
npx playwright test -c tests/web       # the website and the app in a browser
```

`tests/try.mjs` prints both languages. The text you see is what goes to the voice.

### Browser tests: every run is alone

Two people, or two copies of the project, can test on one computer at the same time. Please keep it so.

- Import `test` and `expect` from [`tests/web/base.mjs`](tests/web/base.mjs), not from Playwright. Every test then first checks that the website comes from the server of its own run.
- No fixed port and no running server from before. The run starts its own server on a free port. With `OE_PORT` you choose one, and the run fails if it is taken.
- No fixed files in `/tmp`. Everything goes into the folder of the run. With `OE_RUN_DIR` you choose it. It must not exist yet, and it is kept. Without it, the folder is removed when all is well and kept when something fails.
- Addresses in tests are relative, never `localhost:8080`.
- `OE_CAM` is optional: an `.mjpeg` film for the camera. CI makes one from `testdata/images/room.jpg`, see [`web.yml`](.github/workflows/web.yml).

```bash
OE_RUN_DIR=../my-run npx playwright test -c tests/web entry.spec
```

### Build and test Android

You need JDK 21 and an Android SDK with platform 36. Set `ANDROID_HOME`, or `sdk.dir` in `android/local.properties`.

```bash
cd android
./gradlew :app:assembleDebug           # app/build/outputs/apk/debug
./gradlew :app:testDebugUnitTest       # the real core and models on the test pictures, and what is spoken
./gradlew :app:lintDebug
./check-permissions.sh $(find app/build/outputs/apk -name '*.apk')   # fails if the app could go online
```

The tests on a device are best left to CI, which starts an emulator. To run them yourself, start an **emulator, not your own phone**: the script turns on airplane mode and removes OpenEyes at the end. It also needs a signed release build. The exact steps, with a throwaway key, are in [`android.yml`](.github/workflows/android.yml), and then:

```bash
bash android/emulator-test.sh standard org.openeyes.app.WalkTest
```

Every push and pull request runs all of this on GitHub. In your own fork, turn on Actions first.

## Pull request checklist

Copy this into the pull request. Write “does not apply” where it does not.

```markdown
**What a person hears**
- [ ] The exact sentences before and after, in Hebrew and in English
- [ ] The Hebrew was read aloud by someone who speaks it. If not, I say so here
- [ ] Doubt is spoken: what does it say when it is not sure, and when it fails?
- [ ] What is the worst confident mistake this change could make?

**Tests**
- [ ] A test with the exact words, in both languages, that fails without this change
- [ ] Core, picture, browser and Android tests pass
- [ ] Tried on a real phone, or with a screen reader: which one? If not, I say so here

**Claims**
- [ ] No claim is stronger than before, or docs/CLAIMS.md has a row with the evidence
- [ ] docs/LIMITS.md is still true, also in what it says about the Android file

**Privacy**
- [ ] No new permission, network request or library that goes online. If there is one, it is named here
- [ ] android/check-permissions.sh passes on the built app

**Evaluation**, if a model, a limit or a rule for speaking changed
- [ ] Which pictures, how many, where from, and under which license
- [ ] How many confident wrong answers, not only how many right ones
- [ ] Nothing was tuned on held-out pictures
```

Small pull requests are easier to check. Be kind. People depend on this.
