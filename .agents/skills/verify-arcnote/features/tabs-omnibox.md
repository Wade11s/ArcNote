# Tabs and omnibox

Tabs and the omnibox are the address and tab layer of a Space. The omnibox shows the current domain and page title when unfocused, and becomes an input when pressed. Tabs open, switch, close, and reorder; each tab keeps its own URL, and the active tab follows the active pane.

## Sub-features

- `omnibox-focus` unfocused shows domain plus title; pressing it selects all text in the input.
- `omnibox-url` a URL in the input navigates the active pane and updates the active tab.
- `omnibox-search` plain text runs a DuckDuckGo search in the active pane.
- `tab-open` the tab strip `+` (`Open new tab`) or `⌘T` adds a tab and makes it active.
- `tab-switch` pressing a tab row makes it active and points pane 0 at its URL.
- `tab-close` the tab close button or `⌘W` removes a tab when more than one remains.
- `tab-reorder` dragging a tab past 24 points moves it by whole tab widths.
- `history-record` finished navigations add a `RECENTS` row and a history entry.

## How to get to it (user POV)

- Press the address bar area (label `Address bar`) to focus the input (label `Address`).
- Press the `+` at the end of the tab strip (label `Open new tab`), or press `⌘T`.
- Press a tab row (`id:tab-0`, `id:tab-1`), or press its close button (`id:close-tab-0`).
- Press `⌘L` to focus the address bar from anywhere.
- Press `⌘W` to close the active tab.
- Choose a `RECENTS` row in the sidebar, or a history item in the command palette, to navigate to it.

## Driving it with verify-arcnote

Preconditions:

- `doctor.sh` exits `0`.
- Start from a fresh `open()`: one Space `Work`, one tab, one pane, `1 tab` in the sidebar.
- For navigation tests the machine has network access; `https://example.com/` loads and its title is `Example Domain`.

- **Navigate from the address bar.** Press `label:Address bar`, type `https://example.com/` into `label:Address`, then submit `label:Address`. Run `await app.press("label:Address bar"); await app.wait(200); await app.type("label:Address", "https://example.com/"); await app.submit("label:Address"); await app.wait(800)`. The omnibox shows `example.com` and `Example Domain`, and the sidebar `RECENTS` shows `Example Domain` with `now`.
- **Type replaces the address.** After pressing `label:Address bar`, the input has its text selected, so typing a new URL replaces it without clearing first. Assert the text dump after submitting shows only the new domain.
- **Open a tab.** Press `label:Open new tab`. The sidebar shows `2 tabs` and the tab strip gains `id:tab-1`. The new tab opens `https://example.com` and becomes active.
- **Switch tabs.** Press `id:tab-0`. The active tab label and the sidebar `RECENTS` `now` marker move to the first tab, and pane 0 shows that tab's URL.
- **Close a tab.** Press `id:close-tab-0`. The sidebar shows `1 tab`, and the remaining tab is active.
- **Close refuses the last tab.** With one tab, press `⌘W` (`app.keyboard.press("mod+w")`). The tab count stays `1 tab`.
- **Search text.** Press `label:Address bar`, type `webkit`, submit. The active pane navigates to `https://duckduckgo.com/?q=webkit`; the omnibox shows `duckduckgo.com`.
- **Proof.** Screenshot the window after the navigation and after opening the second tab. Confirm `browser-state.json` holds the tab URLs and the history entries.

## Gotchas

- Navigation goes to the real network through WebKit. A slow or offline network fails the step; wait for the page title with `waitFor` instead of a fixed short wait, and allow up to 5 seconds.
- The omnibox only commits on submit or blur. `type` alone leaves the draft unsubmitted.
- The omnibox closes and navigates on blur; pressing elsewhere after typing commits the typed text. To abandon a draft, do not blur.
- Headless runs never load real pages (no WebView process and no network by default), so the omnibox tests there only see the URL strings, not titles. Use `--target macos` for title assertions.
- The Add menu in the toolbar also has a `New tab` item, but it has no accessibility label; drive the tab strip `+` or `⌘T` instead.
- `close-tab-N` indexes the current tab order; after closing tab 0, the remaining tab is `id:tab-0`.
