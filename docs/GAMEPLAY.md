# Gameplay — Sudoku

## Rules

Fill the 9×9 grid so that every row, every column and every 3×3 box contains the digits 1–9 exactly once. Every puzzle has exactly one solution.

## Levels

| Level | Givens | Notes |
|---|---|---|
| Easy | 40 | |
| Medium | 32 | |
| Hard | 27 | |
| Expert | 23 | Sometimes one or two more remain because the solution must stay unique |
| Daily | depends on the weekday | Monday 36 · Tuesday 33 · Wednesday 31 · Thursday 29 · Friday 27 · Saturday 25 · Sunday 24 |
| Custom | entered by the player | A puzzle you typed in or opened from a code |
| Archive | depends on the weekday | The daily puzzle of a past day |

The **+** menu starts a new game on the current level, continues the saved game of another level, clears all wrong digits (when there are any), lets you enter your own puzzle, opens a puzzle code or shares the current puzzle.

## Entering digits

There are two input modes (Settings → "Pick the cell first").

**Number first (default):** tap a digit key to select it, then tap cells to place it. Drag across empty cells to place it in several cells at once. Tap the same key again to deselect it; it is also released when all nine are placed.

**Cell first:** tap a cell to select it (its row, column, box and equal digits are highlighted), then tap a digit.

- A correct digit is locked: it cannot be changed, erased or undone.
- A wrong digit counts as a mistake. Tapping the same digit again removes it; another digit replaces it.
- Placing a correct digit removes that digit from the notes in its row, column and box.
- On the digit keys you can press and slide: the key under the finger is raised and the one you release on is entered. Releasing outside the keys cancels.
- Tapping an empty area outside the board and the controls clears every selection.

## Tools

| Tool | What it does |
|---|---|
| Undo | Undoes the last change (up to 200 steps). Locked cells cannot be undone. |
| Erase | Toggles erase mode: tapped or dragged-over cells lose their digit and notes. |
| Notes | Toggles note mode: digits are added to or removed from the small notes of an empty cell. |
| Auto notes | Fills every empty cell with its candidates (based on correct digits only) and keeps them updated. Turning it off brings back your own notes. |
| Hint | Two steps, see below. |

## Mistakes

- **Show mistakes** (on by default) paints wrong digits red. When it is off, mistakes are still counted.
- When a wrong digit clashes with a digit in the same row, column or box, the clashing cell blinks.
- **3 mistakes limit** (off by default) shows three hearts; the third mistake ends the game.

## Hints

1. **First press:** a cell is chosen and outlined; 10 seconds are added to the clock. The order is: the selected empty or wrong cell, otherwise a cell with a single candidate (naked single), otherwise a cell that is the only place for a digit in its row, column or box (hidden single), otherwise a random cell.
2. **Second press:** the correct digit is written; 20 more seconds are added and the hint counter goes up.

If you write the correct digit yourself after the first step, the hint is not counted.

## Clock

The clock runs once per second and stops while paused, while the menu is open, when the window is in the background, during puzzle entry and after the game ends. Tap the time box (or press P) to pause; the board is hidden. With "Show timer" off the clock keeps running but shows `••:••`.

## Finishing and stars

```
stars = 3 − min(2, (mistakes > 0) + (hints > 0) + (mistakes > 2 or hints > 2))
```

No mistakes and no hints give ★★★; only one or two mistakes, or only one or two hints, give ★★; anything else gives ★.

When the last cell is filled, a wave runs across the board, confetti falls and the result window shows the stars, time, mistakes and records. After three ★★★ games in a row on Easy, Medium or Hard the next level is suggested. **Watch replay** plays your moves again; **Share result** copies a short text with a 3×3 emoji map of the boxes (🟦 no mistakes, 🟧 a wrong digit was entered).

## Your own puzzle

1. **+ → Enter your own puzzle** empties the board and shows Clear · Cancel · Start.
2. Enter the givens. A digit that already appears in the same row, column or box is refused.
3. **Start** checks the puzzle: fewer than 17 digits, no solution, or more than one solution are reported. With several solutions you can still start (the first solution found is used) or go back and fix it.

## Puzzle codes

A code lists the 81 cells row by row, digits for givens and `.` for empty cells, in groups of nine separated by `/`:

```
53..7..../6..195.../.98....6./8...6...3/4..8.3..1/7...2...6/.6....28./...419..5/....8..79
```

When reading a code, everything except digits and dots is ignored and `0` also means empty. A code opens in puzzle-entry mode and is checked like a typed-in puzzle.

## Daily puzzle, streak and calendar

- The daily puzzle is generated from the date (YYYYMMDD) as a random seed, so everyone gets the same puzzle on the same day, on every platform.
- Solving the daily puzzle on consecutive days builds a streak; the best streak is kept. Archive games do not affect the streak.
- The calendar in Statistics starts on Monday. Solved days are filled, today is outlined. Tapping today opens the daily puzzle; tapping a past day opens it from the archive (up to 12 months back).

## Saving

Every level keeps its own game in progress, so switching levels never loses progress. The game is saved after every move and every 5 seconds while the clock runs.

## Badges (50)

Badges are checked when a game is won. Once earned, a badge is kept together with the date. Badges with a counter (total games, games on a level, streak, clean games, total stars, all levels) show their progress on the badge card and in the badge details; the side panel on wide screens shows the closest badge.

