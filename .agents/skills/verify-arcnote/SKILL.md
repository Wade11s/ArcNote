---
name: verify-arcnote
description: Launch, drive, and capture evidence from the ArcNote macOS app, the NSH browser shell in App.tsx and src/. Use when a change touches the browser chrome, tabs, omnibox, Spaces, Split panes, theme switch, or page capture, or when a feature needs a real macOS-window proof with screenshots and data-dir artifacts.
---

# Verify ArcNote

ArcNote is a native macOS app built with NSH. The surface is the AppKit window the TSX entry `App.tsx` mounts, with the Rust crate `ext/arcnote-native` for persistence and page capture. There is no web server, port, or CLI. Everything a user touches is in that window: sidebar, toolbar, tab strip, WebView panes, command palette, dialogs, and menus.

Verification drives the real app through `nsh test --target macos`: each `open()` starts the app in its own macOS window with a fresh, isolated data directory, and the steps click, type, and read the window the way a user does. This is the same harness `App.test.tsx` uses. Do not use headless `nsh test` for proof: it draws no window, cannot take screenshots, and its host has no data directory, so `Capture.write` and `Store.save` do nothing and page capture fails with `The host has no app data directory`.

The app's real data directory is `~/Library/Application Support/com.arcnote.app/`. Never drive the dev or packaged app against it for verification. Use the isolated `nsh test --target macos` runs only.

## Launch

There is no server to keep alive. A drive run launches, acts, and closes the app:

```sh
bash .agents/skills/verify-arcnote/scripts/drive.sh <drive file or feature test file>
```

With no argument it runs the shipped proof `drive/capture-page.test.tsx`. The script:

1. records run metadata in `.pstack/verify-arcnote/last-run/meta.txt`;
2. runs `nsh test --target macos` on the test file, which builds the Rust crates and the macOS development host, opens the app in a real window, and runs the steps;
3. copies `browser-state.json` and `vault/raw/*.md` out of the run's fresh `$TMPDIR/nsh-test-<pid>-<n>/` data directory while the run is alive, because `nsh test` removes that directory when the app closes;
4. writes the test's stdout to `run.log` and returns the test's exit code.

Ready means the window is up and usable: the top sidebar row shows the sidebar toggle and the Space name (`Work` by default), the Tabs list shows the pinned Library Tab and Home, and the Home page shows `Ask anything...`. The shipped test asserts this before acting.

For a manual look, `nsh run App.tsx --target macos` opens the same window with hot reload against the real data directory. That is for eyeballing, not for proof. `nsh package --target macos` writes `.nsh/out/ArcNote.app`.

A failed drive still keeps `run.log`, `meta.txt`, and the `browser-state.json` copied before teardown; screenshots exist only up to the step that failed.

Each `open()` gets a fresh data directory. `nsh test --target macos` runs test files one at a time, and each test in a file runs in order on one engine, so two runs on the same checkout serialize and do not share state. Two checkouts do not share state either.

## Doctor

Run this read-only check first whenever anything looks off:

```sh
bash .agents/skills/verify-arcnote/scripts/doctor.sh
```

It checks macOS, `nsh` version against `.nsh_version` (0.9.0), the `huacnlee/cargo` fork, the presence of `nsh.json` and `App.tsx`, a running window server, and that `nsh check` passes. Exit `0` means worth driving; any `FAIL` line names what to fix. Do not drive on a failed doctor.

## Drive

A drive is a test file that imports `nsh/test` and calls `open()` on `App.tsx`. Put new drives in `.agents/skills/verify-arcnote/drive/`, then run `drive.sh` with the file name. The `open` path is relative to the test file, so from `drive/` it is `../../../../App.tsx`.

Selectors are the app's real accessibility labels and test IDs:

