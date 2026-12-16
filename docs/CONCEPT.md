# ArcNote concept confirmation

Chinese version: [CONCEPT_zh.md](CONCEPT_zh.md)

## 1. Goal and smallest change

The goal is to build a desktop app with NSH that looks and behaves like Dia Browser, and combines Dia's browsing and workspace features with Obsidian and Notion style notes and Karpathy's LLM Wiki pattern.

The smallest change for this stage is the technology stack confirmation, the Dia feature and release analysis, the product concept, the information architecture, the UI and UX spec, a reusable Dia theme, and the open questions. No application code exists yet.

Outputs for this stage:

- `design/dia-theme.json`: Light and Dark themes generated and verified in the nsh-longbridge Customize page.
- `design/THEME.md` and `design/THEME_zh.md`: colors, typography, spacing, motion, and component mapping.
- `design/screenshots/theme-light.png` and `theme-dark.png`: Customize page preview screenshots.
- `docs/NSH_ECOSYSTEM.md` and `docs/NSH_ECOSYSTEM_zh.md`: NSH ecosystem scan and UI library comparison.
- `docs/ROADMAP.md` and `docs/ROADMAP_zh.md`: phase plan, task checklist, acceptance criteria, and decision log.
- This file and `docs/CONCEPT_zh.md`: product concept and architecture decisions.

Confirmed on 2026-12-16:

1. The product name is ArcNote.
2. macOS comes first. v1 uses NSH WebView, which is WebKit on macOS.
3. The Light theme blue is brighter. Theme changes go through the nsh-longbridge Customize page only. `design/dia-theme.json` is copied from the page output.
4. The first demo implements the browser shell only. The LLM Wiki comes in a later phase.
5. The NSH ecosystem scan recommends evaluating shadcn-nsh before the Phase 0 scaffold and not adding nsh-shadcn.

## 2. Technology stack confirmation

Local environment: `nsh 0.9.0`, `cargo 1.102.0`, macOS with Dia.app and Obsidian.app installed. nsh-longbridge requires NSH 0.9, so the versions match.

| Layer | Choice | Evidence and constraints |
|---|---|---|
| UI framework | NSH 0.9.0, mixed mode | UI in TSX with hot reload. Heavy computation in a Rust nshm crate. macOS 14 or later. |
| Component library | nsh-longbridge | Community component library used as ArcNote's `ui` layer. It includes Button, ResizablePanelGroup, Tree, Tabs, Command, Dialog, Sheet, Toast, ScrollArea, DataTable, and others. |
| Icons | nsh-icon and nsh-icon-lucide | Icons are vector drawings that follow text color and size. Only icons used by the app go into the bundle. Add Phosphor or Tabler when needed. |
| Desktop window | nsh/desktop | Provides Window, custom title bars, the application menu, global shortcuts, and window state. |
| Web content | NSH WebView | WKWebView on macOS, WebView2 on Windows, WebKitGTK on Linux. Supports navigation events, back and forward, reload, script injection, postMessage, download events, and incognito. |
| Core logic | Rust crate in `ext/` | Vault, Markdown parsing, link graph, search index, Git, and LLM calls with a tool loop live in Rust. |
| Storage | Local folders plus app data | Wiki and notes are a plain Markdown folder. Tabs, Spaces, history, and window state live in a local database or JSON. |
| Target platform | macOS first | Windows comes in a later stage. Linux is out of v1. |

Key constraints:

- NSH WebView uses the system web engine, not Chromium. Dia runs Chromium M159. ArcNote on macOS runs WebKit. Chrome-only sites, Chrome extensions, and the Chrome DevTools Protocol cannot be replicated the way Dia does.
- NSH WebView website data is shared with the app by default. Only `incognito` creates a separate in-memory data store. Isolating sign-in state between Spaces needs extra data store support or a native extension. The current API cannot do it directly.
- `WebView.evaluate` is available on iOS, Android, and macOS. Windows and Linux cannot evaluate page scripts, so they must pass data through injected scripts and postMessage. macOS first also matches the page context extraction capability.
- WebView2 on Windows is a child window. NSH content drawn over it stays under the web view. Dialogs, menus, and Split overlays need extra work on Windows.
- NSH 0.9.0 is a pre-1.0 release. Check `.nsh/types` and the official docs before implementation. Do not copy APIs from other frameworks by analogy.

