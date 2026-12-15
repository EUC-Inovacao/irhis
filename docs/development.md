# Development guide

## Prerequisites

| Tool | Version | Needed for |
|---|---|---|
| Node.js + npm | Node 22 LTS or newer, **npm 11.19.1** (the version CI uses) | Mobile app. The lock file is written with npm 11; npm 10 reads it differently and `npm ci` fails. Check with `npm -v`, install with `npm install -g npm@11.19.1` |
| Python | 3.11 (matches Azure) | Backend |
| Expo account + EAS CLI (`npm i -g eas-cli`) | EAS CLI ≥ 16.9 | Cloud builds. Needs access to the `euc-inovacao-portugal-lda` Expo account (ask Daniel) |
| Android Studio + SDK (API 33+) | latest stable | Local Android builds |
| macOS + Xcode | latest stable | Local iOS builds |

Bluetooth does **not** work in Expo Go or in emulators/simulators. To work on anything that touches the sensors you need a **development build installed on a physical phone**.

> **Merging into `main` reaches patients.** Every push to `main` that touches `frontend/` is published as an over-the-air update to the phone used in the clinical trial, and every push to `main` deploys the backend. Always work on a branch and merge through a reviewed pull request; never push to `main` directly.

## First day: type checking and tests only

Work on type errors, tests or analysis code needs only Node.js and npm (no phone, Android Studio, Expo account or backend):

```bash
npm install -g npm@11.19.1
git clone https://github.com/EUC-Inovacao/irhis.git
cd irhis/frontend
npm ci                            # exact install from the lock file; never rewrites it
node scripts/check-types.js       # type check against the limit in scripts/tsc-baseline.json
npx jest                          # all unit tests
npx jest app/analysis/__tests__/kinematics.test.ts   # one test file
```

Save the output of both before you change anything, so you can show at the end that nothing else broke.

## Mobile app

```bash
cd frontend
npm ci               # also applies the patches in frontend/patches/ (patch-package)
```

Use `npm ci`, not `npm install`: `npm install` can rewrite `package-lock.json`.

### Run on a phone (development build)

1. Install a development build on the phone, either:
   - from the cloud: `eas build --profile development --platform android` (or `ios`), then install the APK / internal build, or
   - locally: `npm run android` (Android Studio) or `npm run ios:device` (Xcode, iPhone connected by USB).
2. Start the bundler: `npm run start:dev-client`
3. Open the IRHIS development build on the phone and connect to the bundler.

The phone and the computer must be on the same network.

### Pointing the app at a backend

`frontend/config/env.ts` uses `EXPO_PUBLIC_API_URL` when set, otherwise the production Azure API. To use a local backend from a phone, use your computer's LAN IP:

```bash
# macOS / Linux
EXPO_PUBLIC_API_URL=http://192.168.1.50:5001 npm run start:dev-client
# Windows (PowerShell)
$env:EXPO_PUBLIC_API_URL="http://192.168.1.50:5001"; npm run start:dev-client
```

Restart the bundler after changing the variable. Make sure the firewall allows port 5001.

### Android SDK location

If Gradle cannot find the SDK, create `frontend/android/local.properties`:

```
sdk.dir=/path/to/Android/sdk
# Android Studio does not inherit the terminal PATH, so tell Gradle where Node.js is
# (find it with `which node`, or `where node` on Windows)
node.executable=/path/to/node
```

`node.executable` is read by a small patch to `expo-modules-autolinking` (`frontend/patches/`), applied automatically on install. There are three patches (`expo-modules-autolinking`, `expo-modules-core`, `react-native`); when an upgrade changes one of those packages' versions, its patch has to be regenerated for the new version.

`frontend/scripts/test-android-setup.sh` checks the Android toolchain.

### iOS on a physical iPhone

- Unlock the iPhone, connect it by USB and accept **Trust this computer**. Keep it unlocked during the build.
- Check it is visible: `xcrun devicectl list devices`
- "Device is busy": unlock the phone and trust the computer again. "No developer disk image": open Xcode once so it installs device support.
- If `npx expo run:ios --device` keeps failing, open `frontend/ios/demoirhisn.xcworkspace` in Xcode, choose the phone and press Run, or use an EAS development build.

### Type checking

```bash
cd frontend
npx tsc -p . --noEmit
```

