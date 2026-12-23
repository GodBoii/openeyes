# Help OpenEyes see better

You do not have to be a programmer. The most useful thing you can do is use OpenEyes and tell us when it is wrong.

## It said something wrong

Open [**Wrong description**](https://github.com/office212/openeyes/issues/new?template=wrong-description.yml). Tell us what was in front of the phone, what it said, and what it should have said.

A photo helps a lot, but GitHub is public. **Do not send photos with faces, letters, addresses or bank cards.**

## Test on your phone

If you are blind or have low vision, your experience is worth more than any test we can write. [**Offer to test**](https://github.com/office212/openeyes/issues/new?template=offer-to-test.yml). You choose how to talk with us.

## Add a language

Every word that OpenEyes says is in one file. You need no programming, only patience.

1. Open [`web/core/i18n/en.json`](web/core/i18n/en.json) and press **Copy**.
2. In the folder [`web/core/i18n`](web/core/i18n), choose **Add file → Create new file**. Name it with your language code, for example `ar.json`.
3. Paste, and translate only the text on the right side of each colon. Leave words in curly brackets, such as `{thing}`, as they are. Move them to where they sound natural.
4. Choose **Propose changes**. A robot checks that nothing is missing, and we add it to the language list.

Stuck, or prefer a different way? Open a [**Language request**](https://github.com/office212/openeyes/issues/new?template=language.yml).

Good spoken text is short. Read each sentence aloud: would you want to hear it forty times a day?

The website text is in [`web/landing.js`](web/landing.js). Reading text **in photos** works today in Hebrew and English. Other alphabets need another reading model.

## Add a test picture

The folder [`testdata`](testdata) has pictures together with what must be said about them. Both versions must pass every one. New pictures need a free license and a line in `expected.json`.

## For programmers

```bash
npm ci
npm test                     # core logic
node tests/images.mjs room   # real models on test pictures, prints what is said
node tools/serve.mjs         # website and app on http://localhost:8080
npx playwright test -c tests/web
cd android && ./gradlew assembleDebug
```

- `web/core` is the brain of both versions. Changes there reach web and Android together, so keep it free of browser code.
- The website has no build step. What is in `web/` is what is served.
- A change that alters speech needs a picture or a unit test with the exact words, in Hebrew and English.
- No network calls, no analytics, no accounts. The Android app does not even ask for internet permission, and a test keeps it so.
- No face recognition. Ever.
- New models and libraries need a license that allows free use for everyone. Add them to [docs/MODELS.md](docs/MODELS.md).

Be kind. People depend on this.