Mode choice: UI and page composition use TSX. Vault file operations, Markdown parsing, link graph, search, Git, and the LLM tool loop use Rust. Pure TSX would limit file and index work through QuickJS capabilities and performance. Pure Rust would slow UI iteration and lose TSX hot reload and the component library experience.

UI library decision: nsh-longbridge is the current baseline. The ecosystem scan in `docs/NSH_ECOSYSTEM.md` recommends a short macOS spike comparing nsh-longbridge with shadcn-nsh before the Phase 0 scaffold. shadcn-nsh has TitleBar, DockArea, SplitView, Editor, Rich Editor, DiffView, Tree, DataTable, and Chat components that nsh-longbridge lacks. Do not add nsh-shadcn. Use one component library in the app.

Install commands for the scaffold stage:

```sh
nsh add github:longbridge/nsh-longbridge
nsh add nsh-icon
nsh add nsh-icon-lucide
```

## 3. Dia analysis

The current Dia release is 1.62.0, December 2026. The recent releases show a clear direction:

- 1.62.0: Splits upgrade. A new Add menu in the top right adds a webpage, Chat, Note, and more to a Split. Tabs, panes, and tasks can be dragged, reordered, and minimized. Creating a Split gathers related docs, threads, and transcripts. Notes can be read and updated by other panes in the same Split. Splits can be named and themed. Autopilot and scheduled Routines arrive.
- 1.61.0: Inactive tabs auto-archive more often. Peek expansion into tabs and Splits gets animation. Space dots switch Spaces in top bar mode. Open pinned and favorite tabs can be closed and deleted in one action. YouTube playback is controllable from tab previews. Chromium moves to M159.
- 1.57.0: Tab groups can nest up to eight levels and inherit the parent color. Figma becomes readable and writable. Office files can be attached to Chat. New tabs can open inside a tab group.
- 1.56.0: Profile themes get an intensity slider. Links open in the right Profile through learned rules. Toasts match the theme and show keyboard shortcuts. Settings panes share one design.
- 1.45.0 to 1.50.0: Security, Notion, Linear, Microsoft, tools, and workspace appearance.

Interactions worth borrowing:

1. The Space and Profile window layout. A full-height sidebar holds the traffic lights, Space title, quick links, pinned tabs, recent tabs, and tab groups. A dark toolbar and content area sit on the right. The sidebar color comes from the Space theme. The toolbar stays dark.
2. Splits as the workbench. One Split holds web pages, Chat, Notes, and other panes. The Add menu is the creation entry. Splits have names, themes, and remembered layouts.
3. Context comes to you. Creating a Split gathers related pages, docs, and threads. The user can pin or remove context.
4. Notes and Splits share state. A Note is not an isolated document. Chat and web panes in the same Split can read and update it.
5. Tab organization. Pinned tabs, tab groups, nested groups, auto-archive, Peek previews, and link rules.
6. Chat as a work entry. Chat gathers multiple sources and returns a shareable result. Answers can become pages, slides, or other artifacts.
7. Privacy controls. Memory, personalization, tracker blocking, ad blocking, and content sharing are separate controls.

What we do not copy:

- The Chromium engine, Chrome extensions, and Chrome enterprise policies.
- Third-party connectors such as Figma, Notion, and Slack. ArcNote v1 focuses on web pages and the local Wiki first.
- Autopilot and Routines go to a later stage. They depend on stable WebView automation and a permission model.
- Decks and meeting pages go to a later stage. Karpathy's Wiki pattern already mentions Marp, so generating slides from Wiki pages can come later.
- Windows on day one. v1 targets macOS only.

