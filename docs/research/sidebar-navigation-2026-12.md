# Sidebar navigation research, December 2026

Chinese version: [sidebar-navigation-2026-12_zh.md](sidebar-navigation-2026-12_zh.md)

This file covers the Phase 3 sidebar deepening before Phase 4. It records the current macOS app behavior, the sidebar entry inventory, the Tab, Space, Split, and Pane semantics, the experiment plan, the real NSH prototype, the designer walkthrough, and the product decisions that wait for the operator. It does not add Phase 4 features and does not change the product code. Research files are frozen. The final implementation waits for the operator's choice.

## Method

The current app was driven through `nsh test --target macos` with a fresh isolated data directory, real network pages (`https://example.com/` and `https://en.wikipedia.org/wiki/WebKit`), and a real Vault built by Capture, Ingest, Chat filing, and Note editing. The drive is `.agents/skills/verify-arcnote/drive/sidebar-research.test.tsx`. It produced 21 screenshots in `design/screenshots/sidebar-research/`, `browser-state.json`, the Vault copy, and `run.log`.

Restart restore used a development session launched with an isolated home directory seeded from the saved `browser-state.json` and Vault. The attach drive is `.agents/skills/verify-arcnote/drive/sidebar-restart.test.tsx`. It produced `22-restart-restore.png` and `23-restart-research.png`. This is the development host, not the packaged `.app` and not the user's real data directory.

The prototype is a real NSH app at `design/prototypes/sidebar/Prototype.tsx`. It has four variants on the same content: Current (the stacked sidebar), A Pages menu, B Library tab, and C Command-first. It also has controls for the Space switcher, brand, and density. The prototype drive is `.agents/skills/verify-arcnote/drive/sidebar-prototype.test.tsx`. The preference measurement drive is `.agents/skills/verify-arcnote/drive/sidebar-preferences.test.tsx`. Screenshots are in `design/screenshots/sidebar-prototype/`.

No independent target users were available. The walkthrough is a scripted designer walkthrough, not user testing. The task script is `design/prototypes/sidebar/task-script.txt`. The observation template is `design/prototypes/sidebar/observation-template.tsv`. No participant rows were invented.

## Current behavior

### Scene and operations

The research scene had two Spaces, four tabs in Work (two Web pages, one Chat thread, one Note), a Wiki with ingested pages, a saved Split, Lint issues, a Graph, and a captured source. The drive recorded these operations.

| Operation | Observed behavior | Evidence |
|---|---|---|
| Browse | Two Web tabs loaded real pages. The second tab title changed to `WebKit - Wikipedia` and both pages entered Recents. | `01-start.png`, `02-second-web.png` |
| Capture | Toolbar Capture wrote a raw Markdown source and showed the `CAPTURED` row with the file name. | `03-captured.png`, `vault/raw/` |
| Ingest | Sources pane planned an ingest, confirm wrote Wiki pages, and the sidebar Wiki list grew. | `04-ingest-plan.png`, `05-ingested.png` |
| Chat file answer | New Chat tab asked a cited question. File to Wiki created a new Wiki page. Chat has no archive or delete action. | `07-chat-answer.png`, `08-chat-filed.png` |
| Note edit | New Note opened a Note tab. Title and body saved, and Read mode showed the body. The tab title stayed `New note` while the Notes list showed `Field notes`. | `09-note.png`, `browser-state.json` |
| Wiki search | No Wiki search UI exists. The command palette query `wiki` showed only matching open tabs and history. `runSearch` and `searchHits` have no UI caller. | `16-palette-wiki.png`, `src/wiki/vaultStore.ts` |
| Lint | Sidebar Lint ran `runLint()` and opened a Lint pane with three issues. The count was derived from `lintItems`. | `12-lint.png` |
| Graph | Sidebar Graph opened the Graph pane. | `13-graph.png` |
| Split save and restore | Save Split stored the current Split. Adding a pane changed the current Split to three panes. Opening the saved Split restored two panes and put the three-pane Split into the saved slot. | `10-split-three-panes.png`, `11-split-restored.png`, `browser-state.json` |
| Tab archive and restore | Archive set `archivedAt` and the row showed `archived`. Restore cleared it. Archived tabs stay in the list and can still be selected. | `14-archived.png`, `15-restored-tab.png` |
| Space switch | New Space `Research` switched the active Space. The Vault tree stayed on Work. Creating a Note in Research wrote `notes/new-note.md` into Work's Vault and overwrote Work's note content. | `17-space-research.png`, `18-back-work.png`, restart evidence |
| Settings and theme | Settings opened an LLM and Vault dialog. Theme System, Light, and Dark sat in the sidebar footer. | `19-settings.png`, `20-dark.png` |
| Restart restore | Work restored four tabs, the saved Split, and the pane layout. Research restored two tabs. The active Space persisted. The theme persisted through app storage. Downloads, the Captured row, and sidebar width did not persist. | `22-restart-restore.png`, `23-restart-research.png` |
| Minimum window | The 720 × 480 window kept the sidebar and workspace visible. | `21-min-window.png` |

