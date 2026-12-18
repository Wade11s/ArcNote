# Capture page

Capture page reads the loaded Web pane selected for page commands and writes it as Markdown with frontmatter to `vault/raw/` under the app data directory. It shows a Capture result card with the file name and Show Sources. Show Sources opens or reuses the Sources page Tab with that source selected. Capture uses an injected script and `postMessage`, so it works on pages whose CSP blocks `evaluate`. Capture is unavailable when the selected pane is not a loaded Web pane.

## Sub-features

- `capture-toolbar` captures the active pane from the toolbar Capture button.
- `capture-palette` captures from the command palette item `Capture page`.
- `capture-shortcut` captures with `⇧⌘A` under the same active-pane rule.
- `capture-sources` captures from the Sources page header under the same active-pane rule.
- `capture-write` writes `vault/raw/<slug>-<timestamp>.md` with `url`, `title`, `capturedAt` frontmatter and the page body.
- `capture-result` shows `Captured <title>`, the complete file name, Show Sources, and Dismiss near the workspace.
- `capture-source` Show Sources opens the Sources page Tab and selects the captured source. There is no persistent Captured sidebar block.
- `capture-error` shows `Capture failed: <reason>` when the page does not answer or the host has no data directory.

## How to get to it (user POV)

- Open a Web Tab from Home with Add > Webpage, then press Capture (`label:Capture page`) in the toolbar.
- Press `⌘K` and choose `Capture page`.
- Press `⇧⌘A`.
- Press Capture in the Sources page header (`label:Capture page to raw`).
- In the Capture result card press `label:Show captured Sources`, or dismiss it with `label:Dismiss capture result`.

## Driving it with verify-arcnote

Preconditions:

- `doctor.sh` exits `0`.
- Start from a fresh `open()`: one Space `Work`, one pane, and the Home page.
- Open Add > Webpage and wait for `Example Domain` before capturing.
- Run `bash .agents/skills/verify-arcnote/scripts/drive.sh` for the default capture proof. The current full-loop proof is `sidebar-navigation.test.tsx`.

- **Capture from the toolbar.** Press `label:Capture page`. The Capture result card shows `Captured Example Domain` and `example-domain-<timestamp>.md`.
- **Confirm the file.** Read `.pstack/verify-arcnote/last-run/vault/raw/example-domain-<timestamp>.md`. It starts with frontmatter, then `# Example Domain`, `Source: https://example.com/`, and the page body.
- **Confirm the state file.** Read `.pstack/verify-arcnote/last-run/browser-state.json`. The active Tab URL is `https://example.com/` and `history` holds the page.
- **Open the captured source.** Press `label:Show captured Sources`. The Sources page shows one source, its card has `accessibilityState.selected`, and the pane count stays one.
- **Capture from the palette.** Press `mod+k`, choose `Capture page`, and observe the same Capture result card.
- **Refuse a non-Web active pane.** Put a Note or page Tab in pane 0 and add a Web pane beside it. The toolbar `label:Capture page` and palette Capture page item are disabled. `⇧⌘A` and the Sources Capture button leave the Sources count unchanged.
- **Capture the selected pane and open its source.** Add a second Web pane explicitly, press its frame, navigate with the omnibox, and press `⇧⌘A`. The captured Markdown names the second pane's URL. Show Sources selects it.
- **Proof.** Keep `01-before.png` and `02-captured.png` from `.pstack/verify-arcnote/last-run/` and the BEFORE and AFTER lines in `run.log`.

## Gotchas

- Capture reads the pane selected by the last pane click or keyboard focus. Selecting a sidebar Tab returns that target to pane 0.
- Headless `nsh test` cannot prove capture. Its host has no app data directory, so Capture.write fails with `The host has no app data directory`. Always use `--target macos` through `drive.sh`.
- `nsh test` removes the run's `$TMPDIR/nsh-test-*` data directory when the app closes. Read `vault/raw/` only through the copy `drive.sh` makes into `.pstack/verify-arcnote/last-run/`.
- A capture on `example.com` takes about a second after the press; wait for `label:Capture result` rather than checking immediately.
- The file name slug is lowercase ASCII with dashes and the timestamp is compact UTC. Assert on the `example-domain-` prefix, not a fixed full name.
- A page that is still loading or has no body may capture an empty body; wait for the page title before pressing Capture.
- Pressing Capture twice writes two files. The second gets a `-2.md` suffix. The Capture result card shows the latest.
- The command palette search input has no textbox role in the current `nsh/test` tree. Drive it with `text:Search commands, tabs and Spaces`, then Enter.
- The old Phase 3 drives refer to the removed Captured sidebar row. Use Show captured Sources for the current model.
