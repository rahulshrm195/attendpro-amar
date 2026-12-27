# HazriPro tests

Browser tests (Playwright) against the Firebase Auth + Firestore emulators. Nothing here is part of the app.

```bash
bash tests/run.sh                 # smoke + hindi
bash tests/run.sh smoke hindi scan
```

Needs Node, Java (for the emulators), Python 3 and Playwright with Chromium. `run.sh` installs the npm packages the
first time, copies the app into `tests/site/` pointed at the emulators, serves it on 127.0.0.1:8099 and runs each suite
in a fresh emulator. The real `firestore.rules` from the repo root are loaded after the first admin sign-in.

| Suite | What it checks |
|---|---|
| `smoke.cjs` | Sign-in, the one-time move into the business, Daily Mark (one person, everyone), every page, employee, manager — in English |
| `hindi.cjs` | The language switch, every page in Hindi (names and numbers untouched), messages, a confirm pop-up, register / calendar, the Hindi guide and search, back to English, sign-in screen, employee request → admin notification, speed with 40 staff |
| `scan.cjs` | Opens every page and dialog in Hindi (admin, employee, seller, a new business's wizard and banner) and writes any text still in English to `shots/leftovers.txt` (always "passes"; read the file) |

`lib.cjs` has the shared helpers: `newBrowser()` (serves the Firebase SDK from `node_modules`, fixed clock 15 Dec 2026
13:20 IST), `login(code, id, password)`, `setupAmar()` (seeds the team, admin signs in, logins secured, real rules on),
and REST helpers for the emulator (`put`, `patch`, `getJ`).

Add a suite for every new feature, and run all of them before a release.
