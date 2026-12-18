# ArcNote roadmap

Chinese version: [ROADMAP_zh.md](ROADMAP_zh.md)

Status date: 2026-12-18.

Concept confirmation is complete. Phase 0 is done: the risk spike passed, milestones M1 through M6 are implemented, the packaged macOS app runs the browser shell, and the Finishing checklist gaps were fixed. Phase 1 and Phase 2 are done: the Vault core, ingest, cited Chat, Lint, Notes, Wiki Graph and the Dia-style workspace are verified in the macOS app.

## 1. Status

| Stage | Scope | Status | Entry criteria | Exit criteria |
|---|---|---|---|---|
| Concept | Product concept, stack, UI and UX, Dia theme, NSH ecosystem scan | Done | None | Docs reviewed, theme verified in the Customize page, scope confirmed |
| Phase 0 | Browser shell, first demo | Done | Concept confirmed. Every spike gate has a recorded result | Packaged macOS app runs the browser shell. No LLM, Wiki, Chat, or Notes |
| Phase 1 | LLM Wiki core | Done | Phase 0 exit | Ingest, Wiki pages, cited Chat, Lint, Git, and Notes verified |
| Phase 2 | Dia-style workspace | Done | Phase 1 exit | Chat and Note panes in Splits, Wiki Graph |
| Phase 3 | Unified sidebar tabs, deepened Tabs-only sidebar, Space gestures, and UI/UX refinement | Done | Phase 2 exit | Tabs-only sidebar with top Space switcher, page Tabs, default Home, sidebar Space swipes, and core-loop UX verification |
| Phase 4 | Agent, connectors, and automation | Not started | Phase 3 exit | Autopilot, connectors, Daily Brief, Routines, Deck, Windows |

## 2. Phase 0: browser shell (first demo)

Goal: a macOS app that looks and behaves like Dia's browser shell and opens real web pages through NSH WebView.

Phase 0 runs as a risk spike followed by milestones. Each milestone ends in a running app and a Light and Dark screenshot. Do not start a milestone until the previous exit passes.

### 0.0 Technical risk spike (blocking)

The largest Phase 0 risks are in WebView, not in the component library. Each item has a gate. A failed gate changes the plan, so record every result in the decision log before M1.

- [x] Target sites for R3 and R4 (D12, updated by D15): GitHub, Wikipedia, MDN, arXiv, Hacker News, a Substack post, a public Notion page, Bluesky, W3Schools HTML Video, and Ruan Yifeng's blog. They cover static docs, long articles, single-page apps, and video pages. No site requires a login.
- [x] R1 Multiple WebViews. Mount 1, 2, and 4 WebViews in one macOS window. Record resident memory for each count. Gate: scrolling stays smooth with 4 WebViews. The numbers set the per-Split WebView limit. Result: 183, 236, and 305 MB total (host 112 to 116 MB plus WebKit WebContent processes 75.8, 127.3, and 199.0 MB); four scrolling WebViews held 60 fps. The per-Split WebView limit is 4.
- [x] R2 Overlays. Open an NSH popover, a dialog, and the command palette over a WebView on macOS. Gate: all three draw above the web content and take keyboard focus. Result: all three draw above the WebView. Dialog and command palette take keyboard focus. Popover input focus over a WebView needs `onOpen` plus `autoFocus`; see the risk table.
- [x] R3 Page extraction. Run `WebView.evaluate` on every target site and extract the title, URL, and body text. Gate: the body text is usable on at least 8 of 10 sites. Record each failure. Result: `evaluate` is blocked by page CSP on GitHub, MDN, and Hacker News. `injectedJavaScript` plus `postMessage` extracts title, URL, and body on 8 of 10 sites. Failures: Notion's public page renders its body on a canvas and yields no text; Bluesky is a single-page app whose text is thin. Capture uses the injected script.
- [x] R4 Site compatibility. Use each target site in WebKit. Gate: the failing sites are listed in the risk table. Result: all 10 sites load and are usable in WebKit without signing in. Notion renders its body on a canvas and Bluesky is a single-page app with thin text; both are listed in the risk table.
- [x] R5 UI library. Build the title bar, sidebar, tabs, split pane, and command palette with nsh-longbridge and with shadcn-nsh, in Dia Light and Dark. Compare visual match, theme port effort, API stability, and open issues. Gate: one library is chosen and recorded as D6. Result: shadcn-nsh chosen. It ships TitleBar, DockArea, SplitView, Command, Dialog, and a token theme contract. nsh-longbridge has no TitleBar, DockArea, or SplitView.
- [x] When R5 changes the library, update `docs/ARCHITECTURE.md` and `design/THEME.md`.

