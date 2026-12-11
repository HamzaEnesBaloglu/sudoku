# Architecture — Sudoku

## Overview

- **One page:** the whole game is `web/index.html` — HTML, CSS and JavaScript in a single file, with no framework and no build step.
- **State:** one game object `S` and one settings object `O`. The board is redrawn by `render()` after every change.
- **Scope:** the script runs inside a block, so it adds nothing to the global namespace. The desktop app adds `window.desk`, the Android app adds `window.AndroidBridge`.
- **Language level:** ES2019 syntax, so it runs on iOS 13+ and Chrome 73+ (the compatibility layer below handles newer CSS).

Order inside `index.html`: head and root CSS variables (colours, themes) → markup and styles section by section → the compatibility layer → the game script (helpers, translations, generator and solver, game state, drawing, input, finishing and badges, dialogs, event wiring, start-up).

## Puzzle generation

- `fill(g)` builds a complete grid by backtracking: the first empty cell tries 1–9 in shuffled order.
- `count(g, limit)` counts solutions with the minimum-remaining-values heuristic and stops at `limit` (2), so `count(g, 2) === 1` checks uniqueness.
- `make(givens)` fills a grid, then visits the cells in random order and removes each digit unless that breaks uniqueness, until the target number of givens is reached. Expert puzzles take about 25 ms on average.
- `solve(g)` uses the same search and stops at the first solution; it is used for typed-in puzzles and codes.
- Hints use `cands(i)` (candidates based on correct digits only) and `hidden(i)` (is this the only place for the digit in a unit?).

Cells are indexed `i = row × 9 + column`; `peers[i]` holds the 20 cells that share a row, column or box with `i`.

## Main flow

```
start → applyTheme() → applyLang() → saved game? → yes: restore and render · no: new game
input → S changes → undo/replay records → render() → save() → check for a win
win → statistics, streak, calendar, badges → result window
```

## Storage (`localStorage`)

All keys start with `sdk-`. Access goes through `store.get/set` (JSON with try/catch), so the game still runs when storage is not available.

| Key | Content |
|---|---|
| `sdk-game` | The active game |
| `sdk-g-<level>` | The saved game of each level (0–6) |
| `sdk-set` | Settings |
| `sdk-best`, `sdk-wins`, `sdk-tot`, `sdk-stars` | Best time, wins, total time and total stars per level |
| `sdk-streak` | Daily streak `{n, max, last}` |
| `sdk-days` | Solved days (`YYYY-MM-DD`) |
| `sdk-hist` | The last 20 games |
| `sdk-ach` | Earned badges with their dates |
| `sdk-clean` | Current run of clean wins |
| `sdk-mrec` | Recently played tracks for the media panel (desktop only) |

## Themes and colours

- Root variables use `light-dark(light, dark)`, so the page follows the system theme.
- Choosing light or dark sets `<html data-app="light|dark">`, fixed variable values and an inline `color-scheme`. The game uses its own attribute because pages that embed it may change `data-theme` themselves.
- `applyAcc()` writes the accent variables (`--acc --same --sel --peer`) as inline styles.

## Translations

```js
LANGS = [["tr", "Türkçe", "tr-TR"], ["en", "English", "en-GB"], ["de", …], ["es", …], ["fr", …]]
TX[lang] = { key: "text with {variable}", …, levels: [...], cats: [...], help: [...], names: [...50], d: (spec, levelNames) => badge description }
t("key", { variable: value })   // falls back to English, then to the key itself
```

- In the markup, `data-t="key"` sets the text and `data-ta="key"` sets the `aria-label`.
- `applyLang()` updates level and category names, rebuilds the badge list and refreshes every translated element.
- Dates, month and weekday names come from `Intl.DateTimeFormat`.
- To add a language: a row in `LANGS`, an object with the same keys in `TX`, an option in `<select id="o-lang">` and the code in the language detection pattern.

## Badges

```js
BDEF = [[id, category, spec], …]       // 50 rows, in the same order as the names
btest(spec, ctx) → boolean             // checks the condition after a win
TX[lang].d(spec, levelNames) → text    // builds the description
bprog(spec, ctx) → [current, target]   // progress for counter badges
```

Earned badges are stored by id, so ids must never change. A new badge needs a `BDEF` row and a name in all five `names` lists; a new condition type also needs a case in `btest` and in all five `d()` functions.

