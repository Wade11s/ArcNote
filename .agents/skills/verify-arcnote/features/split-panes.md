# Split panes

A Split is the work area of a Space. It holds one to four Web, Chat, Note, Wiki, Sources, Lint, Graph, or page panes side by side. Pane edges resize by drag. Pane 0 shows the active Tab's content. Opening a Tab or Library page never adds a Split pane. The last clicked or keyboard-focused pane receives toolbar page commands and has a selected outline. The toolbar names that pane and the pane count.

## Sub-features

- `pane-add` Add > New Split, `⌘⇧S`, or the Splits page adds a pane to the current Split.
- `pane-cap` a fifth pane is refused; the toolbar still shows four panes.
- `pane-close` the pane header close button removes a pane when more than one remains.
- `pane-reload` the pane header reload button reloads that pane.
- `pane-resize` dragging the divider between panes changes their widths and saves the layout fractions.
- `pane-target` pane 0's kind and target match the active Tab's content.
- `pane-active` clicking or focusing a pane selects it for Back, Forward, Reload, Capture, the omnibox, and their shortcuts. Selecting a sidebar Tab resets the target to pane 0.
- `pane-nav-sync` navigation in a non-first Web pane does not rewrite the active Tab.
- `page-not-split` opening Home, Library, Wiki, Sources, Lint, Graph, Notes, Chat list, Recents, Downloads, Settings, Note, or Chat Tabs does not add a pane.
- `rename-split` the Splits page Rename Split button opens a dialog with `Split name` and `Save split name`.
- `split-theme` the Splits page `Split theme <name>` controls set the Split accent.
- `save-split` Save Split stores the current Split. Opening a saved Split swaps it with the current Split. Delete Split is a direct button on the saved row.
- `sidebar-resize` dragging `id:sidebar-resizer` clamps the sidebar to 200 to 360 points.

## How to get to it (user POV)

- Press Add (`label:Add`), then choose New Split (`label:New Split`), or press `⌘⇧S`.
- Open Library (`id:tab-0`), choose Open Splits (`label:Library Splits page`), then use the Splits page actions to add panes.
- Press a pane header's `Reload pane` button.
- Press `id:pane-frame-<index>` or Tab into a pane to select it for page commands.
- Press a pane header's close button.
- Drag the divider between two panes.
- Open Splits from Library, then press `label:Rename Split`, `label:Save Split`, a saved Split row, or its direct Delete button.
- Drag the sidebar's right-edge handle (`id:sidebar-resizer`).

## Driving it with verify-arcnote

Preconditions:

- `doctor.sh` exits `0`.
- Start from a fresh `open()`: one Space, one pane, and the Home page.
- The machine has network access for page loads.
- Run `sidebar-navigation.test.tsx` for the core loop and `sidebar-navigation-states.test.tsx` for the resize clamp and edge states.

- **Add a second pane.** Press `label:Add`, wait for `label:New Split`, then press it. The toolbar shows `Pane 1 of 2` and the workspace shows two panes. No Tab is added.
- **Add to the cap.** Repeat New Split until the toolbar reads `Pane 1 of 4`. A fifth press leaves the pane count unchanged.
- **Open a page without splitting.** From Home press Add > Webpage. The page opens as a Web Tab and the pane count stays one. Open Sources from Library. Sources opens as a page Tab and the pane count stays one.
- **Close a pane.** Press `label:Close pane` on a non-first pane. The pane count drops by one. With one pane the close button is not shown.
- **Select the command pane.** Press `id:pane-frame-1` near its header. Its accessibility state is selected and the toolbar names Pane 2. Navigate with `⌘L`. The second pane changes while pane 0 keeps the active Tab.
- **Reload a pane.** Press `label:Reload pane` on the first pane. The page reloads and its header keeps the pane's domain.
- **Resize panes.** Drag the divider between two panes. `browser-state.json` holds one `split.layout` fraction per pane, summing to about 1.
- **Save, open, and delete a Split.** On the Splits page press Save Split. The saved row appears. Add a pane, then open the saved row. The saved Split and the previous current Split swap. Press `Delete Split <name>` directly on that row to delete it.
- **Resize the sidebar.** Drag `id:sidebar-resizer` left past 200 and right past 360. The sidebar width stops at 200 and 360. Width is session state and is not saved.
- **Proof.** Screenshot two panes and the Splits page. Confirm `browser-state.json` has one pane entry per pane, a matching `split.layout`, and page Tabs with encoded targets.

## Gotchas

- The Add menu is a native NSH Menu. Wait for its item before pressing it.
- The pane cap is enforced in `addPane` in `src/app/store.ts`, not in the toolbar. The menu item stays enabled at the cap and does nothing.
- A newly added Web pane opens `https://example.com` while pane 0 and the active Tab keep their content. Navigation events from the new pane do not rewrite the active Tab.
- Closing pane 0 makes the next pane the active pane and shows the active Tab's content there. Closing another pane leaves pane 0 unchanged.
- Page Tabs can render Wiki, Sources, Lint, Graph, and Settings content in pane 0 without changing the pane count.
- The sidebar resizer's hit area straddles the right edge with its center inside the sidebar. Do not move its center onto the workspace boundary.
- The old Phase 3 pane drives describe the superseded Add > Webpage pane behavior. Use the sidebar-navigation drives for the current model.
