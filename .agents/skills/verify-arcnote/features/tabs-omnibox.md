# Sidebar tabs and omnibox

One sidebar `Tabs` section represents Web pages, Markdown Notes, and Agent conversations. Selecting a tab shows its content in pane 0 of the Split workspace. The omnibox navigates Web content. Web panes have no separate tab strip.

## Sub-features

- `omnibox-focus` unfocused shows domain plus title; pressing it selects all text in the input.
- `omnibox-url` a URL in the input navigates the active Web pane and updates the active Web tab.
- `omnibox-search` plain text runs a DuckDuckGo search in the active Web pane.
- `tab-open` the sidebar New tab button or `⌘T` adds a Web tab and makes it active.
- `tab-kinds` the sidebar shows Globe, FileText, and MessageSquare icons for Web, Note, and Chat tabs.
- `tab-switch` pressing a tab row makes it active and shows its kind and target in pane 0.
- `tab-note` a Notes row creates or selects the Note tab for that path without duplicating it.
- `tab-chat` a Chat row creates or selects the Chat tab for that conversation without duplicating it.
- `tab-close` the tab close button or `⌘W` removes a tab when more than one remains.
- `web-strip-removed` the workspace has no Web tab strip above its panes.
- `history-record` finished Web navigations add a `Recents` row and a history entry.

## How to get to it (user POV)

- Press the address bar area (label `Address bar`) to focus the input (label `Address`).
- Press the sidebar New tab button (label `Open new tab`), or press `⌘T`.
- Press a sidebar tab row (`id:tab-0`, `id:tab-1`), or press its close button (`id:close-tab-0`).
- Press `New note` or a `Note <title>` row in the sidebar Notes section.
- Press `New chat` or a `Chat <title>` row in the sidebar Chat section.
- Press `⌘L` to focus the address bar from anywhere.
- Press `⌘W` to close the active tab.
- Choose a `Recents` row in the sidebar, or a history item in the command palette, to navigate to it.

## Driving it with verify-arcnote

Preconditions:

- `doctor.sh` exits `0`.
- Start from a fresh `open()`: one Space `Work`, one Web tab, one pane, `1 tab` in the sidebar.
- For navigation tests the machine has network access; `https://example.com/` loads and its title is `Example Domain`.
- Run `bash .agents/skills/verify-arcnote/scripts/drive.sh sidebar-tabs.test.tsx` for the three-content proof.

- **Navigate from the address bar.** Press `label:Address bar`, type `https://example.com/` into `label:Address`, then submit `label:Address`. The omnibox shows `example.com` and `Example Domain`, and the sidebar `Recents` shows `Example Domain`.
- **Open a Web tab.** Press `label:Open new tab`. The sidebar shows `2 tabs` and gains `id:tab-1`. The new tab opens `https://example.com` and becomes active.
- **Open a Note tab.** Press `label:New note`. The sidebar shows a FileText tab titled `New note`, and the workspace shows `Note · New note`. Press the same Notes row again. The tab count does not increase.
- **Open a Chat tab.** Press `label:New chat`. The sidebar shows a MessageSquare tab titled `New chat`, and the workspace shows `Chat · New chat`.
- **Switch content kinds.** Press `id:tab-0`, `id:tab-1`, and `id:tab-2` in order. The workspace shows the Web page, Note editor, and Agent conversation respectively.
- **Close a tab.** Press `id:close-tab-0`. The sidebar tab count drops by one, and the remaining active tab shows its content in pane 0.
- **Close refuses the last tab.** With one tab, press `⌘W` (`app.keyboard.press("mod+w")`). The tab count stays `1 tab`.
- **Proof.** Screenshot each content kind and the reselected Web, Note, and Chat tabs. Confirm there is one `TABS` section and no Web tab strip. Confirm `browser-state.json` holds all three `content` variants and matching pane-0 content.

## Gotchas

- Navigation goes to the real network through WebKit. A slow or offline network fails the step; wait for the page title with `waitFor` instead of a fixed short wait, and allow up to 5 seconds.
- The omnibox only commits on submit or blur. `type` alone leaves the draft unsubmitted.
- The omnibox closes and navigates on blur; pressing elsewhere after typing commits the typed text. To abandon a draft, do not blur.
- Headless runs have no app data directory, so creating a real Note through the sidebar needs `--target macos`. Store tests cover Note tab state in headless runs.
- `close-tab-N` and `tab-N` indexes follow the current sidebar tab order.
- Selecting a Note or Chat tab never adds a pane. If its matching pane already exists, that pane moves to index 0 with its layout entry.