| # | Category | Badge | How to earn it |
|---|---|---|---|
| 1 | Getting started | First win | Earned when you finish your first puzzle. |
| 2 | Getting started | Warm-up | Earned when you finish 3 puzzles in total. |
| 3 | Getting started | Middle path | Earned when you finish a puzzle on the Medium level. |
| 4 | Getting started | Tough one | Earned when you finish a puzzle on the Hard level. |
| 5 | Getting started | Expert | Earned when you finish a puzzle on the Expert level. |
| 6 | Getting started | Good morning | Earned when you solve your first daily puzzle. |
| 7 | Getting started | Newspaper reader | Earned when you solve a puzzle you typed in yourself from a newspaper or book. |
| 8 | Getting started | All-rounder | Earned when you finish at least one Easy, Medium, Hard, Expert and Daily puzzle. |
| 9 | Speed | Lightning | Earned when you finish a puzzle on the Easy level in under 5 minutes. |
| 10 | Speed | Thunderbolt | Earned when you finish a puzzle on the Easy level in under 3 minutes. |
| 11 | Speed | Quick thinker | Earned when you finish a puzzle on the Medium level in under 8 minutes. |
| 12 | Speed | Jet speed | Earned when you finish a puzzle on the Medium level in under 5 minutes. |
| 13 | Speed | Skilled hands | Earned when you finish a puzzle on the Hard level in under 15 minutes. |
| 14 | Speed | Whirlwind | Earned when you finish a puzzle on the Hard level in under 10 minutes. |
| 15 | Speed | Expert pace | Earned when you finish a puzzle on the Expert level in under 25 minutes. |
| 16 | Speed | Morning run | Earned when you solve the daily puzzle in under 7 minutes. |
| 17 | Mastery | Flawless | Earned when you finish a puzzle with 3 stars: no mistakes and no hints. |
| 18 | Mastery | Legend | Earned when you finish a puzzle on the Expert level with 3 stars. |
| 19 | Mastery | On my own | Earned when you finish a Medium or harder puzzle without notes or hints. |
| 20 | Mastery | Self-made | Earned when you finish a puzzle on the Hard level without any hints. |
| 21 | Mastery | Pure logic | Earned when you finish a puzzle on the Expert level without any hints. |
| 22 | Mastery | Mastermind | Earned when you finish a puzzle on the Expert level without notes or hints. |
| 23 | Mastery | Clean streak | Earned when you finish 5 puzzles in a row without a single mistake. |
| 24 | Mastery | Perfect ten | Earned when you finish 10 puzzles in a row without a single mistake. |
| 25 | Mastery | Last breath | Earned when you finish a puzzle in 3-mistake mode with exactly 2 mistakes. |
| 26 | Mastery | Star hunter | Earned when you collect 30 stars in total. |
| 27 | Mastery | Collector | Earned when you collect 100 stars in total. |
| 28 | Mastery | Constellation | Earned when you collect 250 stars in total. |
| 29 | Streaks | Three days | Earned when you solve the daily puzzle 3 days in a row. |
| 30 | Streaks | Weekly streak | Earned when you solve the daily puzzle 7 days in a row. |
| 31 | Streaks | Two weeks | Earned when you solve the daily puzzle 14 days in a row. |
| 32 | Streaks | Monthly streak | Earned when you solve the daily puzzle 30 days in a row. |
| 33 | Streaks | Hundred days | Earned when you solve the daily puzzle 100 days in a row. |
| 34 | Milestones | Devoted | Earned when you finish 10 puzzles in total. |
| 35 | Milestones | Regular | Earned when you finish 25 puzzles in total. |
| 36 | Milestones | Sudoku master | Earned when you finish 50 puzzles in total. |
| 37 | Milestones | Centurion | Earned when you finish 100 puzzles in total. |
| 38 | Milestones | Legendary player | Earned when you finish 250 puzzles in total. |
| 39 | Milestones | Expert hunter | Earned when you finish 5 puzzles on the Expert level. |
| 40 | Milestones | Easy lover | Earned when you finish 10 puzzles on the Easy level. |
| 41 | Milestones | Steady middle | Earned when you finish 10 puzzles on the Medium level. |
| 42 | Milestones | Hard lover | Earned when you finish 10 puzzles on the Hard level. |
| 43 | Milestones | Daily habit | Earned when you solve 10 daily puzzles in total. |
| 44 | Milestones | Newspaper regular | Earned when you solve 5 puzzles you typed in yourself. |
| 45 | Time | Night owl | Earned when you finish a puzzle between 0:00 and 5:00. |
| 46 | Time | Early bird | Earned when you finish a puzzle between 5:00 and 8:00. |
| 47 | Time | Lunch break | Earned when you finish a puzzle between 12:00 and 14:00. |
| 48 | Time | Evening treat | Earned when you finish a puzzle between 19:00 and 22:00. |
| 49 | Time | Weekend | Earned when you finish a puzzle on a Saturday or Sunday. |
| 50 | Time | Marathon | Earned when you spend more than 30 minutes on a single puzzle and still finish it. |

## Settings

| Setting | Default |
|---|---|
| Pick the cell first | Off |
| 3 mistakes limit | Off |
| Show mistakes | On |
| Sound · Vibration · Show timer | On |

Language, accent colour (blue, green, purple, orange, latte) and theme (system, light, dark) are under Appearance. In the desktop app the Window section adds Full screen, Always on top, the window size and Media controls.

## Keyboard

| Key | Action |
|---|---|
| 1–9 | Digit (written directly when a cell is selected) |
| Arrow keys | Move between cells |
| N | Note mode |
| Delete / Backspace | Erase the selected cell |
| Ctrl+Z | Undo |
| H | Hint |
| P | Pause |
| Esc | Close the menu or leave a mode; on desktop also leaves full screen |
| F11 | Full screen (desktop) |