## 4. Karpathy LLM Wiki model

This model is Phase 1 and later. The first demo does not include the Vault, Chat, or Wiki.

Karpathy published the `llm-wiki` document in April 2026. The core idea replaces query-time retrieval with an LLM that incrementally compiles and maintains a persistent Wiki.

Three layers:

- Raw sources: the user's collected source material. It is read-only and is the source of truth. Web pages, articles, papers, images, and data files live here.
- Wiki: a directory of Markdown files generated and maintained by the LLM. It holds summaries, entity pages, concept pages, comparisons, an overview, and a synthesis. The LLM creates pages, updates pages, maintains cross-references, and flags contradictions.
- Schema: a document such as `AGENTS.md` that defines directory structure, page types, naming, citation format, and workflows. The user and the LLM evolve it together.

Three operations:

- Ingest: a new source enters raw. The LLM reads it, writes a summary page, updates the index, updates related entity and concept pages, and appends a log entry. One source can touch a dozen pages.
- Query: the user asks a question against the Wiki. The LLM reads the index first, then the relevant pages, and answers with citations. Good answers can be filed back as new Wiki pages.
- Lint: a periodic check for contradictions, stale claims, orphan pages, missing concept pages, missing cross-references, and data gaps.

Two special files:

- `index.md` is the content catalog. It lists every page with a link, a one-line summary, and optional metadata, grouped by category.
- `log.md` is an append-only timeline of ingests, queries, and lint passes. A fixed prefix makes it easy to grep.

Karpathy's analogy: Obsidian is the IDE, the LLM is the programmer, and the Wiki is the codebase. The Wiki is a Git repository, so it has version history and rollback. Graph view shows the connection structure.

ArcNote mapping:

| LLM Wiki concept | ArcNote implementation |
|---|---|
| Raw sources | Web page Markdown, images, and metadata captured by the browser in `vault/raw/`. Read-only |
| Wiki | Markdown pages in `vault/wiki/` maintained by the LLM. Users can read and edit them |
| Schema | `vault/AGENTS.md`, editable in settings |
| Ingest | "Ingest to Wiki" on the current tab or selected content |
| Query | Chat panel with citations to Wiki pages and raw sources |
| File answer | Save a Chat answer as a Wiki page and update the index |
| Lint | Wiki Lint view with issues and suggested fixes |
| index.md | `vault/index.md`, the directory on the Wiki home |
| log.md | `vault/log.md`, shown as a timeline view |
| Graph view | Wiki Graph pane, later stage |
| Git | Auto-commit after each ingest. History and rollback |
| Obsidian compatibility | The Vault is a plain Markdown folder. Open it in Obsidian directly |

### 4.1 Data shapes

Define the data shapes before writing logic.

```text
Vault
  root: path
  schemaPath: AGENTS.md
  indexPath: index.md
  logPath: log.md
  rawDir: raw/
  wikiDir: wiki/
  notesDir: notes/
  assetsDir: assets/

Source
  id: hash of url + capturedAt
  url
  title
  capturedAt
  contentHash
  markdownPath
  assets: list of paths
  status: inbox | ingested | failed

WikiPage
  path
  title
  type: entity | concept | source | comparison | synthesis | overview
  tags: list
  sources: list of Source.id
  updatedAt
  status: draft | current | stale
  links: list of page paths

Note
  path
  title
  tags: list
  links: list of page paths
  updatedAt

WikiOperation
  id
  kind: ingest | query | lint | file-answer
  input: Source.id | question | scope
  touchedPages: list of paths
  commit: git sha
  logEntry: line in log.md
  status: running | done | failed

ChatMessage
  role: user | assistant
  content
  citations: list of { kind: wiki | source | web, target }
  contextChips: list of { kind, target }

Split
  id
  name
  theme
  panes: list of Pane
  layout: sizes

Pane
  kind: web | chat | note | wiki | graph | sources | brief
  target: url | note path | wiki path
  state: scroll, selection, history

Space
  id
  name
  accent
  intensity
  vaultPath
  tabs: list of Tab

Tab
  id
  url
  title
  favicon
  groupId
  pinned
  splitId
```

