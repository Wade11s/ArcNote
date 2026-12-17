# Split panes

A Split is the work area of a Space. It holds one to four Web, Chat, Note, Wiki, Sources, Lint, or Graph panes side by side. Each Web pane has a header with a label, a reload or stop control, and a minimize control when more than one pane exists. Panes resize by dragging the dividers. Pane 0 shows the active sidebar tab's content. The last clicked or keyboard-focused pane receives toolbar page commands and has a selected outline. The toolbar names that pane.

## Sub-features

- `pane-add` the toolbar `Add` menu `Webpage` item adds a pane to the current Split with `https://example.com`.
- `pane-add-key` `⌘⇧S` or the command palette `New Split` adds a pane.
- `pane-cap` a fifth pane is refused; the sidebar shows `4 of 4 panes`.
- `pane-close` the pane header minimize button removes a pane when more than one remains.
- `pane-reload` the pane header reload button reloads that pane.
- `pane-resize` dragging the divider between panes changes their widths and saves the layout fractions.
- `pane-target` pane 0's kind and target match the active tab's content.
- `pane-active` clicking or focusing a pane selects it for Back, Forward, Reload, Capture, the omnibox, and their shortcuts. Selecting a sidebar tab resets the target to pane 0.
- `pane-nav-sync` navigation in a non-first Web pane does not rewrite the active tab.
- `rename-split` the sidebar `Rename Split` button opens a dialog with `Split name` and `Save split name`; saving renames the Split.
- `split-theme` the four `Split theme <token>` dots set the Split accent on pane headers.
- `save-split` `Save Split` stores the current Split in the sidebar; clicking a saved Split reopens it.

## How to get to it (user POV)

- Press the `Add` pill in the toolbar (label `Add`), then choose `Webpage` (label `Webpage`).
- Press `⌘⇧S`, or `⌘K` and choose `New Split`.
- Press a pane header's `Reload pane` button (label `Reload pane`).
- Press `id:pane-frame-<index>` or Tab into a pane to select it for page commands.
- Press a pane header's `Minimize pane` button (label `Minimize pane`).
- Drag the divider between two panes.
- Press `label:Rename Split`, type in `label:Split name`, press `label:Save split name`.
- Press `label:Save Split` and then `label:Saved Split <name>` to reopen a saved Split.

## Driving it with verify-arcnote

Preconditions:

- `doctor.sh` exits `0`.
- Start from a fresh `open()`: one pane, sidebar shows `Split 1` and `1 of 4 panes`.
- The machine has network access for page loads.

- **Add a second pane.** Press `label:Add`, wait for `label:Webpage`, press `label:Webpage`. The sidebar shows `Split 1` and `2 of 4 panes`, and the workspace shows two pane headers with `example.com`.
- **Add to the cap.** Repeat `Add` then `Webpage` until the sidebar reads `4 of 4 panes`. A fifth press leaves it at `4 of 4 panes` and the pane count unchanged.
- **Close a pane.** Press `label:Minimize pane` on one pane. The sidebar reads `3 of 4 panes` and the pane count drops by one. With one pane the minimize button is not shown.
- **Select the command pane.** Press `id:pane-frame-1` near its header. Its accessibility state is selected, and the toolbar shows `Pane 2`. Navigate with `⌘L`. The second pane changes while pane 0 keeps the active tab. `phase3-exit.test.tsx` also captures that second pane and opens its selected source.
- **Reload a pane.** Press `label:Reload pane` on the first pane. The page reloads and its header keeps the pane's domain.
- **Resize panes.** Drag the divider between two panes (`app.drag` from the divider, or use the test host's touch sequence). After the drag the pane widths change and `browser-state.json` holds a `split.layout` with one fraction per pane summing to about 1.
- **Proof.** Screenshot the window with two panes visible. Confirm `browser-state.json` has one `panes` entry per pane and `split.layout` with the same length.

## Gotchas

- The `Add` menu is a native NSH `Menu`; wait for `label:Webpage` with `app.waitFor` before pressing it. On a busy macOS test host the menu occasionally takes longer than the default wait; retry the `Add` press if the item does not appear within 5 seconds.
- The pane cap is enforced in `addPane` in `src/app/store.ts`, not in the toolbar. The menu item stays enabled at the cap and simply does nothing.
- The toolbar `Add` menu also has `New tab` and `New Space` items without accessibility labels. Drive those through the sidebar New tab button, `⌘T`, and the Space menu instead.
- A newly added Web pane opens `https://example.com` while pane 0 and the active tab keep their content. Navigation events from the new pane do not rewrite the active tab.
- Closing pane 0 makes the next pane the active pane and shows the active tab's content there. Closing another pane leaves pane 0 unchanged.
- The sidebar `Splits` row is display only in Phase 0; it is not an entry point to another Split.
