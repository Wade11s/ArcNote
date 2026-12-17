# Sidebar tabs and omnibox

The sidebar shows a pinned Library tab and the Space's Home, Web, Note, Chat, and page Tabs. Selecting a Tab shows its content in pane 0. Every Tab opens as a page by default. The omnibox navigates Web content. Web panes have no separate tab strip.

## Sub-features

- `omnibox-focus` unfocused shows domain plus title; pressing it selects all text in the input.
- `omnibox-url` a URL in the input navigates the active Web pane and updates the active Web tab.
- `omnibox-search` plain text runs a DuckDuckGo search in the active Web pane.
- `tab-home` `⌘T` or Add > Add a tab opens a new Home page Tab and makes it active.
- `tab-kinds` the sidebar shows icons for Web, Note, Chat, and page Tabs.
- `tab-switch` pressing a Tab row makes it active and shows its kind and target in pane 0.
- `tab-note` a Notes page row creates or selects the Note Tab for that path without duplicating it.
- `tab-chat` a Chat page row creates or selects the Chat Tab for that conversation without duplicating it.
- `tab-page` Library, Wiki, Sources, Lint, Graph, Notes, Chat list, Splits, Recents, Downloads, and Settings open as page Tabs without adding a Split pane.
- `tab-close` the Tab close button or `⌘W` removes a Tab when more than one remains. The pinned Library Tab cannot be closed or archived.
- `tab-archive` Archive sets `archivedAt` and Restore clears it on the same row.
- `web-strip-removed` the workspace has no Web tab strip above its panes.
- `history-record` finished Web navigations add history entries and Recents page rows.

## How to get to it (user POV)

- Press the address bar area (label `Address bar`) to focus the input (label `Address`).
- Press `⌘T`, or press Add and choose `Add a tab`, to open Home. Choose `Webpage` in that menu for a Web Tab.
- Press a sidebar Tab row (`id:tab-0`, `id:tab-1`), or its close button (`id:close-tab-1`).
- Press Library (`id:tab-0`), then a Notes or Chat row. Open the Notes or Chat list from Library first when needed.
- Press `⌘L` to focus the address bar from anywhere.
- Press `⌘W` to close the active Tab.
- Choose a Recents page row or a history item in the command palette to open a Web Tab.

## Driving it with verify-arcnote

Preconditions:

- `doctor.sh` exits `0`.
- Start from a fresh `open()`: one Space `Work`, a pinned Library Tab, a Home Tab, one pane, and the Home page.
- For navigation tests the machine has network access; `https://example.com/` loads and its title is `Example Domain`.
- Run `bash .agents/skills/verify-arcnote/scripts/drive.sh sidebar-navigation.test.tsx` for the current end-to-end proof.

- **Open Home.** Press `⌘T`. A new Home page appears as a new Tab. The pane count stays one.
- **Open a Web Tab.** Press `label:Add`, wait for `label:Webpage`, then press it. `https://example.com/` opens in pane 0 and a Web Tab is added.
- **Open a Note Tab.** From Home press `label:New note`. The workspace shows the Note editor. Reopening the same Note from Library or Notes does not duplicate its Tab.
- **Open a Chat Tab.** From Home press `label:New chat`. The workspace shows `Chat · New chat`.
- **Open a page Tab.** Press `id:tab-0`, then `label:Library Sources`. Sources opens as a page Tab and the pane count stays one.
- **Switch content kinds.** Press the Web, Note, Chat, and page Tab rows in order. Pane 0 follows the active Tab.
- **Close a Tab.** Press its `id:close-tab-N` button. The Tab disappears and the next content becomes active. The pinned Library row has no close or archive button.
- **Proof.** Screenshot each content kind and reselected Tab. Confirm there is no sidebar footer and no Web tab strip. Confirm `browser-state.json` holds Web, Note, Chat, and page content variants, and pane 0 matches the active Tab.

## Gotchas

- Navigation goes to the real network through WebKit. A slow or offline network fails the step; wait for the page title with `waitFor` instead of a fixed short wait.
- The omnibox only commits on submit or blur. `type` alone leaves the draft unsubmitted.
- The omnibox closes and navigates on blur; pressing elsewhere after typing commits the typed text.
- Headless runs have no app data directory, so creating a real Note through the UI needs `--target macos`. Store tests cover Note Tab state in headless runs.
- `close-tab-N` and `tab-N` indexes follow the current sidebar Tab order. Library is index 0 and has no close button.
- Selecting a Note, Chat, or page Tab never adds a pane. An existing matching Note or Chat pane at a later index moves to index 0 with its layout entry.
- The old Phase 3 sidebar drives describe the superseded stacked sidebar. Use `sidebar-navigation.test.tsx` for the current model.