## Desktop app (`desktop/`)

| File | Purpose |
|---|---|
| `main.js` | Window, saved window state, shortcuts, automatic zoom, IPC, media panel back ends |
| `preload.js` | `window.desk = { get, set, onChange, media: { available, get, cmd } }` |
| `media.ps1` | Windows media session bridge (PowerShell + WinRT) |
| `scripts/copy-web.mjs` | Copies `../web` into `app/` (the service worker is left out) |
| `scripts/dist.mjs` | Builds the Windows, macOS and Linux packages |
| `build/` | Icons and the extra macOS `Info.plist` keys |

- **Window:** default 540×920, minimum 380×640, presets small 460×800, medium 540×920, large 680×1080. Size, position, full screen and always-on-top are remembered in `window.json` in the user data folder.
- **Zoom:** in wide windows `zoom = clamp(0.8, 1.3, height / 1000)`, because the page switches to its own wide layout; otherwise `zoom = clamp(0.7, 2.2, min(height / 960, width / 540))`.
- **Security:** `contextIsolation: true`, `nodeIntegration: false`, external links open in the default browser, single-instance lock.
- **macOS:** the app menu is kept (Cmd+Q, copy and paste); Ctrl+Cmd+F toggles full screen.
- **Linux:** `run.sh` starts the app with `--no-sandbox` only when the Chromium sandbox cannot be used (no setuid `chrome-sandbox` and no unprivileged user namespaces); `install.sh` adds a `.desktop` entry.

### Media panel

The page asks for the current track once per second (not while hidden) and shows title, artist, cover art, progress and play/pause/next/previous controls. All back ends return the same shape: `{app, title, artist, album, status, pos, dur, canNext, canPrev, key}`, or `{none: true}` when nothing is playing.

- **Windows:** `media.ps1` is started once and kept running. Every request is a `<id> <command>` line (`get | toggle | next | prev | art`) and every answer a JSON line with the same id, so a late answer can never be mixed up with another request. Cover art has its own command so it never slows down `get`.
- **macOS:** a short JavaScript for Automation script run with `osascript`. It first checks the running applications (so a missing app never opens a "Where is …?" dialog) and then asks Spotify and Apple Music. macOS asks for permission on first use.
- **Linux:** MPRIS through `playerctl` when it is installed, otherwise through `gdbus`.
- Cover art comes from the system or the player's artwork URL; for music apps the iTunes Search API is used as a fallback.

## Android app (`android/`)

- `MainActivity` shows the page in a full-screen `WebView` with JavaScript and DOM storage enabled. Requests to `https://appassets.androidplatform.net/` are answered from `assets/www`, which gives local storage a stable origin.
- `AndroidBridge` (`@JavascriptInterface`): `copy(text)`, `vibrate(ms)` and `bars(colour)`, which matches the status and navigation bars to the theme.
- The back button calls `window.onAndroidBack()`: dialogs, the menu, the replay and modes close first, then the start screen is shown, and only then the app exits.
- `build.sh` (run it with `bash build.sh`) copies `../web` into `assets/www` and builds the APK with `aapt2`, `javac`, `d8`, `zipalign` and `apksigner` (minimum Android 5.0, target API 34). Package: `com.hanebastudio.sudoku`.

## Web app and offline use

- `manifest.webmanifest` (name, icons, standalone display, portrait), icons (192/512, maskable, Apple touch icon) and local fonts.
- `sw.js` is registered only on `https://` or `localhost`, and not inside the desktop or Android app. Pages are loaded network first (so updates arrive) with the cache as fallback; other files come from the cache. The cache name is a hash of the files, so a new version replaces the old cache.

## Compatibility layer

A small script at the start of the page checks `light-dark()`, `color-mix()` and `dvh`. When a browser lacks them (iOS Safari 15–17.4, older Android WebView), it rewrites the `<style>` blocks into plain values: it resolves `light-dark()` for the current theme, computes `color-mix()` from the root variables and turns `dvh` into `vh`. It runs again when the theme, the accent colour or the system theme changes. Modern browsers skip it. The page also adds an `overflow-x: hidden` fallback, `touch-action: manipulation` (no double-tap zoom on iOS) and `text-size-adjust`.