One in-session anomaly was not isolated. After pressing the Lint row showed three issues, a later command-palette step showed the sidebar Lint count at 0. After restart the Lint pane showed 0 issues. Lint items are recomputed on refresh and are not stored in `browser-state.json`. The trigger for the in-session drop was not traced.

The run log, `browser-state.json`, restart state, and Vault copy are kept beside the screenshots in `design/screenshots/sidebar-research/` so the evidence survives a clone.

### Tab, Space, Split, and Pane model

`BrowserState` holds `activeSpaceId`, `spaces`, and `history`. A `Space` holds `tabs`, `activeTabId`, one current `split`, `savedSplits`, `contextChips`, `chatThreads`, `chat`, `activeChatId`, `tabGroups`, and an optional `vaultPath`. A `Split` holds `id`, `name`, `theme`, `layout`, and one to four `Pane` entries. A `Pane` has `kind`, `target`, and `state`. A `Tab` has `content` (`web`, `note`, or `chat`), `groupId`, `pinned`, `splitId`, `paneId`, and optional `archivedAt`.

The relations observed in the code and the saved state are:

- Pane 0 is the active pane (`activePane(space)`). It shows the active Tab's content. Selecting a Tab syncs pane 0 to that Tab's kind and target.
- Other panes are independent. They can be Web, Chat, Note, Wiki, Sources, Lint, or Graph. They have no Tab entry. `addKindPane` appends a pane without creating a Tab.
- `commandPane` is session-only. It follows the last clicked or focused pane for toolbar commands. Selecting a sidebar Tab resets it to pane 0.
- `Tab.paneId` and `Tab.splitId` are rewritten when a Tab activates. Background tabs keep their content metadata, not a live pane.
- A Space has one current Split and a list of saved Splits. `saveSplit` copies the current Split into `savedSplits` and overwrites a saved Split with the same name. `openSplit` swaps the current Split with the saved entry. `deleteSplit` removes the saved entry. `renameSplit` renames only the current Split.
- A Split mounts at most four panes. Closing pane 0 activates the next Tab and shows it in the new pane 0. Closing another pane removes only that pane.
- Space switching changes `activeSpaceId`. It does not call `openVault()`. The Vault root and tree therefore stay on the previous Space until another Vault action refreshes them.

### Sidebar entry inventory

Classification uses page, command, history, state, or setting. The last column states the entry under the fixed direction: the persistent sidebar shows concise Tabs only, content opens as a page through a Tab, and actions live in their page. Rows marked product preference wait for the operator.