Exit: every gate has a recorded result. If R1, R2, or R3 fails, revise Phase 0 scope before M1.

### M1. One window, one page

- [x] Write the Phase 0 state shapes and persistence format for Tab, Space, Split, and Pane in `docs/ARCHITECTURE.md`. Pane `kind` holds `web` only in Phase 0 and leaves room for later kinds.
- [x] Create the NSH mixed project with `nsh init`. Keep the generated manifest and entry wiring.
- [x] Pin NSH 0.9.0 with `.nsh_version`. nshvm is not installed on this machine; the CLI is nsh 0.9.0.
- [x] Add nsh-icon, nsh-icon-lucide, nsh-directories, nsh-browsers, and the library chosen in R5.
- [x] Set `nsh.json` `"theme"` to `theme.json`, compiled from `design/THEME.md` colors for shadcn-nsh. Keep app chrome tokens in `src/ui/tokens.ts`.
- [x] Custom title bar with macOS traffic lights at the top of the sidebar.
- [x] Full-height sidebar, 220px by default, resizable from 200px to 360px. Gradient in Light, flat charcoal in Dark.
- [x] Toolbar, 52px high, dark in Light and Dark, with back, forward, reload, address bar, and `+ Add`.
- [x] One WebView opens a typed URL.

Exit: `nsh check` and `nsh test` pass. The app opens a URL. Light and Dark match `design/THEME.md`, and the sidebar and toolbar drag the window.

### M2. Tabs, omnibox, and history

- [x] Tab model from M1. One active WebView per active pane. Background tabs keep URL, title, favicon, and history.
- [x] New tab, close tab, reorder tabs, switch tabs.
- [x] `onNavigationStateChange` updates title, URL, loading, and back and forward state.
- [x] Back, forward, reload, stop loading, and error page.
- [x] Downloads through `onDownload`.
- [x] Omnibox. Unfocused it shows domain and title. Focused it accepts a URL or a search query. Suggestions come from history and open tabs.
- [x] History stored locally.

Exit: open three sites, switch tabs, go back and forward, reload, download a file, search from the omnibox by keyboard, and restore history after restart.

### M3. Spaces

- [x] Create, rename, delete, and switch Spaces.
- [x] Each Space keeps its own tabs, Split layout, and accent color.
- [x] Accent color changes `+ Add` and the Space dot through app tokens. Intensity is stored but not yet applied to every surface.
- [x] `⌘1` to `⌘9` switch Spaces.
- [x] Spaces do not isolate sign-in state in v1. Shown in the Space switcher.

Exit: two Spaces keep separate tabs and themes, and switching does not lose tab state.

### M4. Split web panes

- [x] Split workspace with web panes.
- [x] Add menu with Webpage as the first item.
- [x] Drag pane edges to resize, minimize panes, and close panes.
- [x] Split layout saved locally and restored on restart.
- [x] Enforce the WebView limit from R1 (4 per Split). Background tabs unmount their WebView.

Exit: create a two-pane Split, resize it, restart the app, and see the same layout.

### M5. Command palette, shortcuts, and packaging

