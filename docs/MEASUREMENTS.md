# Measurements

Numbers from GitHub’s public test machines, on version 0.9.0. Every run repeats them and prints fresh ones in its summary: [web](https://github.com/office212/openeyes/actions/workflows/web.yml), [Android](https://github.com/office212/openeyes/actions/workflows/android.yml).

**No real phone has been measured yet.** An emulator and a test server are not a phone. The first phone test will add its own table here.

## Speed

| | Goal | Android, mid-range profile (2 cores, 3 GB) | Android, standard profile (4 cores) | Web, Chromium |
|---|---|---|---|---|
| First description after opening, app already installed | under 3 s | A_FIRST_MID | A_FIRST_STD | W_SECOND |
| First description after choosing a language, very first visit | under 3 s | | A_WORDS | W_FIRST |
| One look around while walking, typical / slow | under 2 s | A_LOOK_MID | A_LOOK_STD | W_LOOK |
| Reading starts, page held still | under 2 s | | | W_READ |

- These use fixed pictures in place of the camera, so that every run is the same. With the emulator’s simulated camera the first words come after CAM_MS, most of it the simulated camera itself starting.
- The first web visit was measured against a server on the same machine. On a real connection the download of about 90 MB comes on top, once.
- When nothing moves, the models rest and OpenEyes is quiet.

## Battery

| Android, one hour | Goal | Mid-range profile | Standard profile |
|---|---|---|---|
| Phone held still | at most 25 % | A_BAT_STILL_MID | A_BAT_STILL_STD |
| Walking, everything changes all the time | at most 25 % | A_BAT_WALK_MID | A_BAT_WALK_STD |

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

## What it says

Each picture must produce the same words on the web and on Android.

TRANSCRIPT