### 4.2 Boundary rules

Web page content, page script results, and LLM output are external input. They pass through validation and path limits before they enter the Vault.

- `raw/` is append-only. The LLM cannot modify or delete it.
- LLM writes are allowed only in `wiki/`, `notes/`, `index.md`, and `log.md`.
- Writes go through a patch or a restricted file-write tool. Normalize the path first, then check that it is inside an allowed directory.
- Each ingest produces one Git commit. The user can roll back the whole operation.
- Treat `WebView.evaluate` results as untrusted data. Do not paste them into the system prompt directly.
- LLM citations must point to an existing Wiki page or Source. When citation validation fails, the UI marks the citation as unverified.

## 5. Product concept

In one sentence: ArcNote is a Dia-style AI browser where browsing and chat continuously compile into a Markdown Wiki maintained by an LLM.

Four roles:

- The browser captures. Tabs, Splits, Spaces, and page context are the knowledge intake.
- Chat compiles. It reads the current page, Split context, and Wiki index, answers questions, and writes results back.
- The Wiki is long-term memory. Pages, links, index, log, and Git history live in a local folder.
- The user chooses sources, asks questions, and edits the Schema. The LLM organizes, cross-references, flags contradictions, and maintains the index.

Differences from Dia:

- Dia's Chat memory and Notes are tied to the current workspace. ArcNote turns every browsing session and answer into a Wiki that is readable, versioned, and portable.
- Dia Notes are workspace drafts. ArcNote Notes are human-owned Markdown, and the Wiki is LLM-maintained Markdown. Both live in one Vault and link to each other.
- ArcNote does not depend on a cloud knowledge base. The Vault is a local folder. It reads offline, opens in Obsidian, and pushes to a Git remote.

Differences from Obsidian and Notion:

- ArcNote puts browsing, capture, compilation, and chat in one window. The user does not copy and paste into another app.
- The ArcNote Wiki is maintained by an LLM by default. The user does not build links and indexes by hand.
- ArcNote uses browser-style Spaces, Splits, tab groups, and a toolbar instead of document navigation.

## 6. Information architecture and UI

The first demo implements sections 6.1 to 6.4 with web panes only: window, sidebar, toolbar, tabs, omnibox, Spaces, and Split web panes. Chat, Notes, Wiki, Graph, Sources, and Brief come in later phases.

### 6.1 Window structure

```text
┌────────────────────┬──────────────────────────────────────────────┐
│ Sidebar 220px      │ Toolbar 52px                                 │
│ Traffic lights     │ Back Forward Reload  Address  Context  + Add │
│ Space title        ├──────────────────────────────────────────────┤
│ Quick links        │                                              │
│ Pinned             │ Split workspace                              │
│ Recents            │ Panes: Web / Chat / Note / Wiki / Graph      │
│ Tab groups         │ Each pane has a header and tab strip         │
│ Splits             │                                              │
│ Wiki               │                                              │
│ Notes              │                                              │
│ Chat history       │                                              │
│ Settings           │                                              │
└────────────────────┴──────────────────────────────────────────────┘
```

The sidebar fills the left side of the window from top to bottom. Traffic lights sit at the top of the sidebar. The toolbar starts at the right edge of the sidebar and reaches the right edge of the window. This layout comes from the Dia Light screenshot provided by the user.

### 6.2 Sidebar

From top to bottom:

