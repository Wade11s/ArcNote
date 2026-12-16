# Capture page

Capture page reads the loaded web page in the active pane and writes it as Markdown with frontmatter to `vault/raw/` under the app data directory, then shows the captured file in the sidebar. It uses an injected script and `postMessage`, so it works on pages whose CSP blocks `evaluate`. Capture is unavailable when pane 0 is not a loaded Web pane, even when another Web pane is beside it.

## Sub-features

- `capture-toolbar` captures the active pane from the toolbar `Capture` button.
- `capture-quicklink` captures from the sidebar quick link with the same label.
- `capture-palette` captures from the command palette item `Capture page`.
- `capture-shortcut` captures with `⇧⌘A` under the same active-pane rule.
- `capture-sources` captures from the Sources header under the same active-pane rule.
- `capture-write` writes `vault/raw/<slug>-<timestamp>.md` with `url`, `title`, `capturedAt` frontmatter and the page body.
- `capture-row` shows a `CAPTURED` sidebar section with the file name.
- `capture-error` shows `Capture failed: <reason>` when the page does not answer or the host has no data directory.

## How to get to it (user POV)

- Press the `Capture` button in the toolbar (label `Capture page`).
- Press the `Capture` quick link in the sidebar quick links row (label `Capture`).
- Press `⌘K`, choose `Capture page`.
- Press `⇧⌘A`.
- Press `Capture` in the Sources pane header (label `Capture page to raw`).

## Driving it with verify-arcnote

Preconditions:

- `doctor.sh` exits `0`.
- Start from a fresh `open()`: one Space `Work`, one pane showing `https://example.com/` (`Example Domain`).
- The page has finished loading: wait until the text dump shows `Example Domain` and `1 of 4 panes`.

- **Capture from the toolbar.** Press `label:Capture page`. Run `bash .agents/skills/verify-arcnote/scripts/drive.sh` (its `drive/capture-page.test.tsx` does this). The sidebar text changes from no `CAPTURED` section to `CAPTURED | Example Domain | example-domain-<timestamp>.md`.
- **Confirm the file.** Read `.pstack/verify-arcnote/last-run/vault/raw/example-domain-<timestamp>.md`. It starts with `---`, `url: "https://example.com/"`, `title: "Example Domain"`, `capturedAt: "<ISO time>"`, `---`, then `# Example Domain`, `Source: https://example.com/`, and the page body.
- **Confirm the state file.** Read `.pstack/verify-arcnote/last-run/browser-state.json`. The active tab URL is `https://example.com/` and `history` holds `{"url":"https://example.com/","title":"Example Domain","visitedAt":...}`.
- **Capture from the sidebar quick link.** Press `label:Capture` (the quick link in the sidebar). The same `CAPTURED` row appears with a new timestamped file name.
- **Capture from the palette.** Press `app.keyboard.press("mod+k")`, then choose the item whose label is `Capture page`. The same `CAPTURED` row appears.
- **Refuse a non-Web active pane.** Put a Note in pane 0 and add Web and Sources panes beside it. The toolbar `label:Capture page` and palette `role:option[Capture page]` are disabled. `⇧⌘A` and the Sources `label:Capture page to raw` leave the Sources count unchanged. The `phase3-shell.test.tsx` drive checks all four entry points in Light and Dark.
- **Proof.** Keep `01-before.png` and `02-captured.png` from `.pstack/verify-arcnote/last-run/` and the `BEFORE:` / `AFTER:` lines in `run.log`.

## Gotchas

- Capture always reads pane 0 when it is a loaded Web pane. A Web pane elsewhere in the Split is Chat context, not a Capture target.
- Headless `nsh test` cannot prove capture. Its host has no data directory, so `Capture.write` fails with `The host has no app data directory` and the sidebar shows `Capture failed: ...`. Always use `--target macos` through `drive.sh`.
- `nsh test` removes the run's `$TMPDIR/nsh-test-*` data directory when the app closes. Read `vault/raw/` only through the copy `drive.sh` makes into `.pstack/verify-arcnote/last-run/`. Do not search the temp directory after the run ends.
- A capture on `example.com` takes about a second after the press; wait for `text:CAPTURED` rather than checking immediately.
- The file name slug is lowercase ASCII with dashes, and the timestamp is compact UTC. Assert on the `example-domain-` prefix, not a fixed full name.
- A page that is still loading or has no body may capture an empty body; wait for the page title before pressing Capture.
- Pressing Capture twice writes two files: the second gets a `-2.md` suffix. The sidebar shows only the latest.
