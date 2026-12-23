# Handoff

For whoever wants to continue OpenEyes. It says what is there, what is missing, what only people can do, and how publishing works.

The original maintainer’s time is limited. Replies and merges may be slow. Forks are welcome. The rules and commands are in [CONTRIBUTING.md](../CONTRIBUTING.md), and issues that are ready to open are in [COMMUNITY_ISSUES.md](COMMUNITY_ISSUES.md).

**OpenEyes is experimental. No blind or low-vision person has tested it yet.** Never rely on it near roads or stairs.

## Where it stands

State of `main` at commit `b4494475a3d9d52eae5180bd0c5c67eeca909a50`, 23 December 2026. All automatic tests passed on it, and the website was published from it.

| Done | Where to see it |
|---|---|
| **Containment is live on the website.** Answers that could not be trusted were removed: totals of banknotes, coins, expiry dates, meters, stairs up or down, whether a light is on, smiles. Experimental modes say so when they open | [GATE1.md](GATE1.md), [CLAIMS.md](CLAIMS.md) |
| **A near danger interrupts.** It cuts off the name of a mode or a status line at once, and nothing from before comes back. Ordinary answers wait | `web/app/speech.js`, `Senses.kt`, `tests/web/entry.spec.mjs`, `EntryTest.kt`, `WalkTest.kt` |
| **A dark room says only “Dark.”**, in Hebrew “חשוך.” It no longer guesses about a lamp | `web/core/i18n` |
| **Publishing the website is guarded.** Only a push to `main` that passed the web tests, or a manual start on `main`, can publish. A second try is built in for when GitHub is slow to list the upload | [`pages.yml`](../.github/workflows/pages.yml) |
| **The release page and the repository description were corrected.** The page opens with the known problems, in both languages | [releases/0.9.0.md](releases/0.9.0.md) |