1. Space switcher. Shows the current Space name, theme color dot, and switch menu.
2. Quick links. Up to four square shortcut buttons for common Spaces or pinned pages.
3. Pinned. Pinned tabs and pinned Wiki pages.
4. Recents. Recent tabs and recent Wiki pages.
5. Tab groups. Tab groups and nested groups with color and count.
6. Splits. Saved Splits with name and pane count.
7. Wiki. Entries for Index, Sources, Graph, and Lint.
8. Notes. Human notes.
9. Chat history. Past conversations and filed answers.
10. Settings and Theme at the bottom.

The Light sidebar background is a vertical gradient from `#6496CF` to `#8FD3E2`. The Dark background is `#17191A`. The selected row uses a `browser-sidebar-selected` pill. Group labels use `browser-sidebar-muted`.

### 6.3 Toolbar

From left to right:

- Back, forward, reload.
- Address bar. When not focused it shows a domain and page title breadcrumb. On focus it becomes an editable Omnibox. A URL navigates directly. Plain text runs a search. `?` or `wiki:` runs a Wiki search or question.
- Context button. Shows how many context items the current Split has gathered. Clicking opens the context list.
- Right icons. Chat toggle, translate, an extension slot, and the Space avatar.
- `+ Add` pill. Opens the Add menu to create or extend a Split.

The Light toolbar is `#181A1B`. The Dark toolbar is `#1D1F20`. `+ Add` uses `browser-add`, which is `#046291` in Light and `#872D4B` in Dark.

### 6.4 Split workspace

The Split is the main work area in ArcNote. A Split holds one or more panes. Pane edges resize by drag.

Pane types:

- Web: NSH WebView showing a web page.
- Chat: conversation pane that reads the current Split context and the Wiki.
- Note: Markdown note with Write and Read modes.
- Wiki: Wiki page with body, properties, backlinks, and sources.
- Graph: Wiki link graph, later stage.
- Sources: source inbox and ingested sources for the current Space.
- Brief: Daily Brief with Wiki changes, pending sources, and Lint results.

Add menu items: Webpage, Chat, Note, Wiki page, Sources, Brief. Selecting one creates a pane in the current Split or creates a new Split.

Pane headers contain a type icon, title, pane menu, and close button. A Split has a name and a theme. The theme changes only the Split accent and icon color, not the global Light or Dark appearance.

### 6.5 Chat pane

From top to bottom:

- Context bar. Shows pages, Wiki pages, and pinned sources gathered by the current Split. Each chip can be removed.
- Message area. User messages use `chat-user`. Assistant answers use `chat-assistant`. Citation chips appear under answers.
- Citation preview. Hovering a citation shows a Wiki page summary or source information. Clicking opens the matching pane in the Split.
- Action bar. Answers can be filed to Wiki, turned into a Note, copied, or opened in a Split.
- Input. Pill-shaped. Supports attachments, `@` references to Wiki pages, and `/` commands. `⌘Enter` sends.

The Chat system prompt contains the Schema summary, `index.md`, and relevant page bodies. Answers must include citations. When a citation points to a missing page, the UI marks it as unverified.

### 6.6 Wiki page

The Wiki page view:

- Top breadcrumb: Wiki / type / page title.
- Title and property row: type, tags, update time, source count.
- Body: Markdown reading view, maximum width 760px.
- Right or bottom panel: backlinks, source list, change history.
- Actions: Edit, Ask about this page, Lint this page, Open source.

When a human edits a Wiki page, the UI shows a Human edit marker. The next LLM ingest preserves the human edit and records the merge result in the log.

### 6.7 Note editor

v1 uses a Markdown-native approach:

- Write mode is a monospace text editor with `[[wikilink]]` completion, Markdown syntax highlighting, and `/` templates.
- Read mode renders Markdown, including headings, lists, tasks, code blocks, quotes, tables, and Wiki links.
- The property area edits title, tags, and links in YAML frontmatter.
- Chat panes in the same Split can read and modify the current Note. Edits appear as patches and can be undone.

A Notion-style block editor comes later. A block editor needs complete cursor, selection, drag, and input method handling. That is expensive in NSH. Markdown writing and reading come first.

