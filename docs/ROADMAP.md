# ArcNote roadmap

Chinese version: [ROADMAP_zh.md](ROADMAP_zh.md)

Status date: 2026-12-16.

Concept confirmation is complete. No application code exists yet. The next step is the UI library spike, which blocks the Phase 0 scaffold.

## 1. Status

| Stage | Scope | Status | Entry criteria | Exit criteria |
|---|---|---|---|---|
| Concept | Product concept, stack, UI and UX, Dia theme, NSH ecosystem scan | Done | None | Docs reviewed, theme verified in the Customize page, scope confirmed |
| Phase 0 | Browser shell, first demo | Not started, blocked on the UI library spike | Concept confirmed. UI library chosen after the spike | macOS app runs the browser shell. No Vault, LLM, Wiki, Chat, or Notes |
| Phase 1 | LLM Wiki core | Not started | Phase 0 exit | Ingest, Wiki pages, cited Chat, Lint, Git, and Notes verified |
| Phase 2 | Dia-style workspace | Not started | Phase 1 exit | Split Chat and Note panes, Daily Brief, Routines, Wiki Graph |
| Phase 3 | Agent and connectors | Not started | Phase 2 exit | Autopilot, connectors, Deck, Windows |

## 2. Phase 0: browser shell (first demo)

Goal: a macOS app that looks and behaves like Dia's browser shell and opens real web pages through NSH WebView.

### 0.0 UI library spike (blocking)

- [ ] Build the same shell slice with nsh-longbridge and shadcn-nsh: title bar, sidebar, browser tabs, split pane, command palette, Dia Light and Dark theme.
- [ ] Compare Dia visual match, theme port effort, macOS performance, API stability, and open issues.
- [ ] Record the chosen library in the decision log in section 6 and update `docs/ARCHITECTURE.md`, `docs/ARCHITECTURE_zh.md`, `design/THEME.md`, and `design/THEME_zh.md`.

Exit: one UI library is chosen. The app uses one library, not two.

### 0.1 Project scaffold

- [ ] Create the NSH mixed project in ArcNote with `nsh init`. Keep the generated manifest and entry wiring.
- [ ] Pin NSH 0.9.0 with nshvm and `.nsh_version`.
- [ ] Add nsh-icon, nsh-icon-lucide, nsh-directories, nsh-browsers, and the chosen UI library.
- [ ] Run `nsh check` and `nsh test` with no errors.
- [ ] Run `nsh run` and see the app window.

Exit: the app starts on macOS and the check and test commands pass.

### 0.2 Theme

- [ ] Set `nsh.json` `"theme"` to `design/dia-theme.json`, the exact output from the nsh-longbridge Customize page.
- [ ] Keep app-specific chrome tokens in a separate app token module or app theme file. Do not edit `design/dia-theme.json` by hand.
- [ ] Verify Light and Dark on the running app. Change library tokens only in the Customize page and copy the new output.

Exit: Light and Dark render correctly on the running app, and the theme file matches the Customize page output.

### 0.3 Window and chrome

- [ ] Custom title bar with macOS traffic lights at the top of the sidebar.
- [ ] Full-height sidebar, 220px by default, resizable from 200px to 360px.
- [ ] Toolbar, 52px high, dark in Light and Dark, with back, forward, reload, address bar, context button, and `+ Add`.
- [ ] Space switcher in the sidebar.
- [ ] Sidebar gradient in Light and flat charcoal in Dark.

Exit: the window matches `design/THEME.md` in Light and Dark, and the sidebar and toolbar drag the window.

### 0.4 WebView tabs

- [ ] Tab model: id, url, title, favicon, loading, canGoBack, canGoForward, groupId, pinned.
- [ ] One active NSH WebView per active pane. Background tabs keep URL, title, favicon, and history.
- [ ] New tab, close tab, reorder tabs, switch tabs.
- [ ] `onNavigationStateChange` updates title, URL, loading, and back and forward state.
- [ ] Back, forward, reload, stop loading, and error page.
- [ ] Downloads through `onDownload`.
- [ ] History stored locally and shown in the sidebar or a history page.

Exit: open at least three sites, switch tabs, go back and forward, reload, download a file, and restore history after restart.

### 0.5 Omnibox

- [ ] Unfocused state shows domain and page title breadcrumb.
- [ ] Focused state accepts a URL, a search query, or a `wiki:` query placeholder.
- [ ] URL input navigates. Plain text runs the configured search engine.
- [ ] Suggestions from history and open tabs.
- [ ] `⌘L` focuses the omnibox. Escape returns to the page.

