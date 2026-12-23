# OpenEyes program

What we are building, the choices behind it, and how we know that it works.
Results are in [docs/MEASUREMENTS.md](docs/MEASUREMENTS.md), models and licenses in [docs/MODELS.md](docs/MODELS.md).
What may be claimed is in [docs/CLAIMS.md](docs/CLAIMS.md), and the decisions and gates behind it in [docs/GATE1.md](docs/GATE1.md).

## Goal

A blind person opens the web version or the Android app, in Hebrew or English, points the phone at a room, a sign, a banknote or a letter, and hears correct, calm, useful speech within seconds. Images do not leave the device. On Android the spoken words go to the phone’s own speech engine, and if its voice works online, the words may reach its maker.

## Architecture

```
web/core/      the assistant itself: plain JavaScript modules, no dependencies, no DOM
web/core/i18n/ every word it says or shows, one JSON file per language
web/models/    ONNX models, used by both versions
web/app/       web version: page, worker, speech   (onnxruntime-web)
web/           landing page + service worker. The folder is the site: no build step
android/       native Kotlin, Compose, CameraX     (onnxruntime-android, core runs in QuickJS)
testdata/      fixed pictures and what must be said about them, for both versions
```

One brain, two bodies. Perception, narration, reading order, money phrases and both languages exist once, in `web/core`. A platform supplies only a small host: cut a piece of the picture and run a model on it, speak, vibrate, play a tone. A fix or a translation reaches both versions together.

### How a sentence is made

1. **Look.** A 24×24 thumbnail tells if the picture moved. If it did not, the models rest. That saves battery.
2. **Perceive.** Objects, a segmentation map with a door and stairs head, and a depth map become a list of things with side, distance and certainty.
3. **Decide.** The narrator speaks what is new, nearer or dangerous. A guess must be seen twice, and is spoken as “I think”.
4. **Say.** Templates from the language file. Danger may interrupt, everything else waits for the current sentence.

## Decisions

| Question | Choice | Why |
|---|---|---|
| Ultralytics YOLO | not used | AGPL. D-FINE is Apache 2.0, knows 365 things |
| Doors | our own small head on the segmentation backbone | ADE20K calls most outside doors “building” |
| Distance | size of known things combined with a depth model, spoken only as rough words | each corrects the other, but it is not calibrated on any phone |
| Money | one note at a time, three looks must agree, no totals, no coins | a note that the camera misses would vanish from a total without a word |
| Expiry dates | not spoken | the app could name the wrong date on a package |
| Hebrew text | PaddleOCR fine-tune by Rivok Labs | Tesseract is far weaker on photos |
| Numbers in Hebrew lines | re-read word by word | a line reader scrambles left-to-right digits inside right-to-left text |
| Web voices | only voices installed on the device | network voices would send the text away |
| Android voice | the phone’s own engine, offline voices first | if only an online voice is installed, the words can still leave the phone. Not solved yet |
| Voice control | only on-device recognition | the usual browser recognition sends audio to a server |
| Mood | never | too easy to get wrong, and not ours to say |
| Identity | never | there is no face recognition code or model here |

## Waves

1. Core, models, language files
2. Web app, landing page, offline
3. Android app
4. Money model, door head
5. Test set, CI, accessibility, measurements
6. README, contributing, release 0.9.0

## Acceptance tests

| Requirement | Where it is checked |
|---|---|
| Pictures produce the expected speech, he and en | `tests/images.mjs` and the Android unit tests, same `testdata/expected.json` |
| First run: language, then first description, every control labeled | `tests/web`, Android instrumented tests |
| Works offline | `tests/web/offline`, Android airplane mode test |
| No internet permission | Android CI, on the built APK |
| Accessibility | axe on every web screen in both languages, label checks on Android |
| Speed | latency in browser tests and on a mid-range emulator profile |
| Issue forms valid | `tools/check-forms.mjs` |

## Known limits and honest alternatives

See [docs/LIMITS.md](docs/LIMITS.md). Version 1.0 waits for the owner’s phone test and at least one blind or low-vision tester.
