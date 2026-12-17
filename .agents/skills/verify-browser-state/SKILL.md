---
name: verify-browser-state
description: Check ArcNote's browser state store against its TLA+ model with TLC. Use when a change touches src/app/store.ts, src/app/model.ts, or any code that sets a tab URL, a pane target, the active tab, the pane list or the Split WebView cap, or when a change could make the active tab and the active pane disagree about the page.
---

# Verify the browser state

The model checks one promise about a Space in `src/app/store.ts` and `src/app/model.ts`:

**Pane 0 has the active tab's content kind and target.**

The harm when it breaks: the sidebar names one Web page, Note, or Agent conversation while pane 0 shows another. History and recents can record the wrong URL, and clicking the tab or reopening the Space points pane 0 at the wrong content.

A second invariant, `StateShape`, guards the structure the UI relies on: 1 to 4 panes per Split (`MAX_WEBVIEWS_PER_SPLIT`), one `split.layout` entry per pane, at least one tab, an `activeTabId` that names a live tab, and known content kinds.

The model is bounded. `TabId` has 2 values, `PaneId` has 5 (one initial plus the 4 the cap allows), `Url` has 2 values, and `MaxPanes` is 4. `Url` also stands for note paths, conversation ids, and encoded page targets. The covered content kinds are `web`, `note`, `chat`, and `page`. The `command` variable tracks the pane selected for page commands. TLC explores 28,570,112 distinct states on the current code and generates 657,719,041 transitions. The run takes about 40 minutes with TLC 1.7.4.

## Covered code

| File | Functions | Sync commit |
| --- | --- | --- |
| `src/app/store.ts` | `addTab`, `addNoteTab`, `addChatTab`, `openActiveChatTab`, `openPageTab`, `openWebTab`, `closeActiveTab`, `closeTab`, `setActiveTab`, `setActivePane`, `commandPane`, `navigate`, `updateNav`, `addPane`, `addKindPane` for Note and Chat, `closePane`, `setPaneTarget`, and the count of `split.layout` kept by `setLayout` | `edca152` |
| `src/app/model.ts` | `activePane`, `activeTab`, `newSpace`, `newPane`, `newTab`, `newPageTab`, `tabKind`, `tabTarget`, `MAX_WEBVIEWS_PER_SPLIT` | `edca152` |
| `src/browser/WebPane.tsx` | `onNavigationStateChange` calls `updateNav`, Try again calls `setPaneTarget` | `edca152` |
| `src/browser/Omnibox.tsx`, `src/app/Sidebar.tsx`, `src/app/CommandPalette.tsx`, `src/app/Pages.tsx` | `navigate` callers that pass no `paneId`; Note, Chat, and page Tab actions | `edca152` |
| `src/browser/Toolbar.tsx`, `src/app/CommandPalette.tsx` | `addPane` callers; Add Chat uses `openActiveChatTab` | `edca152` |
| `src/splits/Workspace.tsx` | one host per pane, `setActivePane` on click and focus, `setLayout` on resize | `edca152` |

Sync commit `edca152` is the last commit that changed the covered code. Move the sync commit forward only after you confirm the model still describes the code at the new commit.

## Run

Read the model with the `/skill:pstack-statechart` skill in TLA+ mode: spec `model/SpaceState.tla`, config `model/SpaceState.cfg`, output folder new and empty, outside the repo. Copy the spec and config into that scratch folder. Read `report.md` there through that skill. Do not copy TLC flags or paths from an old note; the statechart skill owns them.

## Result on `edca152`

TLC explored 28,570,112 distinct states and generated 657,719,041 transitions. `ActiveTabMatchesPane`, `StateShape`, and `NoDeadlock` hold. The state count exceeds the chart budget, so the run writes `report.md` without `chart.mmd`. `SelectCommandPane` covers the session-only pane target, and `NavigateActive` writes the active tab only when the command pane is pane 0. The report and TLC output are in `design/screenshots/sidebar-navigation/formal/`.

The initial state has a pinned Library Tab and an active Home Tab. `AddPageTab` covers page content. The model abstracts page-opening deduplication by target. `openPageTab` can also retarget an existing Sources Tab, `⌘T` deliberately adds duplicate Home Tabs, and `openWebTab` shares `AddTab`'s behavior; those details do not affect the invariants.

A scratch canary changed `NavigatePane` to rewrite the active tab for a non-first pane. TLC found the expected two-step break:

1. `AddPane` adds a second Web pane without changing the active tab or pane 0.
2. `NavigatePane` changes the second pane and the active tab target, while pane 0 keeps its old target.

The canary confirms that `ActiveTabMatchesPane` still catches the original bug class. The canary's capped rerun did not check the other rules. Those rules passed in the unmodified model run.

`updateNav` must not replace a pane when the reported URL is unchanged. Replacing only the pane's state object still retriggered WebView navigation updates and prevented the capture script from answering. The real `capture-page.test.tsx` drive caught that regression. The current code updates the active tab title without replacing the pane when the URL is unchanged.

## When the covered code changes

1. Diff the covered files from the sync commit and read each change: `git diff <sync>..HEAD -- src/app/store.ts src/app/model.ts src/browser/WebPane.tsx src/browser/Omnibox.tsx src/app/Sidebar.tsx src/app/CommandPalette.tsx src/browser/Toolbar.tsx src/splits/Workspace.tsx`. Also search for new writers of `activeTabId`, `tabs`, `split.panes`, `split.layout`, and `target`.
2. Update `model/SpaceState.tla` from the code, not from the result. One store call is one action. A new store function that writes any of those fields needs an action. Keep the bounds unless the code changes `MAX_WEBVIEWS_PER_SPLIT` or a value range.
3. Rerun as above.
4. A pass means the model and code agree on the property. To show the check can still fail, make a scratch change that breaks the guarded behavior, update the model the same way, and confirm the checker reports the break. Keep the scratch change out of the commit.
5. A failure: replay the path against the real code one step per action. If every step can happen, it is a finding about the code. If a step cannot happen, the model is wrong; fix the model and say what was wrong.
6. Move the sync commit to the commit you checked, in this file.

## Not covered

- `moveTab`, `addSpace`, `switchSpace`, `switchSpaceByIndex`, `deleteSpace`, `renameSpace`, `setSpaceAccent`, and the `MAX_SPACES` cap. Space-level actions only choose which Space is active.
- `openSplit`, `setPaneKind`, and `setPaneTargetKind`.
- `openPageTab` retargeting details and Space deletion's explicit `vaultPath` assignment. These are outside the pane and active-Tab invariants.
- `parseState` and `hydrate`: loading `browser-state.json` is not modeled, and the model starts from the shape `newSpace` makes. The parsing tests in `src/app/model.test.ts` cover legacy Web tabs and the new content variants.
- History, downloads, titles, favicon, pinned, `groupId`, `Tab.splitId`, `Tab.paneId`, pane `state`, and the fractions inside `split.layout`.
- Pane kinds other than `web`, `note`, `chat`, and `page`.
- Chat messages and `activeChatId` outside the pane and tab targets.
- The number of WebViews actually mounted at runtime; the cap here is the store's pane list.
- The `navigate(input)` URL parsing (`isUrl`, `normalizeUrl`, `searchUrl`).

For upkeep after changes that skipped this check, use `/skill:pstack-maintain-formal-verification-skill`.
