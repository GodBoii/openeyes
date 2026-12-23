# Money recognition: what was measured

One ONNX file, 6.3 MB. Median 102 ms on one desktop CPU thread (not measured on a phone).
A detector looks at the whole frame (384 px) and proposes up to 12 objects; a second network reads each one
from a 192 px crop of the 640 px input. Exposure is corrected inside the model. 21 values plus "not money".

"Found" = the object was located. "Right" = the correct value among those found. "Certain" = said without a
hedge. All numbers are for **one single frame**; the app votes over several, which was not measured.

| Held-out set | Objects | Found | Right when found | Said as certain | Right when certain | Hedged ("I think") | Right when hedged |
|---|---|---|---|---|---|---|---|
| Real photos, US notes | 132 | 95.5% | 84.9% | 46.2% | 100% | 25.8% | 76.5% |
| Same, darkened to 8 to 20% | 132 | 93.2% | 90.2% | 47.0% | 100% | 25.0% | 81.8% |
| Real photo, shekel notes (one framed set, 9 crops) | 12 | 91.7% | 100% | 66.7% | 100% | 25.0% | 100% |
| Same, darkened | 12 | 83.3% | 90.0% | 66.7% | 100% | 8.3% | 100% |
| Other scans of shekel notes in hard synthetic scenes | 368 | 82.1% | 92.4% | 38.6% | **97.2%** | 35.9% | 92.4% |
| Real photos, US coins, at most 8 in view | 57 | 78.9% | 66.7% | 7.0% | 100% | 28.1% | 87.5% |
| Real photos, US coins, many in view | 1692 | 56.7% (12 per look is the limit) | 81.4% | 13.1% | 99.5% | 23.3% | 88.6% |
| Real photos, shekel coins | 46 | 76.1% | **42.9%** | 6.5% | 100% | 26.1% | 66.7% |

The rest of the found objects are left unsaid, because nothing could be read with enough confidence.

## Honesty thresholds
Chosen on the even pictures (A), checked on the odd ones (B), real and darkened photos together (the synthetic scenes are not in this table).

| | Spoken at all (A / B) | Right when spoken | "Certain" (A / B) | Certain and right |
|---|---|---|---|---|
| Notes | 73% / 71% | 94% / 94% | 51% / 46% | 100% / 100% |
| Coins | 35% / 39% | 92% / 90% | 11% / 14% | 100% / 99% |

Money seen where there is none: 7 of 650 pictures hedged, 0 certain. Foreign notes (Philippine), 110 pictures: 25 were
called shekels or dollars, 2 of them as certain. The app knows only these two currencies.

## Limits, plainly
- **There is no real hand-held photo of a shekel note in this evaluation.** No freely licensed one was found. The
  only real picture is of four framed notes. The phone test by the owner matters most here.
- The US photos come from few rooms, and the public split puts pictures of the same scenes in training and test, so
  the US numbers are likely optimistic. The first model, trained on synthetic scenes only, read 27% of found US notes
  correctly. It was also trained for far less time, so this is not a clean measure of the synthetic-to-real gap.
- Shekel coins are weak: 10 agorot and 1 shekel are often misread (1 shekel: 0 of 6). Coins are therefore mostly
  hedged or left unsaid. Coins are a hint, not an answer.
- The $2 note was trained from specimen scans only and never tested on a real photo. The $1, $20, $50 and $100 notes had
  18 to 24 test photos each, $10 had 19. Older $100 designs are not covered.
- "Papers" used as negatives were drawn by the same generator as in training, so that part of the false alarm test is easy.
- Training was short (about 3 hours, two shared CPU cores). Results were still improving when it stopped.
- `testdata/expected.json` marks what is in a test picture but not recognised yet as `knownGap`.

## Reproduce
`fetch_commons.py`, `fetch_openimages.py`, `prepare_refs.py`, `prepare_other.py`, then `train.py` (detector),
`train_reader.py` (reader), `score.sh` (export and evaluation), `sweep.mjs` (thresholds), `make_testdata.py`.
Sources and licences: `SOURCES.md`.
