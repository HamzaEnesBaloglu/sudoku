# Sudoku

A clean, newspaper-style Sudoku for phones, tablets and computers.

The game is a single web page that runs in any modern browser and can be installed like an app. The same page is packaged as an Android app and as a desktop app for Windows, macOS and Linux. Progress is stored on the device; there are no accounts, ads or tracking.

## Features

- Four difficulty levels (40, 32, 27 and 23 givens), every puzzle with exactly one solution
- Daily puzzle that is the same for everyone and gets harder through the week, plus an archive of past days
- Enter a puzzle from a newspaper or book, or open one from a puzzle code
- Number-first or cell-first input, drag to fill several cells, notes and auto notes
- Two-step hints that explain where to look, optional 3-mistake limit
- Stars, streaks, statistics, 50 badges with progress, and a replay of your solution
- Light and dark themes, five accent colours, Turkish, English, German, Spanish and French
- Works offline; wide-screen layout with side panels for statistics and a media player panel on desktop

## Download and install

Ready-made packages are attached to each release on the Releases page.

| Device | Package |
|---|---|
| Android 5.0 or later | `Sudoku-1.0-Android.apk` |
| iPhone and iPad (iOS 15 or later) | Open the web version in Safari, then Share → Add to Home Screen |
| Windows 10 or 11 | `Sudoku-1.0-Windows-x64.zip` |
| macOS 11 or later | `Sudoku-1.0-macOS-AppleSilicon.zip` (M-series) or `Sudoku-1.0-macOS-Intel.zip` |
| Linux | `Sudoku-1.0-Linux-x64.tar.gz` or `Sudoku-1.0-Linux-arm64.tar.gz` |

**Android:** open the APK on the phone and allow installing from that source when asked.

**Windows:** extract the zip and run `Sudoku-win32-x64\Sudoku.exe`. The app is not code-signed, so SmartScreen may ask you to confirm (More info → Run anyway).

**macOS:** unzip, move `Sudoku.app` to Applications and, because the app is not signed with an Apple Developer ID, run this once in Terminal:

```
xattr -cr /Applications/Sudoku.app
codesign --force --deep --sign - /Applications/Sudoku.app
```

**Linux:** extract the archive and start `run.sh`; `install.sh` adds the game to the application menu.

**Web / iPhone:** the `web/` folder is a static site and is published to GitHub Pages automatically on every push; the link is shown in the repository's About section. In Chrome or Edge it can be installed from the address bar; on iPhone use Safari's "Add to Home Screen". After the first visit it also works offline.

## Building from source

**Web** — no build step. Serve the `web/` folder with any static server, for example:

```
python3 -m http.server -d web 8000
```

**Desktop** (Node.js 18 or later):

```
cd desktop
npm install
npm start              # run the app
npm run dist           # build packages into desktop/release/
```

`npm run dist` builds the Windows, macOS and Linux packages on macOS or Linux (WSL works too) and only the Windows package on Windows. `npm run dist:win`, `dist:mac` and `dist:linux` build a single platform.

**Android** (JDK 17+, Android SDK build-tools 35 and platform 34; no Gradle needed):

```
cd android
KEYSTORE=/path/to/release.jks KEYSTORE_PASS=... bash build.sh
```

Every update has to be signed with the same keystore and needs a higher `VERSION_CODE`.

## Project structure

```
web/                 the game: index.html (HTML, CSS and JavaScript in one file), manifest, service worker, icons, fonts
desktop/             Electron shell: main process, preload bridge, Windows media bridge, packaging scripts
android/             WebView shell: MainActivity, resources, build script
docs/                GAMEPLAY.md (rules and features), ARCHITECTURE.md (how the code works)
```

## Privacy

Everything stays on the device: settings, games in progress, statistics and badges are kept in the browser's local storage. The game makes no network requests. The desktop app's media panel reads the system's "now playing" information locally and may look up cover art through the public iTunes Search API.

## License

The code is released under the [MIT License](LICENSE).

## Credits

Typeface: [Outfit](https://github.com/Outfitio/Outfit-Fonts), licensed under the SIL Open Font License 1.1 (see `web/fonts/OFL.txt`).

Made by Haneba Studio.