- [x] `⌘K` command palette with open tab, switch Space, new tab, new Split, and toggle sidebar.
- [x] Shortcuts: `⌘T`, `⌘W`, `⌘L`, `⌘K`, `⌘\`, `⌘1` to `⌘9`, `⌘[`, `⌘]`.
- [x] Every icon-only control has an `accessibilityLabel`.
- [x] `nsh package --target macos` builds an app bundle. It launches and writes `browser-state.json` to its data directory.
- [x] Run the NSH Design Guides Finishing checklist on Light and Dark in the packaged app. Fixed the three gaps: sidebar rows have a hover wash, the theme switch is a System / Light / Dark control, and the Space accent dots have a focus ring.

Exit: the packaged app runs M1 to M4, all shortcuts work, and the checklist passes or the gaps are listed.

### M6. Capture without an LLM

- [x] Capture the current page to a `raw/` folder as Markdown, with URL, title, and capture time in frontmatter. Use the extraction from R3. The file is written to `<data dir>/vault/raw/`.
- [x] No LLM, no index, and no Wiki pages.

Exit: capture three pages and open the files in Obsidian.

### Phase 0 out of scope

- LLM, Wiki, Chat, Notes, Graph, Sources, Git, and every Vault folder except the M6 `raw/` folder.
- Chrome extensions, Chromium engine, cloud sync, Windows, mobile.
- Notion-style block editor.

## 3. Phase 1: LLM Wiki core

Goal: browsing and chat compile into a persistent Markdown Wiki that the LLM maintains.

- [x] 1.1 Vault structure: `AGENTS.md`, `index.md`, `log.md`, `raw/`, `wiki/`, `notes/`, `assets/`.
- [x] 1.2 Rust core: Markdown and frontmatter parsing, wikilinks, backlinks, link graph, full-text search, Git commit and rollback.
- [x] 1.3 Capture: extend the M6 capture with selections and Source metadata. `raw/` is append-only.
- [x] 1.4 Ingest: LLM reads Schema, index, and related pages, writes summary and entity pages, updates index and log, creates a Git commit.
- [x] 1.5 Wiki views: page, properties, backlinks, source list, `index.md`, `log.md`, change history.
- [x] 1.6 Chat pane: context chips, answers with citations, citation preview, File to Wiki.
- [x] 1.7 Lint view: contradictions, stale claims, orphans, missing pages, missing links, gaps. One-click fixes.
- [x] 1.8 Note editor: Write and Read modes, wikilink completion, frontmatter properties.
- [x] 1.9 nsh-secure-storage for LLM API keys. Provider interface for OpenAI-compatible APIs, Anthropic, and Ollama.
- [x] 1.10 Open the Vault in Obsidian and verify Markdown, wikilinks, frontmatter, and assets.
- [x] 1.11 Boundary tests: path allowlist, raw immutability, citation validation, rollback.

Exit: ingest a page, see Wiki pages and a Git commit, ask a cited question, file the answer, run Lint, edit a Note, and open the Vault in Obsidian.

## 4. Phase 2: Dia-style workspace

Goal: the Split workspace carries the core loop of browse, ingest, and ask, and the Wiki gets a graph view.

- [x] 2.1 Chat and Note panes inside Splits.
- [x] 2.2 Named Splits, Split themes, remembered layouts, context gathering and context chips.
- [x] 2.3 Note and Chat read and write each other with patch preview and undo.
- [x] 2.4 Nested tab groups, auto-archive, Peek previews.
- [x] 2.5 Wiki Graph with nsh-graph.
- [x] 2.6 Optional nsh-gpu-lexer, nsh-fonts, and nsh-thinking-orbs. Evaluated, not added (D19).

Exit: browse, ingest, ask, and edit a Note inside one Split, then find the result in the Wiki Graph.

## 5. Phase 3: UI/UX refinement

Goal: make the Phase 2 core loop easier to understand and operate. Put Web, Note, and Agent conversation tabs in the sidebar. Add Dia's sidebar Space gesture and apply one visual and interaction system before adding automation capabilities.

- [x] 3.1 Audit browsing, capture, ingest, Chat, filing, and Note editing in the packaged macOS app. Record each usability, visual, and accessibility gap with a screenshot.
- [x] 3.2 Extend the sidebar Tab model to represent Web pages, Markdown Notes, and Agent conversations through the existing Chat pane. Selecting a tab opens its content in the Split workspace. Remove the tab strip above Web panes.
- [x] 3.3 When the pointer hovers over the sidebar, horizontal two-finger trackpad swipes switch to the previous or next Space, matching Dia. Do not switch Spaces when the pointer is over Web content or another pane.
- [x] 3.4 Clarify navigation, pane context, primary actions, and result locations across Browser, Chat, Notes, Wiki, Lint, and Graph.
- [x] 3.5 Apply `design/THEME.md` and the NSH Design Guides to layout, spacing, typography, color, icons, and component variants. Remove one-off styles that duplicate tokens or components.
- [x] 3.6 Complete loading, empty, error, success, disabled, hover, focus, confirmation, and undo states for the core loop.
- [x] 3.7 Refine motion for tabs, Spaces, Splits, panes, and overlays. Check reduced-motion behavior.
- [x] 3.8 Verify keyboard navigation, focus order, accessibility labels, contrast, and readable layouts in resized windows.
- [x] 3.9 Use the `verify-arcnote` skill to verify the packaged app in Light and Dark. Cover every sidebar tab type, the removed Web tab strip, and sidebar Space swipes. Record screenshots of the core loop and fix or defer every remaining gap.
- [x] 3.10 Deepen the sidebar. Keep the top row to the sidebar toggle and Space name only, show Tabs as the only persistent content, open displaced sections as page Tabs, add the default Home page, keep Delete Split direct, and use one gradient per Space.
- [x] 3.11 Verify the deepened sidebar on macOS in Light, Dark, reduced motion, 720 × 480, and sidebar minimum width. Cover Home, Library, page Tabs without splits, capture, ingest, Chat filing, Note edit, Wiki, Lint, Graph, Splits, Recents, Downloads, Settings, tab archive and restore, Space switching, and restart restore.
- [x] 3.12 Capture a deterministic pre-refactor baseline in real macOS windows. Cover empty, typical, and extreme fixtures, every Page and overlay, Light and Dark, 1440 × 900, 1024 × 768, 720 × 480, sidebar 200 and 360px, reduced motion, pointer and keyboard tasks, and frame and memory samples.
- [x] 3.13 Rebuild the semantic tokens, shared scales and component layer, every Page, overlays, narrow and long-content states, focus order, keyboard save, and the extreme Space switcher. Keep NSH 0.9.0 and add no Phase 4 feature.
- [x] 3.14 Compare switchable NSH variants on identical tasks, then capture the final matrix, core loops, accessibility, contrast, frame, memory, WebView counts, and independent blind visual review. Synchronize the evidence, docs, and ROADMAP decisions.
- [x] 3.15 Apply the operator's aesthetic choices: retain Space gradients and Source domain/time, and mount tab actions only on row hover or keyboard focus-within. Prove pointer, keyboard, reduced-motion, and existing core-loop behavior.

Closing proof: `phase3-exit.test.tsx` passed the core loop in Light and Dark, including keyboard-only capture, ingest, Chat filing, and Note editing. It covers all three sidebar tab types, the removed Web tab strip, active-pane navigation and capture, the Captured row, and the 720 × 480 window. Screenshots are in `design/screenshots/phase3/exit/`. The required Wiki, Chat capture, sidebar tab, pane, and shell drives also passed. The updated TLA+ model checked 8,128,512 states without breaking `ActiveTabMatchesPane`, `StateShape`, or `NoDeadlock`.

Sidebar deepening proof: `sidebar-navigation.test.tsx` passed the Light core loop and the Dark reduced-motion 720 × 480 run. It covers the top Space name next to the toggle, per-Space gradients, Tabs-only sidebar, Home prompt and quick actions, Library page, page Tabs that keep one pane, direct Delete Split, capture, ingest, cited Chat filing, Note edit and title sync, Wiki, Lint, Graph, Recents, Downloads, Settings, tab archive and restore, and explicit New Split. Screenshots and logs are in `design/screenshots/sidebar-navigation/`. A separate Space Vault regression drive covers stale page state and deletion of the first Space. The updated TLA+ model checked 28,570,112 states without breaking `ActiveTabMatchesPane`, `StateShape`, or `NoDeadlock`.

UI refactor proof: `design/metrics/ui-refactor/after/report.md` records zero final failures across the full matrix, pointer and keyboard loops, accessibility, FPS, and variants. The before and after comparison and reproducible commands are in `docs/research/ui-refactor-2026-12.md`. Twenty standalone existing proof files pass. The independent blind visual review is in `design/metrics/ui-refactor/blind-review.md`. Target-user SEQ or SUS was not collected, two attach-only restart files remain skipped, and the frame evidence does not prove zero dropped frames.

Preference proof: `ui-preferences.test.tsx` passes 4 of 4 tests for rest, hover, keyboard focus, and reduced motion. `sidebar-research.test.tsx` completes Archive and Restore, and controlled old/new benchmarks show no measurable performance difference. Evidence and tradeoffs are in `docs/research/ui-preferences-2026-12.md` and `design/metrics/ui-refactor/benchmark/README.md`.

Audit closure: P3-03, P3-09, and P3-44 are fixed. The other rows were fixed by the preceding Phase 3 PRs, except P3-05 and P3-26, which 3.2 superseded. P3-32's empty Pinned section is removed. No audit row remains without a fix or a superseding design.

Evidence limits: `nsh test --target macos` drives the packaged-app-equivalent development host with fresh data directories. The packaged `.app` was not driven against the real data directory. `nsh/test` cannot inject a trackpad wheel event, so the sidebar swipe has unit and handler coverage but still needs the manual check in `.agents/skills/verify-arcnote/features/spaces.md`. VoiceOver was not run. The Note body now exposes a textbox role and passed editing and saving. The command palette search input still lacks a textbox role in the `nsh/test` tree. Its keyboard path passes, and screen-reader confirmation waits for the NSH component fix.

Exit: sidebar tabs open the correct Web, Note, or Agent content. Web panes show no tab strip. Horizontal sidebar swipes switch Spaces only while the pointer hovers over the sidebar. The packaged macOS app completes the Phase 2 core loop in Light and Dark, including keyboard-only navigation. No known issue blocks the core loop. Remaining non-blocking gaps have a recorded reason to defer. Light and Dark screenshots verify the result.

## 6. Phase 4: agent, connectors, and automation

Goal: ArcNote acts on the web, connects to external sources, and runs work on a schedule.

- [ ] 4.1 Autopilot: click, fill forms, and navigate in WebView with confirmation before actions.
- [ ] 4.2 Live sources: GitHub, Notion, Linear, and other source changes enter the inbox.
- [ ] 4.3 nsh-oauth2 connectors.
- [ ] 4.4 Daily Brief: Wiki changes, pending sources, Lint issues, recent tabs and Splits.
- [ ] 4.5 Routines: scheduled Ingest and scheduled Lint.
- [ ] 4.6 Deck generation from Wiki pages.
- [ ] 4.7 Mobile and Windows.
- [ ] 4.8 Optional nsh-biometrics app lock and a2ui-nsh experiments.

Exit: Autopilot completes a confirmed task, a connector brings changes into the inbox, a Routine runs Lint on schedule, and a Deck is generated from Wiki pages.

## 7. Risks

| Risk | Impact | Response |
|---|---|---|
| NSH WebView is WebKit, not Chromium | Some sites behave differently. Chrome extensions cannot be installed | Spike R4 tested the target sites: all load without login. Evaluate a native Chromium component later |
| NSH content may not draw over WebView on macOS | Menus, dialogs, and the command palette are hidden behind pages | Spike R2 passed: overlays draw above the WebView. A popover input over a WebView loses focus on macOS unless it is focused in `onOpen` |
| Page extraction is unreliable | Capture and Ingest get poor input | Spike R3: `WebView.evaluate` is blocked by page CSP on GitHub, MDN, and Hacker News. Use `injectedJavaScript` plus `postMessage`. Notion public pages render their body on a canvas; Bluesky is a thin single-page app |
| Multiple WebViews use memory | Many tabs and multi-pane Splits slow down | Spike R1 measured 183, 236, and 305 MB for 1, 2, and 4 WebViews and held 60 fps at 4. The per-Split limit is 4. Suspend background tabs |
| WebView website data is shared | Spaces cannot isolate sign-in state | v1 defines a Space as organization, Wiki, and theme. Private windows use incognito. Isolated sign-in waits for an NSH data store API or a native component |
| WebView2 child window covers NSH content on Windows | Menus and dialogs are covered by web content | macOS first. On Windows, switch to native popups or a WebView2 composition approach |
| NSH 0.9 is still changing | API changes cause rework | Pin the version. Check `.nsh/types` and release notes before implementation. Keep the Rust core decoupled from UI |
| UI library coverage | nsh-longbridge lacks TitleBar, DockArea, SplitView, Editor, DiffView, and Chat components | Spike R5 chose shadcn-nsh (D6). It lacks a closable browser tab strip and a sidebar pill row; the app composes both |
| Markdown editor experience | Rich text editing is expensive | Start with Write and Read modes. Add a block editor later |
| LLM output edits the Vault | Wrong edits or paths outside the Vault | Path allowlist, patch preview, Git commit, one-click rollback, citation validation |
| LLM cost and privacy | Long pages and repeated ingests cost more | Default backend is the pi CLI (D16). Ollama stays selectable. Context budget. Show the read scope before ingest |

## 8. Decision log

| ID | Decision | Status | Notes |
|---|---|---|---|
| D1 | Product name is ArcNote | Confirmed | 2026-12-16 |
| D2 | macOS first. v1 uses NSH WebView, which is WebKit on macOS | Confirmed | 2026-12-16 |
| D3 | Light theme blue is brighter. Theme changes go through the Customize page only | Done | 2026-12-16, verified in the Customize page |
| D4 | First demo is the browser shell only. LLM Wiki comes later | Confirmed | 2026-12-16 |
| D5 | Do not add caoxing9/nsh-shadcn | Confirmed | 2026-12-16. See `docs/research/nsh-ecosystem-2026-12.md` |
| D6 | UI library: shadcn-nsh | Confirmed | 2026-12-16, decided by spike R5. shadcn-nsh has TitleBar, DockArea, SplitView, Command, Dialog, and a token theme contract; nsh-longbridge has no TitleBar, DockArea, or SplitView. See `docs/ARCHITECTURE.md` |
| D7 | First demo includes Split web panes and the Add menu Webpage item | Confirmed | 2026-12-16 |
| D8 | Note editor starts with Markdown Write and Read | Done | 2026-12-16. Shipped in 1.8 and 2.3 |
| D9 | LLM access uses BYOK plus local Ollama by default | Superseded by D16 | 2026-12-16. 1.9 shipped the API keys in nsh-secure-storage and the OpenAI-compatible, Anthropic, and Ollama providers. D16 made the pi CLI the default |
| D10 | Each Space has its own Vault folder | Done | 2026-12-16. `src/wiki/vaultStore.ts` resolves the Vault root per Space. The first Space keeps `vault/`, other Spaces use `vault/<spaceId>`, and `vaultPath` overrides both |
| D11 | Phase 0 ends with LLM-free capture to `raw/` (M6) | Confirmed | 2026-12-16. Shows the product difference in the first demo. Does not change D4 |
| D12 | Target site list for spike R3 and R4 | Confirmed | 2026-12-16. Listed in 0.0 |
| D13 | Daily Brief and Routines move from Phase 2 to Phase 4 | Confirmed | 2026-12-16. They are not on the core loop. Renumbered by D20 |
| D14 | Phase 0 starts with a WebView risk spike, then milestones M1 to M6 | Confirmed | 2026-12-16 |
| D15 | R4 target sites: replace X, YouTube, and Zhihu with Bluesky, W3Schools HTML Video, and Ruan Yifeng's blog | Confirmed | 2026-12-16. The replaced sites need a login account; the new sites load without one |
| D16 | The app LLM backend is the local pi CLI; OpenAI-compatible, Anthropic and Ollama stay as selectable providers | Confirmed | 2026-12-16. Operator named pi as the backend. API keys live in nsh-secure-storage |
| D17 | The Vault is a plain Markdown folder with Git history; the LLM writes only wiki/, notes/, index.md and log.md; raw/ is append-only | Confirmed | 2026-12-16. Enforced in ext/arcnote-core paths.rs and apply_writes |
| D18 | Title wikilinks are rewritten to [[stem|Title]] on write so Obsidian resolves them | Confirmed | 2026-12-16. Verified with the Obsidian CLI |
| D19 | nsh-gpu-lexer, nsh-fonts and nsh-thinking-orbs stay out of v1 | Confirmed | 2026-12-16. P2.6 evaluated them: built-in Editor highlighting, system fonts and static thinking text cover the current UI; a git dependency for no visible change does not earn its place |
| D20 | Insert Phase 3 for UI/UX refinement and move agent work to Phase 4 | Confirmed | 2026-12-17. The new phase refines the Phase 2 core loop before connectors and automation |
| D21 | Sidebar tabs represent Web pages, Markdown Notes, and Agent conversations. Web panes have no tab strip | Confirmed | 2026-12-17. Agent conversations use the existing Chat pane. Selecting a sidebar tab opens its content in the Split workspace |
| D22 | Horizontal two-finger trackpad swipes switch Spaces while the pointer hovers over the sidebar | Confirmed | 2026-12-17. Matches Dia. The gesture does not switch Spaces over Web content or other panes |
| D23 | Page commands follow the last clicked or focused pane, and the Captured row opens a selected source | Confirmed | 2026-12-17. Selecting a tab returns commands to pane 0, which still matches the active tab. The Captured row opens or reuses Sources and shows the full filename |
| D24 | The Space switcher sits on the top sidebar row next to the sidebar toggle and shows the Space name only. Clicking it opens the Space options box. Each Space has its own sidebar gradient | Confirmed | 2026-12-17. Operator choice. Blue, Rose, Violet, and Green gradient token pairs in `design/THEME.md` |
| D25 | Default sidebar density is standard: 220px width and 32px rows | Confirmed | 2026-12-17. Operator choice |
| D26 | The default Home page shows the centered Ask anything prompt, Add tabs or files, and Chat, Note, Wiki, and Sources quick actions | Confirmed | 2026-12-17. Operator choice. Schedule and Autopilot are Phase 4 features and stay out of Phase 3 |
| D27 | Every Tab opens as a page in pane 0 by default. Opening a page never creates a Split. Splits stay explicit through Add > New Split, `⌘⇧S`, or the Splits page | Confirmed | 2026-12-17. Operator choice. Page Tabs carry a `page` content kind and never add a pane |
| D28 | The persistent sidebar content is the concise Tabs list only. Displaced sections open as page Tabs through the pinned Library tab, Home actions, or the command palette. Delete Split stays direct on the saved Split row | Confirmed | 2026-12-17. Operator confirmed the page mapping. Quick links, Recents, Splits, Wiki, Notes, Chat, Captured, Downloads, appearance, and Settings are not sidebar blocks |
| D29 | Semantic colors, type, spacing, radius, control heights, and motion use generated tokens and shared scales. Pages compose one `src/ui/controls.tsx` layer | Confirmed | 2026-12-18. The contrast gate passes 64 pairs. The component gallery opens from Settings |
| D30 | Library uses the destination grid by default. The sections layout remains a measurable variant | Confirmed | 2026-12-18. On the same 720 × 480 typical fixture, Open Settings took 0.350s with grid and 4.244s with sections in one run |
| D31 | Standard density remains the default. Compact density is an experiment variant, not a second persisted preference | Confirmed | 2026-12-18. Compact reduced shared rows from 32px to 28px and buttons from 28px to 24px without a measurable task-time improvement |
| D32 | `⌘S` saves the active Note or Wiki page. Note save opens Read mode so focus leaves the Markdown editor | Confirmed | 2026-12-18. Keyboard-only core loops complete 9 of 9 steps in Light and Dark |
| D33 | UI regression evidence uses deterministic fixtures and fake LLM responses in real macOS windows. Phase 4 behavior stays out of scope | Confirmed | 2026-12-18. Fresh data directories, offline pages, the Page matrix, pointer and keyboard loops, accessibility, FPS, memory, and variant drives are reproducible through `scripts/ui-run.sh` |
| D34 | The command palette exposes Ingest first inbox Source and Confirm ingest plan for keyboard-only operation | Confirmed | 2026-12-18. The existing Sources and Tab paths remain. Real-provider `phase3-exit` and `wiki-loop` proofs pass in Light and Dark |
| D35 | Keep Space gradients and Source domain/time. Tab Archive, Restore, and Close actions appear only on row hover or keyboard focus-within | Confirmed | 2026-12-18. Operator choice. `ui-preferences.test.tsx` passes hover, keyboard, reduced-motion, gradient, and Source metadata checks |

## 9. Maintaining this file

- Update the status table when a phase starts or ends.
- Mark a task complete only when its exit criterion is verified on the running app or by the named command.
- Record decisions in section 8. Update `docs/ARCHITECTURE.md` when a decision changes the stack or scope.
- Keep `docs/ROADMAP_zh.md` heading for heading with this file.
- Run `scripts/check-docs.sh` before you commit.

## 10. References

- Product: `docs/PRODUCT.md`
- Architecture: `docs/ARCHITECTURE.md`
- Theme: `design/THEME.md` and `design/dia-theme.json`
- NSH ecosystem scan: `docs/research/nsh-ecosystem-2026-12.md`
- NSH directory: https://nsh.dev/directory