| Sidebar entry | Class | Destination and effect | Required state | Return path | Entry after simplification |
|---|---|---|---|---|---|
| `ArcNote` wordmark | State | Brand label in the header. No action. | None | None | Product preference: keep or remove. |
| Toggle sidebar | Command | Hides or shows the sidebar. | `sidebarVisible` session signal | Same button or `⌘\` | Keep one window-chrome control. |
| Space switcher row and menu | State, navigation | Shows current Space, accent dot, and tab count. Menu switches, renames, deletes, or adds a Space. | `spaces`, `activeSpaceId` | Space menu or `⌘1` to `⌘9` | Product preference: persistent row, header menu, or hidden. |
| Quick link Search | Command | Opens the command palette. | `paletteOpen` | Escape or `⌘K` | Toolbar omnibox or command palette. No sidebar block. |
| Quick link Open new tab | Command | Adds and activates a Web tab. | Tabs | Tab list, `⌘T`, toolbar Add | Tabs page action, toolbar Add, and `⌘T`. |
| Quick link New Split | Command | Adds a Web pane to the current Split. | Split pane count | Pane header or Split page | Splits page action, toolbar Add, and `⌘⇧S`. |
| Quick link Capture | Command | Captures the active Web pane into `raw/`. | Active Web pane, Vault root | Capture result and Sources | Toolbar Capture and Sources page. |
| Auto-archive | Command | Archives old inactive Web tabs. | Tabs, history, `pinned`, `archivedAt` | Tabs list | Settings page under Tabs. |
| Tab row | Page | Activates a Web, Note, Chat, or page Tab in pane 0. | `tabs`, `activeTabId`, pane 0 | Tabs list | Tabs list. |
| Archive or Restore tab | State command | Sets or clears `archivedAt`. | `Tab.archivedAt` | Same row | Direct Tabs row action. Keep one step. |
| Close tab | Command | Removes a Tab when more than one remains. | `tabs`, `activeTabId` | Tabs list | Direct Tabs row action. |
| Recents row | History | Navigates the command pane to a history URL, or opens a Web Tab from a non-Web pane. | `history`, `commandPane` | Previous Tab | Recents page opened as a Tab. Row opens a Web Tab. |
| Current Split display | State | Shows the current Split name. | `sp.split.name` | None | Splits page or workspace header. |
| Save Split | Command | Saves the current Split by name. | `split`, `savedSplits` | Splits page | Splits page action. |
| Gather context | Command | Adds the active Tab page to Split context chips. | `activeTab`, `contextChips` | Chat context bar | Splits page action. |
| Saved Split row | State, navigation | Swaps the current Split with a saved Split. | `savedSplits`, `split` | Splits page | Splits page or Library saved row opens the Split. |
| Delete Split | Command | Deletes a saved Split. | `savedSplits` | Splits page | Direct delete on the saved Split row. No submenu. |
| Rename Split | Command | Opens a dialog and renames the current Split. | `split.name` | Dialog cancel or save | Splits page action. |
| Split theme swatches | Setting | Sets `split.theme`. | `split.theme` | Splits page | Splits page setting. |
| Wiki Index | Page | Opens the Wiki pane on the Index view. | Vault wiki pages | Wiki pane tabs | Wiki page Tab. |
| Wiki Sources | Page | Opens or reuses a Sources pane. Shows source count. | `sources` | Sources pane | Sources page Tab. Captured merges here. |
| Wiki Lint | Page, command | Runs `runLint()` and opens a Lint pane. Shows issue count. | `lintItems` | Lint pane | Lint page Tab. |
| Wiki Graph | Page | Opens a Graph pane. | `wikiGraph` | Graph pane | Graph page Tab. |
| Wiki page row | Page | Loads a Wiki page and opens a Wiki pane. Shows the first six pages. | `wikiPages`, active Wiki page | Wiki pane or backlinks | Wiki page Tab. Full list lives in the Wiki page. |
| New note | Command, page | Creates a Note file and opens a Note Tab. | Vault notes, Tabs | Note Tab | Notes page action and toolbar Add. |
| Note row | Page | Loads a Note and opens or reuses its Note Tab. | `notes`, Tabs | Tabs list | Notes page row opens a Note Tab. |
| New chat | Command, page | Starts a thread and opens a Chat Tab. | `chatThreads`, Tabs | Chat Tab | Chat page action and toolbar Add. |
| Chat thread row | Page | Opens or reuses a Chat Tab. Shows the last five threads. | `chatThreads`, Tabs | Tabs list | Chat page row opens a Chat Tab. |
| Captured row | History, state | Opens or reuses a Sources pane selected to the last captured file. | `lastCapture`, `sources` | Sources pane | Sources page row and Capture result. No persistent Captured block. |
| Capture error text | State | Shows `Capture failed: ...`. | `captureError` | Next successful capture | Capture feedback in Sources page and toolbar. |
| Downloads row | State | Shows the last three downloads. Press handler is empty. Downloads live in memory. | `downloads` | None | Downloads page Tab. Row opens or selects the download. |
| Space accent swatches | Setting | Sets the Space accent token and intensity. | `space.accent`, `space.intensity` | Space menu or Settings | Settings page or Space menu. |
| Pane count text | State | Shows `N of 4 panes`. | `split.panes` | None | Toolbar or workspace header, not a sidebar block. |
| Theme switch | Setting | Sets System, Light, or Dark and stores `theme`. | `themeMode` | Settings or palette | Settings page appearance. Product preference for placement. |
| Settings row | Page, command | Opens the LLM and Vault settings dialog. | LLM settings, `vaultPath` | Dialog cancel or save | Settings page Tab. |
| Sidebar resizer | Command, state | Drags sidebar width between 200 and 360. Session only. | `sidebarWidth` | Drag handle | Keep the drag handle. |

### Semantics check

Opening is not one rule. Web tabs come from `addTab`, `addPane`, or `navigate`. Note and Chat rows call `addContentTab`, which deduplicates by kind and target and creates a Tab. Wiki, Sources, Lint, and Graph call `addKindPane`, which adds a pane and never creates a Tab. A user can therefore see a Wiki page in the workspace while the sidebar Tab list still selects an unrelated Tab.

Switching is one rule for Tab content. `activateTab` sets pane 0 to the Tab's kind and target. For Note and Chat, an existing matching pane at index above zero moves to index 0 with its layout entry. Otherwise pane 0 changes kind and target. Selecting a Web Tab replaces pane 0 content while the Note or Chat Tab stays in the list. The active Tab title can stay stale after a Note title edit or a Chat first message.

Closing, archiving, and restoring differ. Close removes a Tab and refuses the last Tab. Archive only sets `archivedAt`. The archived Tab stays selectable and can remain active. Auto-archive only touches old inactive Web tabs. Pinned exists in the model and is read by auto-archive, but no UI sets it. Tab groups exist in the model and store, but no UI renders them. Close has no undo. Restore only clears `archivedAt`.

Split saving is not a template save. `saveSplit` copies the current Split into `savedSplits`. Its comment says it starts a fresh Split, but the code leaves the current Split in place. `openSplit` swaps the current Split with the saved entry, so the saved row takes the previous current Split's name, panes, and layout. `renameSplit` changes only the current Split name.

Space switching and the Vault disagree. `switchSpace` updates `activeSpaceId` only. `openVault` runs at launch and after Settings save. In the research run, switching to Research kept Work's Wiki pages and Notes list. A new Note created in Research wrote `notes/new-note.md` into Work's Vault and overwrote the Work note. `vaultRootFor` in `src/wiki/vaultStore.ts` defines separate roots, but no Space switch calls it.

Restart restore reads `browser-state.json` through `parseState`, which drops unknown fields, lifts legacy Web tabs, and aligns pane 0 with the active Tab. The theme persists through app storage. Sidebar width, Downloads, and `lastCapture` do not persist. Lint items are recomputed on vault refresh and are not stored in `browser-state.json`.

Two sidebar entries have no destination. Downloads rows call an empty `onPress`. The Captured row depends on a session-only `lastCapture` signal, so it disappears after restart even when the raw file exists.

Wiki search and Chat archive do not exist in the current UI. `runSearch` and `searchHits` are defined in `src/wiki/vaultStore.ts` and never called. The command palette searches commands, open tabs, Spaces, and history. The omnibox runs a DuckDuckGo search for plain text. Chat threads have no archive or delete action. File to Wiki is the only archival path.

## Experiment

### Testable schemes and product preferences

Three schemes were built as real NSH interactive variants on one content set:

- **A. Pages menu.** One Pages control in the sidebar header opens one flat menu of pages. Choosing a page opens it as a Tab. No Library Tab. Actions live inside pages.
- **B. Library tab.** The Tabs list keeps one pinned Library Tab. The Library page lists Wiki, Notes, Chat, Splits, Recents, Captured, Downloads, and Settings sections. Rows open page Tabs. Delete Split sits directly on the saved Split row.
- **C. Command-first.** The sidebar keeps Tabs plus one Search control that opens the command palette. `⌘K` also opens it. Page names, Wiki pages, Notes, Chats, Spaces, themes, and actions are commands. No Pages menu and no Library Tab.

The prototype also has a Current variant with the stacked sidebar on the same content. The product preferences were measured separately with prototype controls for the Space switcher row or header menu, brand on or off, and standard or compact density.

### Hypotheses, tasks, metrics, and failure conditions

The plan was written before the prototype run. Hypotheses:

- **H1.** For pointer users, A completes page-opening tasks with fewer first-click errors and shorter time than C, and with fewer clicks than B for direct page opens. Failure: most participants fail a task, or delete Split needs more than two clicks in A or B.
- **H2.** B gives the highest state awareness because Library names every section and page, at the cost of one more click for direct page opens. Failure: participants cannot name the current Tab or Pane after a task in B.
- **H3.** C has the lowest discoverability. Failure: no difference across five participants leaves H3 unproven.
- **H4.** Delete Split stays one click from the saved Split row in Current, A, and B. Failure: any scheme adds a submenu before Delete Split.

Tasks T1 to T9:

1. Open the Wiki page `Reserved Documentation Domains`.
2. Open Sources and find the captured source `Example Domain`.
3. Open Splits and delete the saved Split `Reading`.
4. Open the Note `Field notes`, add one line, and save it.
5. Start a new Chat and send one message.
6. Switch appearance to Dark. Use Settings when appearance lives there.
7. Open Recents and go to `WebKit - Wikipedia`.
8. Open Downloads and find `webkit-notes.pdf`.
9. Switch to the `Research` Space, open its Wiki page list, and return to `Work`.

Metrics per task: first click correct, completion, misclicks, backtracks, completion time, state awareness for Space, Tab, and Pane, clicks, and notes. Failure conditions: a task needs observer help, the wrong page opens, the wrong Split is deleted, Delete Split is buried, the participant names the wrong Space, Tab, or Pane twice, or fewer than two Tabs show at 720 × 480 without scrolling. The full procedure and template are in the task script and observation template.

### Designer walkthrough results

All tasks completed in every prototype variant. The table lists pointer presses counted by the drive around each `app.press` call. Keyboard typing and clearing are not counted. The run log keeps automation milliseconds, which include fixed waits and screenshot capture. They are not human time and were not used for the recommendation.

The prototype needed four failed drive runs before this walkthrough passed. The capture result card first covered top-right page buttons; it is now hidden at start and shown only after Capture. The command palette first rendered as an absolute overlay and did not receive presses in the NSH test tree; it now renders inline above the workspace. The command list first showed 16 rows; the cap was removed. The drive types a query to filter the C command list. The measured C is this inline filtered palette, not an overlay with a fixed short list.

| Task | Current | A Pages | B Library | C Command |
|---|---|---|---|---|
| T1 Wiki page | 1 | 3 | 2 | 2 |
| T2 Sources | 1 | 2 | 2 | 2 |
| T3 Delete Split | 1 | 3 | 2 | 3 |
| T4 Note edit and save | 2 | 4 | 3 | 3 |
| T5 New Chat and send | 2 | 4 | 3 | 3 |
| T6 Appearance Dark | 1 | 3 | 3 | 2 |
| T7 Recents to WebKit | 1 | 3 | 2 | 3 |
| T8 Downloads | 1 | 2 | 2 | 2 |
| T9 Space switch and Wiki | 5 | 6 | 6 | 6 |
| Total | 15 | 30 | 25 | 26 |

Current T8 is marked complete only because `webkit-notes.pdf` is visible in the sidebar Downloads block. The block has no page and its row press is a no-op, counted as one click. Current T6 uses the footer Theme Dark control in one click. Current total clicks are lower than every candidate because the stacked sidebar gives direct one-click rows. B has the lowest total among the three candidates. B is equal or lower than A on every task and lower on T1, T3, T4, T5, and T7. B is lower than C on T3 and T7, equal on T1, T2, T4, T5, T8, and T9, and higher on T6. A is not faster than B on T6; both take three presses. H1's click prediction was not supported: A did not beat B on clicks. H4 held: Delete Split was one press from the saved Split row in Current, A, and B.

The designer walkthrough did not measure first-click errors, misclicks, backtracks, or state awareness as a user would. Those cells remain empty until the task script runs with independent participants.

### Preference measurements

| Prototype setting | Sidebar width | Header height | Row height | First Tab y | Sidebar scroll height |
|---|---|---|---|---|---|
| Standard, brand on, Space row | 220 | 36 | 32 | 141 | 746 |
| Compact, brand on, Space row | 200 | 36 | 28 | 141 | 746 |
| Compact, brand off, Space row | 200 | 36 | 28 | 141 | 746 |
| Compact, brand off, Space header menu | 200 | 36 | 28 | 101 | 746 |
| Compact, brand off, Space header menu, 720 × 480 | 200 | 36 | 28 | 101 | 406 |

Hiding the brand removed the wordmark and saved no vertical space while the 36px header stayed. Compact density reduced the sidebar from 220 to 200 and rows from 32 to 28. Moving the Space switcher from a row to a header menu saved 40px above the Tabs list. The Space name stayed visible on the header button, but the tab count and the separate row disappeared.

### Recommendation

Recommend **B Library tab** as the entry model, pending user validation. The recommendation comes from the walkthrough records: B completed all nine tasks with the lowest candidate click total (25), equal or fewer clicks than A on every task, lower counts than A on T1, T3, T4, T5, and T7, lower counts than C on T3 and T7, and a direct Delete Split action on the saved Split row. A and B tie at three presses for T6. C is one press faster on T6 and ties B on six tasks, but it depends on command recall or typing, and its command list does not show page structure. B keeps the persistent sidebar to Tabs only because Library is itself a pinned Tab, and every displaced section opens a page Tab with actions inside that page.

This recommendation is provisional. Independent target users have not been tested, so first-click correctness, misclick rate, backtracking, human completion time, and state awareness remain unverified. If the operator values appearance changes or Settings more than the task mix here, C is faster for appearance. If the audience is keyboard-first, C stays viable. B's lead over A also depends on the prototype's Library layout, which lists pages two levels deep while A's Pages menu lists sections one level deep.

### Product decisions needed

1. **Space switcher as a persistent exception.** Options: keep the current row (always shows Space name, accent dot, and tab count, costs 36px plus margin); move it to a header menu (measured saving of 40px above Tabs, keeps the name on the button, drops the tab count and the row); hide it behind a menu or command (smallest persistent content, adds a step and hides the current Space). Question: which option should the final sidebar use?
2. **Brand and default density.** Options: keep the ArcNote wordmark; remove it (less noise, no vertical saving while the 36px header remains unless the header merges into the title bar); default standard density (220px sidebar, 32px rows) or compact density (200px, 28px rows). Question: keep or remove the wordmark, and which density is the default?
3. **Extra click tradeoff.** Current stacked sidebar used 15 scripted clicks across T1 to T9. The recommended B used 25. Options: accept the extra clicks for a smaller persistent sidebar; or keep a compact persistent utility entry such as a Library row or a short utility rail to cut clicks. Question: is the extra click acceptable, or should a persistent utility entry stay?
4. **Page mapping confirmation.** The fixed direction maps Captured into Sources, appearance into Settings, and Recents, Downloads, Splits, Wiki, Notes, and Chat into pages opened as Tabs. Delete Split stays direct. Question: confirm this mapping or name any section that should remain a separate entry.

## Still unverified

- Independent target-user testing with about five participants was not run. First-click correctness, misclicks, backtracks, human completion time, and Space, Tab, and Pane state awareness are unverified. The prototype, task script, and observation template are ready to repeat the test.
- The final navigation model is not implemented. `docs/ROADMAP.md`, `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, and `design/THEME.md` are not updated for the chosen model because the operator's choice comes first.
- The research scene ran on the development host through `nsh test --target macos`, not the packaged `.app` and not the real data directory. Restart restore ran on a development session with an isolated home directory.
- VoiceOver, focus order of the final model, real trackpad Space swipes, and a real file download were not exercised in this run.
- The prototype uses seeded content and mock pages instead of a live WebView and LLM. It measures navigation structure only.