| Target | Selector |
| --- | --- |
| Address bar (unfocused) | `label:Address bar` |
| Address input (focused) | `label:Address` |
| Add menu trigger and item | `label:Add`, then `label:Webpage` |
| Capture | `label:Capture page` |
| New Home tab | `⌘T`, or Add then `label:Add a tab` |
| New Web tab | Add then `label:Webpage` |
| Tab row, close button | `id:tab-0`, `id:tab-1`, `id:close-tab-1` (Library has no close button) |
| Library pages | `id:tab-0`, then `label:Library Sources`, `label:Library Splits page`, `label:Library Settings`, and the matching row labels |
| Space switcher and items | `label:Switch Space`, `label:Switch to Work`, `label:New Space`, `label:Rename Work`, `label:Save name`, `label:Space name` |
| Theme | Open `label:Library Settings`, then `label:Theme System`, `label:Theme Light`, `label:Theme Dark` |
| Sidebar toggle and resize | `label:Toggle sidebar`, `id:sidebar`, `id:sidebar-resizer` |
| Workspace and panes | `id:workspace`, `id:pane-<pane id>` |
| Command palette | `app.keyboard.press("mod+k")`, then `app.texts()` for `New Split`, `escape` to close |

Steps resolve once the app is quiet. Use `await app.wait(ms)` after a page load, `await app.waitFor("text:...")` for what appears later, and `await app.screenshot(path)` for pictures. Screenshots are written by the host: the parent directory must already exist.

The shipped proof is `drive/capture-page.test.tsx`. It opens the app, checks the Home shell, opens a Web Tab through Add > Webpage, presses `label:Capture page`, waits for the Capture result card, and asserts the card shows `example-domain-` in the captured file name. The current full navigation proof is `drive/sidebar-navigation.test.tsx`.

## Evidence

A proof run writes to `.pstack/verify-arcnote/last-run/`:

- `meta.txt`: UTC date, git commit, `nsh` version, test file, command;
- `run.log`: the full `nsh test --target macos` output, including the `BEFORE:` and `AFTER:` text dumps the test prints;
- `01-before.png`, `02-captured.png`: window screenshots before and after the action;
- `browser-state.json`: the app's saved state from the run's data directory;
- `vault/raw/<name>.md`: the captured page written by `ext/arcnote-native`.

Proof standards:

- Exercise the real user path (press, type, menu item). Do not set store signals or call internal functions from the test.
- Capture the action and the resulting state, not only the final screen. Print the visible text before and after, and screenshot both.
- Verify side effects alongside what is visible: the Capture result card shows the captured file, `vault/raw/<name>.md` exists with frontmatter and the page body, and `browser-state.json` holds the Tab and history the app showed. Show Sources selects the source in the Sources page.
- Use the real network only through the app's WebView, as a user does. Do not stub a page the feature is about; `example.com` is the default page and needs no login.
- Do not report a path as verified through a different entry point than the one in the feature file.

## Cleanup

```sh
bash .agents/skills/verify-arcnote/scripts/cleanup.sh
```

It stops the evidence watcher if a previous run left it alive (checked by its command line, never by process name), removes `.pstack/verify-arcnote/scratch/`, and leaves `.pstack/verify-arcnote/last-run/` untouched. `nsh test` closes its own windows and removes its `$TMPDIR/nsh-test-*` data directories when the test ends. Run cleanup after every failed run too.

## Helpers

Both scripts live in `.agents/skills/verify-arcnote/scripts/` and are executable.

- `doctor.sh` — the read-only preflight above; exit `0` when the checkout is worth driving.
- `drive.sh [test file]` — runs one test file in a real macOS window, collects evidence into `.pstack/verify-arcnote/last-run/`, prints the evidence file list, and exits with the test's status.
- `cleanup.sh` — removes scratch state and the watcher, keeps evidence.

## Feature map

Read `features/README.md` and the matching feature file before driving that feature. The map lists the user entry points and the selectors for each. Extend the matching file when a new user path appears.

For keeping the map honest as the app changes, use `/skill:pstack-maintain-verification-skill`.