**The Android file is older than all of this.** It is still 0.9.0 and still gives the removed answers. They are listed in the [release warning](https://github.com/office212/openeyes/releases/tag/v0.9.0) and in [LIMITS.md](LIMITS.md).

The danger tests send the danger themselves. No test picture shows a near danger, and nobody has heard it on a real phone.

## Known gaps, most important first

Each one has a draft issue with acceptance criteria in [COMMUNITY_ISSUES.md](COMMUNITY_ISSUES.md).

1. **The first tap can be lost, and a failed download is silent.** On a first visit the page loads itself again once, and forgets what was pressed. This happens in the demo, and on a slow connection also in the app, after a language was chosen. Separately, when a model cannot be downloaded, the demo stays on “Looking…” and says nothing more. Until this is fixed, or the app says aloud what happened and how to go on, the 0.9.0 download link should not be announced.
2. **Doubts are lost on a second page of text.** “Never exceed 8 tablets” is read without “I am not sure about this line”, although the first page would have had it.
3. **There is no checker for exact spoken sentences.** The picture tests look for some words and forbid others. An extra banknote or a missing “I think” can pass.
4. **The release workflow does not check that the tests passed** on the commit it publishes.
5. **TalkBack may cut off the name and warning of a mode** when the phone has no voice for the chosen language. The app then hands its words to TalkBack and cannot protect them. Whether a danger interrupts there is not known either.
6. **A second banknote can be missed without a word.** 17 of 36 altered two-note pictures. They are copies of one photo, so this is not a real-world rate.
7. **A beach sign gets “I may be seeing money”.** 1 of 19 test pictures without shekels or dollars.

### Also known

Not in order, and not complete.

- Text that glare hides, or that is cut off at the top or bottom of the picture, can be missing without a warning.
- When the camera was refused, the web app says so once and offers no clear way to try again. Errors while looking go only to the browser console.
- Dangers are looked for only in “Around me”. The app must not suggest otherwise.
- On Android, if the phone has only an online voice, that voice is used, and the words may reach its maker.
- The ONNX Runtime library for Android contains its maker’s telemetry code and asks for internet permission. Our manifest removes the permission, so the app cannot go online. The code itself is still inside. Removing it, and a CI check for it, would be better.
- Android with volume buttons switched on: they stop working on the page of Find.
- The website has no Content-Security-Policy, and a link with `?image=` can make the browser contact another site.
- GitHub Actions are pinned to versions, not to exact commits.
- The issue forms are mostly in English, and every way to reach the project needs a GitHub account.

## What only people can do

None of this can be replaced by a test, and none of it is recorded as done.

- **A blind or low-vision tester.** Not one so far.
- **A real phone.** Everything was measured on emulators and in Chromium. No real Android phone, no iPhone, no TalkBack and no VoiceOver.
- **A native Hebrew speaker who listens.** The wording was not checked that way, and neither was a real Hebrew voice reading prices, dates and phone numbers.
- **Before any 0.9.1:** a backup of the signing key that was really tried, and an update from the published 0.9.0 to the new file on a real phone, in Hebrew and English.

## How the website is published

1. A push to `main` starts the tests in [`web.yml`](../.github/workflows/web.yml).
2. When they pass, [`pages.yml`](../.github/workflows/pages.yml) publishes the folder `web/` as it is. There is no build. It writes the commit into `sw.js`, so that browsers fetch the new version.
3. It can also be started by hand: **Actions → Publish website → Run workflow**, on `main`.

To see what is live, open [`sw.js`](https://office212.github.io/openeyes/sw.js) and look for `VERSION`.

The website is published when the **web** tests pass. It does not wait for the Android tests. Do not weaken the condition at the top of the job: without it, a pull request from a fork whose branch is called `main` could publish the website.

**In a fork:** turn on Actions, choose **Settings → Pages → Source: GitHub Actions**, and change the links that point to `office212/openeyes`, above all the download link. It leads to our 0.9.0 file.

## How an Android version is released

The job is [`release.yml`](../.github/workflows/release.yml). It builds, signs, checks the permissions, and creates a GitHub release. It can check the secrets only, build and sign without publishing, or publish. It publishes from `main` or from a `v*` tag, and stops if there is no `docs/releases/<version>.md`.

**Pushing a tag such as `v0.9.1` publishes without asking again,** as soon as the tag matches the version in the app and the secrets are there. Do not push one to try things out.

**The signing key is not in this repository.** The job reads it from four repository secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. A fork does not get them.

**A file signed with another key cannot update an installed OpenEyes.** Android refuses it. People would have to remove the app first and lose their settings. So there are two ways to go on:

- **In this repository,** with the key of 0.9.0. Its certificate has the SHA-256 `08eae43317c01ba6365cfcd6f3622de1b9c1ea240dcbcf56d62aae2f5479e101`. Compare it before publishing. The key is never sent through an issue, a pull request or a chat.
- **In a fork,** with a new key and a new `applicationId` in `android/app/build.gradle.kts`, so that both can be installed side by side. Say clearly that it is another app. Keep a backup of the key from the first day.

**0.9.1 was not started.** What is in the way is listed in [GATE1.md](GATE1.md#can-091-be-published-from-the-containment-commit). The warnings about the old file, in the README, in LIMITS.md, on the website and here, change at the same moment as the file and not before.

**Before a store or a wider announcement**

- Google Play asks new apps and updates to target Android 16, API level 36, since 31 August 2026 ([source](https://developer.android.com/google/play/requirements/target-sdk)). This app targets 35.
- Google is introducing developer verification for apps on certified Android devices. It started in four countries on 30 September 2026, and Google plans to extend it to the whole world in 2027 ([source](https://developer.android.com/developer-verification/guides)). That can affect a direct download like ours.
- Some pictures used to train the money model have no open license. See [tools/money/SOURCES.md](../tools/money/SOURCES.md). We have no legal advice on what that means for the model.
- [Another project called OpenEyes](https://openeyes.apperta.org/) makes software for eye clinics. A fork may want another name.

## Gate 1, and where decisions are written

Gate 1 decided what the app may say, on 23 December 2026. In short: reading text and naming one banknote are the main tasks and are not proven, everything else is experimental, and answers that could not be trusted were removed.

| Question | File |
|---|---|
| What was decided and why, the evaluation gates, the rules for naming a note | [GATE1.md](GATE1.md) |
| What may be said in public, with evidence, and what may not | [CLAIMS.md](CLAIMS.md) |
| What users are told that it cannot do | [LIMITS.md](LIMITS.md) |
| What was measured, and what the numbers do not show | [MEASUREMENTS.md](MEASUREMENTS.md) |
| Technical choices | [PROGRAM.md](../PROGRAM.md) |

A removed answer comes back only when its gate in GATE1.md has passed, on pictures that were kept apart from the start. None of these gates has passed yet, and the pictures for them have not been collected.

**Reading the older documents:** GATE1.md and CLAIMS.md name owners such as “orchestrator” or “evaluation-builder”. These were roles in a next round of work, called Wave 2, **that never started**. Read them as “whoever takes this on”. The plan for separate browser tests in GATE1.md was carried out in commit `f246fac`. The folder `.claude/` holds settings for an AI coding tool and is not needed to build or run anything.