### 6.8 Command palette and shortcuts

`⌘K` opens the command palette. It can:

- Open a tab, Wiki page, or Note.
- Switch Space, switch Split, or switch theme.
- Run Ingest current page, Ask Wiki, Lint Wiki, New Note, or New Split.
- Search full text.

Shortcuts:

| Shortcut | Action |
|---|---|
| `⌘T` | New tab |
| `⌘W` | Close tab or pane |
| `⌘L` | Focus the address bar |
| `⌘K` | Command palette |
| `⌘⇧A` | Ingest the current page to Wiki |
| `⌘⇧S` | New Split |
| `⌘\` | Toggle sidebar |
| `⌘1` to `⌘9` | Switch Space |
| `⌘Enter` | Send Chat message |
| `⌘[` and `⌘]` | Back and forward |

### 6.9 Daily Brief

Daily Brief maps to Dia's Morning Brief, with local data:

- Wiki pages added or updated since yesterday.
- Sources waiting for ingest.
- Lint issue count.
- Recently opened tabs and Splits.
- Calendar and email appear after those connectors exist.

## 7. Core interaction flows

Flows 7.1 to 7.3 belong to Phase 1 and later. The first demo covers 7.4 and 7.5 with web panes only.

### 7.1 Ingest the current page into the Wiki

1. The user browses a page and clicks `+ Add` or presses `⌘⇧A`, then chooses Ingest to Wiki.
2. The app captures the page title, URL, body Markdown, selected text, and images. It writes them to `raw/`, creates a Source record with status inbox.
3. The Chat pane shows an Ingest card listing the Schema, index, and related pages it will read.
4. The LLM reads the source and first returns a key takeaway summary. After the user confirms, it writes a summary page, updates entity and concept pages, updates `index.md`, and appends to `log.md`.
5. The app creates a Git commit. The card shows "Touched N pages" and lists changed pages and new links.
6. The user opens a page in a Split or undoes the whole ingest.

### 7.2 Ask the Wiki

1. The user types a question in Chat, or selects page text and clicks Ask.
2. Chat gathers context: the current page, Split context, `index.md`, and retrieved Wiki pages.
3. The LLM reads the index first, then the pages, and returns an answer with citations.
4. Citation chips point to Wiki pages, Sources, or web pages. Clicking a citation opens the matching pane in the Split.
5. The user clicks File to Wiki. The answer becomes a new page, updates the index and log, and creates a Git commit.

### 7.3 Lint the Wiki

1. The user clicks Run Lint in the Wiki Lint view, or a Routine runs it on a schedule.
2. The LLM scans all Wiki pages for contradictions, stale claims, orphan pages, missing concept pages, missing cross-references, and data gaps.
3. Results list by severity. Each item includes affected pages, evidence, and a suggested fix.
4. The user selects fixes. The LLM writes patches and creates a Git commit. Unfixed items stay in the list.

### 7.4 Split workflow

1. The user clicks `+ Add` and chooses Webpage, Chat, Note, or Wiki page.
2. The new pane appears in the current Split, or creates a new Split.
3. When a Split is created, the app gathers context from the current page and Wiki search results and shows it as context chips.
4. The user drags pane edges to resize, drags a tab to another pane to create a Split, and minimizes panes.
5. The user names the Split and picks a theme. The layout is saved locally and opens with one click next time.
6. Note panes and Chat panes read and write each other. When Chat edits a Note, the UI shows a patch and an undo action.

### 7.5 Space switch

1. The user clicks the Space name or presses `⌘1` to `⌘9`.
2. The sidebar gradient and content area crossfade. Tabs, Splits, Chat history, and the Wiki root switch to the new Space.
3. In v1, Spaces switch organization, theme, and Wiki. Separate sign-in state is limited by NSH WebView data storage. See section 9.

## 8. Technical architecture

Phase 0 implements `src/app`, `src/browser`, `src/splits`, `src/ui`, and the theme. `src/chat`, `src/wiki`, `src/notes`, `src/brief`, and `ext/arcnote-core` come in Phase 1.

### 8.1 Directory layout

```text
ArcNote/
  nsh.json
  App.tsx
  src/
    app/            Window, routing, Space state
    browser/        Tabs, address bar, WebView pane
    splits/         Split layout and panes
    chat/           Chat, context, citations
    wiki/           Wiki pages, sources, Lint, Graph
    notes/          Markdown editor
    brief/          Daily Brief
    ui/             App compositions
  ext/
    arcnote-core/   Rust nshm crate
      vault/        raw, wiki, notes, assets
      markdown/     Parsing, frontmatter, wikilinks
      graph/        Link graph, backlinks
      search/       Index and full-text search
      git/          Commit, history, rollback
      llm/          Providers, tool loop, prompts
  design/
    dia-theme.json
    THEME.md
  vault/            Default sample Vault
