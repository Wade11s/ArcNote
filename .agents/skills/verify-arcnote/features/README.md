# ArcNote verification map

This directory is the maintained source for verifying the user-facing behavior of ArcNote, the macOS NSH browser shell. Read this index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Run from the repository root.
- `bash .agents/skills/verify-arcnote/scripts/doctor.sh` exits `0`.
- Each drive starts its own app with `open("../../../../App.tsx", { width: 1280, height: 820 })` inside `nsh test --target macos`. Never drive the app against `~/Library/Application Support/com.arcnote.app/`.
- The default page is `https://example.com/` with title `Example Domain`. No page needs a login account.
- Run one feature at a time through `bash .agents/skills/verify-arcnote/scripts/drive.sh <test file>`.

## Driving conventions

- Start every recipe from the baseline state the fresh `open()` gives: one Space named `Work`, one tab, one pane, Light appearance, `1 of 4 panes`.
- Prefer accessibility labels (`label:...`) and test IDs (`id:...`) over screen coordinates.
- Treat every selector as literal. The labels are the ones in `src/`.
- Keep the action and the resulting state in the proof: print `app.texts()` before and after, and screenshot both.
- Check side effects in `.pstack/verify-arcnote/last-run/`: `browser-state.json` and `vault/raw/*.md`.
- Report an unreachable path with the attempted selector and the unmet precondition. Do not report a skipped entry point as verified through a different path.

## Proof and skip reporting

- A proof names the feature ID and entry point it used.
- UI proof includes the window screenshot and the visible text before and after.
- Capture proof includes the written `vault/raw/<name>.md` file and the sidebar `CAPTURED` row.
- Persistence proof includes the copied `browser-state.json`.
- `nsh test` headless cannot take screenshots and has no data directory, so it is not proof for any feature here.

## Feature index

| Feature | File | Real coverage today |
| --- | --- | --- |
| `capture-page` | `features/capture-page.md` | `drive/capture-page.test.tsx` and `phase3-exit.test.tsx` through `drive.sh`; `App.test.tsx` does not cover it |
| `tabs-omnibox` | `features/tabs-omnibox.md` | `App.test.tsx`, `src/app/model.test.ts`, and `src/app/store.test.ts` headless; `drive/sidebar-tabs.test.tsx` on macOS |
| `spaces` | `features/spaces.md` | `App.test.tsx`; `phase3-sidebar-main.test.tsx` and `phase3-exit.test.tsx` on macOS. Trackpad wheel delivery remains manual |
| `split-panes` | `features/split-panes.md` | `App.test.tsx`; `phase3-panes-core.test.tsx`, `phase3-shell.test.tsx`, and `phase3-exit.test.tsx` on macOS |
| `appearance-theme` | `features/appearance-theme.md` | `App.test.tsx` headless and macOS; no drive file yet |

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with verify-arcnote` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact selector or command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.