TypeScript runs with `strict: false`, and the project still has about 69 older type errors. CI fails if the count goes up (`node scripts/check-types.js`, baseline in `scripts/tsc-baseline.json`). When you fix errors, lower the baseline in the same commit.

### Tests

Unit tests (Jest) cover the analysis code, the live repetition counter, the sensor clock alignment and the daily exercise plan (`app/analysis/__tests__`, `app/exercises/__tests__`, `app/io/__tests__`, `app/services/__tests__`). Run them from `frontend/`:

```bash
npx jest                                   # all tests
npx jest app/analysis/__tests__/metrics.test.ts   # one file
```

Jest 29 is installed as part of the dev dependencies (through `expo-module-scripts`) and uses the project's `babel.config.js`; there is no separate Jest config or `npm test` script yet, and CI does not run the tests. Some older tests currently fail (being fixed); a change must not make any passing test fail.

Tests check results, not just that code runs: never change the analysis code (`app/analysis/`, `services/analysisApi.ts`, `io/zipReader.ts`) only to make a test pass. Changes to the analysis change clinical results, so they go on their own branch and pull request, explained and reviewed before merging.

## Backend

```bash
cd backend
python -m venv venv
# macOS / Linux:  source venv/bin/activate
# Windows:        venv\Scripts\activate
pip install -r requirements.txt
cp env.example .env      # then fill in the values
python app.py            # http://localhost:5001
```

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes, for real data | `mysql+pymysql://user:password@host:3306/dbname`. Without it the database is disabled |
| `MYSQL_SSL_CA` | no | Path to a CA certificate for MySQL TLS. If unset, the system trust store is used |
| `SECRET_KEY` | yes in production | JWT signing key. In development a fixed insecure fallback is used and a warning is printed |
| `FLASK_ENV` | no | `production` enforces `SECRET_KEY`, disables mock login and empty CORS defaults. Anything else is treated as development |
| `CORS_ALLOWED_ORIGINS` | no | Comma-separated origins for browser clients. The mobile app does not need CORS |
| `DEV_AUTH_MODE` | no | `mock` enables the two built-in test accounts (development only, see [api.md](api.md)) |
| `DEV_TEST_PASSWORD` | no | Password for the mock accounts (default `DevPass123`) |
| `PUBLIC_SIGNUP_ENABLED` | no | `true` re-enables the hidden public `POST /signup`. Off by default |
| `PORT` | no | Port for `python app.py` (default 5001) |

`.env` is git-ignored. Never commit real credentials. If any were ever committed, rotate them in the Azure portal.

### Database

There is no ORM and no migration tool. `backend/migrations/` holds SQL scripts that are run by hand on Azure MySQL: `001_metrics_table.sql` (`metrics`) and `002_feedback_table.sql` (`PatientFeedback`). Both use `CREATE TABLE IF NOT EXISTS`, so they are safe to run on an existing database.

`backend/create_doctor.py` creates a doctor account and prints its `IRHIS-D-…` access code (public sign-up is switched off). It asks for the password interactively and needs `DATABASE_URL`.

`backend/check_users.py` prints users, doctor ↔ patient assignments and unassigned patients from the configured database, which helps when debugging assignment problems.

### Tests

```bash
cd backend
python -m unittest discover -s tests -v
```

The tests mock the database layer, so they do not need `DATABASE_URL`.

## Repository conventions

- Branches: `feature/IRHIS-<jira-id>-short-name`, `fix/…`, `docs/…`, `chore/…`. Jira keys use the `IRHIS-` prefix.
- Commit messages: `feat: …`, `fix: …`, `docs: …`, `chore: …`, `refactor: …`, `test: …`.
- Open a pull request into `main`; never push to `main` directly. Pushing to `main` deploys the backend and, for changes under `frontend/`, publishes an over-the-air update to the trial phone (see [deployment.md](deployment.md)).
- Line endings are normalised by `.gitattributes` (LF in the repository). Editor and OS files (`.idea/`, `.vscode/`, `.expo/`, `.DS_Store`) are git-ignored.
- All Expo packages must match the project's Expo SDK (54). Add or upgrade them with `npx expo install <package>`, never plain `npm install`, and check with `npx expo install --check`. A package from another SDK (for example `expo-dev-client` 55 on SDK 54) can bundle fine but break the native build.
- User-facing text goes in `frontend/app/i18n/locales/en.json` **and** `pt-PT.json`, never hard-coded in screens.