Exit: URL, search, and suggestion flows work from the keyboard.

### 0.6 Spaces

- [ ] Create, rename, delete, and switch Spaces.
- [ ] Each Space keeps its own tabs, Split layout, and accent color.
- [ ] Accent color and intensity change the sidebar and `+ Add` through app tokens.
- [ ] `⌘1` to `⌘9` switch Spaces.
- [ ] Record the WebView data sharing limit: Spaces do not isolate sign-in state in v1.

Exit: two Spaces keep separate tabs and themes, and switching does not lose tab state.

### 0.7 Split web panes

- [ ] Split workspace with web panes.
- [ ] Add menu with Webpage as the first item.
- [ ] Drag pane edges to resize, minimize panes, and close panes.
- [ ] Split layout saved locally and restored on restart.
- [ ] Limit WebViews per Split and suspend background WebViews.

Exit: create a two-pane Split, resize it, restart the app, and see the same layout.

### 0.8 Command palette and shortcuts

- [ ] `⌘K` command palette with open tab, switch Space, new tab, new Split, and toggle sidebar.
- [ ] Shortcuts: `⌘T`, `⌘W`, `⌘L`, `⌘K`, `⌘\`, `⌘1` to `⌘9`, `⌘[`, `⌘]`.
- [ ] Every icon-only control has an `accessibilityLabel`.

Exit: all shortcuts work and the command palette opens and closes from the keyboard.

### 0.9 Packaging and verification

- [ ] `nsh package --target macos` builds an app bundle.
- [ ] Open the packaged app and run the Phase 0 checklist.
- [ ] Capture Light and Dark screenshots of the running app.
- [ ] Run the NSH Design Guides Finishing checklist on Light and Dark.

Exit: the packaged macOS app runs the Phase 0 shell, and the checklist passes or the gaps are listed.

### Phase 0 out of scope

- Vault, Markdown parsing, Git, LLM, Wiki, Chat, Notes, Graph, Sources, Brief, Routines, Autopilot.
- Chrome extensions, Chromium engine, cloud sync, Windows, mobile.
- Notion-style block editor.

## 3. Phase 1: LLM Wiki core

Goal: browsing and chat compile into a persistent Markdown Wiki that the LLM maintains.

- [ ] 1.1 Vault structure: `AGENTS.md`, `index.md`, `log.md`, `raw/`, `wiki/`, `notes/`, `assets/`.
- [ ] 1.2 Rust core: Markdown and frontmatter parsing, wikilinks, backlinks, link graph, full-text search, Git commit and rollback.
- [ ] 1.3 Capture: current page and selection to `raw/` with Source metadata. `raw/` is append-only.
- [ ] 1.4 Ingest: LLM reads Schema, index, and related pages, writes summary and entity pages, updates index and log, creates a Git commit.
- [ ] 1.5 Wiki views: page, properties, backlinks, source list, `index.md`, `log.md`, change history.
- [ ] 1.6 Chat pane: context chips, answers with citations, citation preview, File to Wiki.
- [ ] 1.7 Lint view: contradictions, stale claims, orphans, missing pages, missing links, gaps. One-click fixes.
- [ ] 1.8 Note editor: Write and Read modes, wikilink completion, frontmatter properties.
- [ ] 1.9 nsh-secure-storage for LLM API keys. Provider interface for OpenAI-compatible APIs, Anthropic, and Ollama.
- [ ] 1.10 Open the Vault in Obsidian and verify Markdown, wikilinks, frontmatter, and assets.
- [ ] 1.11 Boundary tests: path allowlist, raw immutability, citation validation, rollback.

Exit: ingest a page, see Wiki pages and a Git commit, ask a cited question, file the answer, run Lint, edit a Note, and open the Vault in Obsidian.

## 4. Phase 2: Dia-style workspace

Goal: the Split workspace reaches Dia's daily-use level and the Wiki gets a graph view.

- [ ] 2.1 Chat and Note panes inside Splits.
- [ ] 2.2 Named Splits, Split themes, remembered layouts, context gathering and context chips.
- [ ] 2.3 Note and Chat read and write each other with patch preview and undo.
- [ ] 2.4 Nested tab groups, auto-archive, Peek previews.
- [ ] 2.5 Daily Brief: Wiki changes, pending sources, Lint issues, recent tabs and Splits.
- [ ] 2.6 Routines: scheduled Ingest and scheduled Lint.
- [ ] 2.7 Wiki Graph with nsh-graph.
- [ ] 2.8 Optional nsh-gpu-lexer, nsh-fonts, and nsh-thinking-orbs.

Exit: a daily workflow runs inside Splits with Wiki context, notes, brief, routines, and graph view.

## 5. Phase 3: agent and connectors

Goal: ArcNote acts on the web and connects to external sources.

- [ ] 3.1 Autopilot: click, fill forms, and navigate in WebView with confirmation before actions.
- [ ] 3.2 Live sources: GitHub, Notion, Linear, and other source changes enter the inbox.
- [ ] 3.3 nsh-oauth2 connectors.
- [ ] 3.4 Deck generation from Wiki pages.
- [ ] 3.5 Mobile and Windows.
- [ ] 3.6 Optional nsh-biometrics app lock and a2ui-nsh experiments.

Exit: Autopilot completes a confirmed task, a connector brings changes into the inbox, and a Deck is generated from Wiki pages.

## Risks

| Risk | Impact | Response |
|---|---|---|
| NSH WebView is WebKit, not Chromium | Some sites behave differently. Chrome extensions cannot be installed | State that v1 is a WebKit browser. Verify target sites first. Evaluate a native Chromium component later |
| WebView website data is shared | Spaces cannot isolate sign-in state | v1 defines a Space as organization, Wiki, and theme. Private windows use incognito. Isolated sign-in waits for an NSH data store API or a native component |
| WebView2 child window covers NSH content on Windows | Menus and dialogs are covered by web content | macOS first. On Windows, switch to native popups or a WebView2 composition approach |
| NSH 0.9 is still changing | API changes cause rework | Pin the version. Check `.nsh/types` and release notes before implementation. Keep the Rust core decoupled from UI |
| Multiple WebViews use memory | Many tabs and multi-pane Splits slow down | Suspend background tabs. Limit WebViews per Split. Record memory data |
| Markdown editor experience | Rich text editing is expensive | Start with Write and Read modes. Add a block editor later |
| UI library coverage | nsh-longbridge lacks TitleBar, DockArea, SplitView, Editor, DiffView, and Chat components | Run the macOS spike comparing nsh-longbridge and shadcn-nsh before Phase 0. Use one library |
| LLM output edits the Vault | Wrong edits or paths outside the Vault | Path allowlist, patch preview, Git commit, one-click rollback, citation validation |
| LLM cost and privacy | Long pages and repeated ingests cost more | BYOK or Ollama by default. Context budget. Show the read scope before ingest |

## 6. Decision log

| ID | Decision | Status | Notes |
|---|---|---|---|
| D1 | Product name is ArcNote | Confirmed | 2026-12-16 |
| D2 | macOS first. v1 uses NSH WebView, which is WebKit on macOS | Confirmed | 2026-12-16 |
| D3 | Light theme blue is brighter. Theme changes go through the Customize page only | Done | 2026-12-16, verified in the Customize page |
| D4 | First demo is the browser shell only. LLM Wiki comes later | Confirmed | 2026-12-16 |
| D5 | Do not add caoxing9/nsh-shadcn | Proposed | Recommended in `docs/research/nsh-ecosystem-2026-12.md` |
| D6 | UI library: nsh-longbridge or shadcn-nsh | Pending spike | Blocks Phase 0.0 |
| D7 | First demo includes Split web panes and the Add menu Webpage item | Pending | Confirm before Phase 0.7 |
| D8 | Note editor starts with Markdown Write and Read | Pending | Phase 1 |
| D9 | LLM access uses BYOK plus local Ollama by default | Pending | Phase 1 |
| D10 | Each Space has its own Vault folder | Pending | Phase 1 |

## 7. Maintaining this file

- Update the status table when a phase starts or ends.
- Mark a task complete only when its exit criterion is verified on the running app or by the named command.
- Keep `docs/ROADMAP_zh.md` in sync with this file.
- Record phase decisions in section 6 and in `docs/ARCHITECTURE.md` when they change the stack or scope.
- Theme changes go through the Customize page. Copy the generated JSON to `design/dia-theme.json`. Do not edit it by hand.

## 8. References

- Concept: `docs/PRODUCT.md` and `docs/ARCHITECTURE.md`
- Theme: `design/THEME.md` and `design/THEME_zh.md`
- NSH ecosystem: `docs/research/nsh-ecosystem-2026-12.md` and `docs/research/nsh-ecosystem-2026-12_zh.md`
- Theme file: `design/dia-theme.json`
- NSH directory: https://nsh.dev/directory