```

### 8.2 Browser layer

- Each active pane mounts one NSH WebView. Background tabs keep URL, title, favicon, back and forward stack, and scroll position. Switching back restores them.
- `onNavigationStateChange` updates the tab title, URL, loading state, and back and forward availability.
- `onDownload` manages downloads. `onError` shows the error page. `incognito` is used for private windows.
- macOS uses `WebView.evaluate` to extract body text, selected text, and metadata. Windows and Linux use `injectedJavaScript` plus `postMessage`.
- Page extraction uses a readability algorithm first. It falls back to a main content selector or selected text.
- With many tabs, suspend background WebViews and keep only their state. A Split mounts several WebViews at once, so each Split needs a WebView limit.

### 8.3 Vault and LLM

- The Vault is a plain folder. Markdown files are the only source of truth. The index and link graph can be rebuilt from files.
- Rust handles file watching, parsing, the link graph, search, Git commits, and rollback.
- The LLM provider interface supports OpenAI-compatible APIs, Anthropic, and Ollama. The default uses the user's own key or local Ollama.
- The tool loop exposes restricted tools: read file, search, write patch, update index, append log, create commit. Tools may access only allowed paths inside the Vault.
- Context order: Schema summary, `index.md`, retrieved pages, current web page content, user question. When the budget is exceeded, trim web page content first, then low-relevance pages.
- Validate answer citations before rendering. When a target does not exist, mark the citation as unverified.

### 8.4 Theme

`nsh.json` sets `"theme": "design/dia-theme.json"`. The Light theme follows the Dia screenshot provided by the user with brighter blues: gradient sidebar, dark toolbar, and blue `+ Add`. The Dark theme follows the local Dia dark screenshot: charcoal chrome and berry `+ Add`. Theme changes go through the nsh-longbridge Customize page only. The JSON file is copied from the page output and is not edited by hand. Space accents override `browser-add`, `browser-sidebar-selected`, and related application tokens through `ThemeScope`. UI code reads tokens only and does not write hex colors.

## 9. Scope and stages

Task checklists, acceptance criteria, and status live in `docs/ROADMAP.md` and `docs/ROADMAP_zh.md`.

### Phase 0: Browser shell (first demo)

- NSH mixed project scaffold, nsh-longbridge or shadcn-nsh after the spike, nsh-icon.
- nshvm, nsh-directories, nsh-browsers.
- Window and custom title bar, sidebar, toolbar, Light and Dark themes.
- WebView tabs, omnibox, back and forward, reload, downloads, history.
- Space organization, themes, and switching.
- Split workspace with web panes and the Add menu for Webpage.
- Command palette and shortcuts.
- No Vault, no LLM, no Wiki, no Chat, and no Notes in this phase.

### Phase 1: LLM Wiki core

- Vault structure, default `AGENTS.md` Schema, Markdown parsing, link graph, search.
- Ingest the current page into `raw/`. LLM creates and updates Wiki pages.
- Wiki pages, source list, backlinks, `index.md`, `log.md`.
- Chat pane with cited answers, File to Wiki.
- Note editor with Write and Read modes.
- Lint view and one-click fixes.
- Git auto-commit, history, and rollback.
- nsh-secure-storage for LLM API keys.
- Open the Vault in Obsidian to verify compatibility.

### Phase 2: Dia-style workspace

- Chat and Note panes inside Splits, named Splits and themes, context gathering.
- Nested tab groups, auto-archive, Peek previews.
- Daily Brief.
- Routines: scheduled Ingest and scheduled Lint.
- Wiki Graph with nsh-graph.
- Optional nsh-gpu-lexer, nsh-fonts, and nsh-thinking-orbs.

### Phase 3: Agent and connectors

- Autopilot: click, fill forms, and navigate in WebView, with confirmation before actions.
- Live sources: GitHub, Notion, Linear, and other source changes enter the inbox.
- nsh-oauth2 for Notion, GitHub, and Linear connectors.
- Generate a Deck from the Wiki.
- Mobile and Windows.

### Out of scope for v1

- Chromium engine and Chrome extensions.
- Cloud sync and team collaboration.
- Password manager and payments.
- Windows on day one.
- A complete Notion-style block editor.
- Third-party connectors.

## 10. Risks and open questions

### Risks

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

### Confirmed decisions

- Product name: ArcNote.
- Platform: macOS first. v1 uses NSH WebView, which is WebKit on macOS.
- Light theme: blue brightened through the Customize page. Dark theme: charcoal chrome and berry `+ Add`.
- First demo: browser shell only. LLM Wiki comes later.

### Remaining questions

1. UI library: keep nsh-longbridge or switch to shadcn-nsh after the spike? Recommendation: run the spike; switch if it passes.
2. First demo scope detail: include Split web panes and the Add menu for Webpage, or keep only tabs and Spaces? Recommendation: include Split web panes because it is part of Dia's shell.
3. Note editor: Markdown Write and Read first, block editor later. Recommendation: yes.
4. LLM access: BYOK plus local Ollama by default. Recommendation: yes.
5. Vault: one folder per Space. Recommendation: yes.

## 11. References

- Dia website: https://www.diabrowser.com/
- Dia Changelog: https://www.diabrowser.com/changelog
- Dia 1.62 Splits release: https://www.diabrowser.com/release-notes/latest
- Dia 1.57: https://www.diabrowser.com/release-notes/1-57-find-your-flow
- Dia 1.56: https://www.diabrowser.com/release-notes/1-56-make-yourself-at-home
- Dia Apps: https://www.diabrowser.com/apps
- Dia Security: https://www.diabrowser.com/security
- Karpathy LLM Wiki: https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f
- NSH directory: https://nsh.dev/directory
- NSH ecosystem scan: docs/NSH_ECOSYSTEM.md and docs/NSH_ECOSYSTEM_zh.md
- shadcn-nsh: https://github.com/aningdev/shadcn-nsh
- nsh-shadcn: https://github.com/caoxing9/nsh-shadcn
- NSH WebView guide: https://nsh.dev/docs/web-view-and-video.md
- NSH WebView module: https://nsh.dev/modules/nsh-webview.md
- NSH Desktop module: https://nsh.dev/modules/nsh-desktop.md
- NSH macOS: https://nsh.dev/docs/macos.md
- nsh-longbridge components: https://longbridge.github.io/nsh-longbridge/components
- nsh-longbridge Customize: https://longbridge.github.io/nsh-longbridge/customize
- nsh-longbridge theming: https://github.com/longbridge/nsh-longbridge
- nsh-icon: https://github.com/native-shell/nsh-icon
- Dia Light screenshot provided by the user: `/var/folders/st/mclynzq1739d20ft0npp79gr0000gn/T/rex-clipboard-69CE2394-66BE-413E-98E3-5774C937C155.png`