## References

- Current research scene: `.agents/skills/verify-arcnote/drive/sidebar-research.test.tsx`
- Restart attach drive: `.agents/skills/verify-arcnote/drive/sidebar-restart.test.tsx`
- Prototype: `design/prototypes/sidebar/Prototype.tsx`
- Prototype drive: `.agents/skills/verify-arcnote/drive/sidebar-prototype.test.tsx`
- Preference drive: `.agents/skills/verify-arcnote/drive/sidebar-preferences.test.tsx`
- Task script: `design/prototypes/sidebar/task-script.txt`
- Observation template: `design/prototypes/sidebar/observation-template.tsv`
- Research screenshots: `design/screenshots/sidebar-research/`
- Prototype screenshots: `design/screenshots/sidebar-prototype/`
- Research evidence: `design/screenshots/sidebar-research/run.log`, `design/screenshots/sidebar-research/browser-state.json`, `design/screenshots/sidebar-research/restart/`, `design/screenshots/sidebar-research/vault.tar.gz`
- Prototype evidence: `design/screenshots/sidebar-prototype/run.log`, `design/screenshots/sidebar-prototype/designer-walkthrough.tsv`, `design/screenshots/sidebar-prototype/preference-run.log`
- Product: `docs/PRODUCT.md`
- Architecture: `docs/ARCHITECTURE.md`
- Roadmap: `docs/ROADMAP.md`
- Theme: `design/THEME.md`
