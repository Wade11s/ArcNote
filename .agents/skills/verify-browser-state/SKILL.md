---
name: verify-browser-state
description: Check ArcNote's browser state store against its TLA+ model with TLC. Use when a change touches src/app/store.ts, src/app/model.ts, or any code that sets a tab URL, a pane target, the active tab, the pane list or the Split WebView cap, or when a change could make the active tab and the active pane disagree about the page.
---

# Verify the browser state

The model checks one promise about a Space in `src/app/store.ts` and `src/app/model.ts`:

**The active tab's URL is the URL of pane 0 (the active pane).**

The harm when it breaks: the tab strip and the active tab name one page while the active pane shows another. History and recents record the wrong URL, and clicking the tab or reopening the Space points pane 0 at the wrong page. A user who splits a Space to compare two pages loses the page in the first pane.

A second invariant, `StateShape`, guards the structure the UI relies on: 1 to 4 panes per Split (`MAX_WEBVIEWS_PER_SPLIT`), one `split.layout` entry per pane, at least one tab, and an `activeTabId` that names a live tab.

The model is bounded. `TabId` has 2 values, `PaneId` has 5 (one initial plus the 4 the cap allows), `Url` has 2 values, and `MaxPanes` is 4. That is every interleaving of the covered store calls over those values, 24,576 states on the current code, about 5 seconds with TLC 1.7.4.

## Covered code

| File | Functions | Sync commit |
| --- | --- | --- |
| `src/app/store.ts` | `addTab`, `closeActiveTab`, `closeTab`, `setActiveTab`, `navigate`, `updateNav`, `addPane`, `closePane`, `setPaneTarget`, and the count of `split.layout` kept by `setLayout` | `dea69d3` |
| `src/app/model.ts` | `activePane`, `activeTab`, `newSpace`, `newPane`, `newTab`, `MAX_WEBVIEWS_PER_SPLIT` | `dea69d3` |
| `src/browser/WebPane.tsx` | `onNavigationStateChange` → `updateNav`, Try again → `setPaneTarget` | `dea69d3` |
| `src/browser/Omnibox.tsx`, `src/app/Sidebar.tsx`, `src/app/CommandPalette.tsx` | `navigate` callers that pass no `paneId` | `dea69d3` |
| `src/browser/Toolbar.tsx`, `src/app/CommandPalette.tsx` | `addPane` callers | `dea69d3` |
| `src/splits/Workspace.tsx` | one `WebPane` per pane, `setLayout` on resize | `dea69d3` |

Sync commit `dea69d3` is the last commit that changed the covered code. The model and this skill were added in the commit after it. Move the sync commit forward only after you confirm the model still describes the code at the new commit.

## Run

Read the model with the `/skill:pstack-statechart` skill in TLA+ mode: spec `model/SpaceState.tla`, config `model/SpaceState.cfg`, output folder new and empty, outside the repo (for example a fresh folder under the system temp area). Read `report.md` there through that skill. Do not copy TLC flags or paths from an old note; the statechart skill owns them.

A run with the current code and config reports `ActiveTabMatchesPane` breaking and `StateShape` holding. That is the known finding below, not a modeling error.

## Known finding on `dea69d3`

`ActiveTabMatchesPane` breaks in two steps:

1. `addPane`: the Add menu or `⌘⇧S` adds a second pane, whose target is `https://example.com`. Pane 0 and the active tab are unchanged.
2. A non-first pane reports a URL. Either `navigate(input, paneId)` or `updateNav(paneId, info)` from `WebPane.tsx`'s `onNavigationStateChange` rewrites the active tab URL to that pane's URL, while pane 0 keeps its own target.

Replayed on macOS with `nsh test --target macos`: after opening Wikipedia in pane 0 and choosing Add → Webpage, the tab strip, the active tab label and Recents all switched to "Example Domain" while pane 0 still showed "WebKit - Wikipedia".

`NavigatePane` is the exported optional `paneId` argument of `navigate`; no Phase 0 component passes it today. `UpdateNav` is reached by every real page load in a second pane, so the break happens in the current app without that argument.

Do not weaken the model or the invariant to make this pass. The fix belongs in `src/app/store.ts` and is a product decision.

A second path to the same break, with no `navigate` call: `addPane`, `setPaneTarget` on the second pane (the WebPane error page's Try again), then `closePane` on pane 0. The active tab keeps pane 0's URL while the new pane 0 shows the second pane's URL. (`updateNav` syncs the active tab, so closing pane 0 after `updateNav` alone keeps the match.)

## When the covered code changes

1. Diff the covered files from the sync commit and read each change: `git diff <sync>..HEAD -- src/app/store.ts src/app/model.ts src/browser/WebPane.tsx src/browser/Omnibox.tsx src/app/Sidebar.tsx src/app/CommandPalette.tsx src/browser/Toolbar.tsx src/splits/Workspace.tsx`. Also search for new writers of `activeTabId`, `tabs`, `split.panes`, `split.layout` and `target`.
2. Update `model/SpaceState.tla` from the code, not from the result. One store call is one action. A new store function that writes any of those fields needs an action. Keep the bounds unless the code changes `MAX_WEBVIEWS_PER_SPLIT` or a value range.
3. Rerun as above.
4. A pass means the model and code agree on the property. To show the check can still fail, make a scratch change to the real code that breaks the guarded check (for example remove the cap guard in `addPane`), update the model the same way, and confirm the checker reports the break. Then drop the scratch change and the model edit.
5. A failure: replay the path against the real code one step per action. If every step can happen, it is a finding about the code. If a step cannot happen, the model is wrong; fix the model and say what was wrong.
6. Move the sync commit to the commit you checked, in this file.

## Not covered

- `moveTab`, `addSpace`, `switchSpace`, `switchSpaceByIndex`, `deleteSpace`, `renameSpace`, `setSpaceAccent`, and the `MAX_SPACES` cap. Space-level actions only choose which Space is active.
- `parseState` and `hydrate`: loading `browser-state.json` is not modeled, and the model starts from the shape `newSpace` makes.
- History, downloads, titles, favicon, pinned, `groupId`, `Tab.splitId`, pane `state`, and the fractions inside `split.layout`.
- Pane kinds other than `web`, and `Pane.kind` from `parseState`.
- The number of WebViews actually mounted at runtime; the cap here is the store's pane list.
- The `navigate(input)` URL parsing (`isUrl`, `normalizeUrl`, `searchUrl`).

For upkeep after changes that skipped this check, use `/skill:pstack-maintain-formal-verification-skill`.

## Phase 1 and 2 note

The store gained addKindPane, openSplit, renameSplit, setSplitTheme, setVaultPath, saveSplit, deleteSplit, chat and context actions after sync commit dea69d3. None of them breaks the URL rule beyond what addPane and setActiveTab already do: addKindPane leaves pane 0 and the active tab unchanged, and openSplit swaps in a saved Split whose pane 0 and active tab came from the same save. The model still describes the URL rule; a full sync of the new calls is open work. Re-run TLC after any change to those functions.
