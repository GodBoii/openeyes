# What OpenEyes cannot do

OpenEyes helps you understand what is around you. **It does not replace a cane, a guide dog or your own judgment.**

- **It misses things.** Glass doors, thin poles, drops in the ground and things above your head are often not seen. Silence does not mean that the way is clear.
- **Distances are estimates.** The words “about” are there for a reason. Far outdoors they are weaker, because the distance model was trained indoors.
- **Doors are hard.** Many are announced with “I think”.
- **Stairs up or down** is said only when the picture makes it clear. Often it says just “stairs”.
- **Handwriting** is not supported. Curved, very faint or decorated print can be misread. When print is faint, OpenEyes tells you that words may be missing.
- **Money** is a helper, not a check for fake notes. Worn, folded or half-covered money can be missed, and foreign notes can be taken for ours, as a guess.
- **Shekel notes have hardly been tested on real photos.** We found only one real photo of current notes with a free license. The rest of what the model knows comes from official images placed in made-up scenes. Please [tell us](https://github.com/office212/openeyes/issues/new?template=wrong-description.yml) how it does with yours.
- **Coins are weak.** Many look alike to a camera. Expect “I think”, or no answer. [Measurements](../tools/money/REPORT.md).
- **Expiry dates** are read from print. Dotted or embossed dates may not be found. For medicine and allergies, ask a person.
- **White in shade looks gray** to a camera, so OpenEyes says “white or light gray”.
- **Faces:** it tells that there is a face, where, and if there is a smile. It never says who it is, and has no way to know.

## Web and Android are not the same everywhere

| | Android app | Web |
|---|---|---|
| Vibration | yes | Android browsers only. iPhone browsers do not allow it |
| Voice control | when the phone can understand speech offline | only in browsers with on-device recognition. Otherwise the app says that it is not available |
| Buttons on the phone | volume keys | keyboard |
| Light sensor | yes | measured from the picture |
| Voice | the phone’s own | only voices installed on the device, never network voices. If there is no Hebrew voice, the app says so and your screen reader can read the text |

## Not yet proven

Nobody who is blind has tested this version yet. That is the most important step still ahead. [Offer to test](https://github.com/office212/openeyes/issues/new/choose).
