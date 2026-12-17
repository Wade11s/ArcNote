# ArcNote product

Chinese version: [PRODUCT_zh.md](PRODUCT_zh.md)

## Product concept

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

## Karpathy LLM Wiki model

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

## Information architecture and UI

The first demo implements the window structure, sidebar, toolbar, and Split workspace sections with web panes only: window, sidebar, toolbar, tabs, omnibox, Spaces, and Split web panes. Chat, Notes, Wiki, Graph, Sources, and Brief come in later phases.

### Window structure

```text
┌────────────────────┬──────────────────────────────────────────────┐
│ Sidebar 220px      │ Toolbar 52px                                 │
│ Traffic lights     │ Back Forward Reload  Address  Context  + Add │
│ Space title        ├──────────────────────────────────────────────┤
│ Quick links        │                                              │
│ Tabs               │ Split workspace                              │
│ Recents            │ Panes: Web / Chat / Note / Wiki / Graph      │
│ Splits             │ Web panes have no tab strip                  │
│ Wiki               │                                              │
│ Notes              │                                              │
│ Chat               │                                              │
│ Settings           │                                              │
└────────────────────┴──────────────────────────────────────────────┘
```

The sidebar fills the left side of the window from top to bottom. Traffic lights sit at the top of the sidebar. The toolbar starts at the right edge of the sidebar and reaches the right edge of the window. This layout comes from the Dia Light screenshot provided by the user.

### Sidebar

From top to bottom:

1. Space switcher. Shows the current Space name, theme color dot, and switch menu.
2. Quick links. Up to four square shortcut buttons for common Spaces or pinned pages.
3. Tabs. One list of Web, Note, and Chat tabs with kind icons. Pinned and archived states stay on their tabs.
4. Recents. Web navigation history.
5. Splits. Saved Splits with name and pane count.
6. Wiki. Entries for Index, Sources, Graph, and Lint.
7. Notes. Human notes. Rows create or select Note tabs.
8. Chat. Past conversations. Rows create or select Chat tabs.
9. Settings and Theme at the bottom.

Sidebar tabs represent content, not only Web pages. A tab can represent a Web page, a Markdown Note, or an Agent conversation in the existing Chat pane. Each tab shows its content type and title. Selecting a tab activates the matching content in the Split workspace. Web panes do not show a tab strip above the page.

Clicking or focusing a pane marks it as the page-command target. Back, Forward, Reload, Capture, the omnibox, and their shortcuts act on that pane. Selecting a sidebar tab returns the target to pane 0, which always shows the active tab. The Captured row opens or reuses a Sources pane with that source selected. Its full filename wraps onto multiple lines.

The sidebar background is a vertical gradient from `browser-sidebar-top` to `browser-sidebar-bottom`. In Dark both tokens are the same charcoal, so the sidebar is flat. Values are in `design/THEME.md`. The selected row uses a `browser-sidebar-selected` pill. Group labels use `browser-sidebar-muted`.

### Toolbar

From left to right:

- Back, forward, reload.
- Address bar. When not focused it shows a domain and, when width allows, a page title breadcrumb. On focus it becomes an editable Omnibox. A URL navigates directly. Plain text runs a search. `?` or `wiki:` runs a Wiki search or question.
- Context button. Shows how many context items the current Split has gathered. Clicking opens the context list.
- Right icons. Chat toggle, translate, an extension slot, and the Space avatar.
- `+ Add` pill. Opens the Add menu to create or extend a Split.

The toolbar uses `browser-chrome`, which is dark in Light and Dark. `+ Add` uses `browser-add`, the Space accent: blue in Light and berry in Dark. Values are in `design/THEME.md`.

### Split workspace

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

### Chat pane

From top to bottom:

- Context bar. Shows pages, Wiki pages, and pinned sources gathered by the current Split. Each chip can be removed.
- Message area. User messages use `chat-user`. Assistant answers use `chat-assistant` with a `chat-assistant-border` boundary. Citation chips appear under answers.
- Citation preview. Hovering a citation shows a Wiki page summary or source information. Clicking opens the matching pane in the Split.
- Action bar. Answers can be filed to Wiki, turned into a Note, copied, or opened in a Split.
- Input. Pill-shaped. Supports attachments, `@` references to Wiki pages, and `/` commands. `⌘Enter` sends.

The Chat system prompt contains the Schema summary, `index.md`, and relevant page bodies. Answers must include citations. When a citation points to a missing page, the UI marks it as unverified.

### Wiki page

The Wiki page view:

- Top breadcrumb: Wiki / type / page title.
- Title and property row: type, tags, update time, source count.
- Body: Markdown reading view, maximum width 760px.
- Right or bottom panel: backlinks, source list, change history.
- Actions: Edit, Ask about this page, Lint this page, Open source.

When a human edits a Wiki page, the UI shows a Human edit marker. The next LLM ingest preserves the human edit and records the merge result in the log.

### Note editor

v1 uses a Markdown-native approach:

- Write mode is a monospace text editor with `[[wikilink]]` completion, Markdown syntax highlighting, and `/` templates.
- Read mode renders Markdown, including headings, lists, tasks, code blocks, quotes, tables, and Wiki links.
- The property area edits title, tags, and links in YAML frontmatter.
- Chat panes in the same Split can read and modify the current Note. Edits appear as patches and can be undone.

A Notion-style block editor comes later. A block editor needs complete cursor, selection, drag, and input method handling. That is expensive in NSH. Markdown writing and reading come first.

### Command palette and shortcuts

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
| `⌘⇧A` | Capture the current page into `raw/` |
| `⌘⇧S` | New Split |
| `⌘\` | Toggle sidebar |
| `⌘1` to `⌘9` | Switch Space |
| `⌘Enter` | Send Chat message |
| `⌘[` and `⌘]` | Back and forward |

### Daily Brief

Daily Brief maps to Dia's Morning Brief, with local data:

- Wiki pages added or updated since yesterday.
- Sources waiting for ingest.
- Lint issue count.
- Recently opened tabs and Splits.
- Calendar and email appear after those connectors exist.

## Core interaction flows

The ingest, ask, and lint flows belong to Phase 1 and later. The first demo covers the Split workflow and the Space switch with web panes only.

### Ingest the current page into the Wiki

1. The user browses a page and clicks `+ Add` or presses `⌘⇧A`, then chooses Ingest to Wiki.
2. The app captures the page title, URL, body Markdown, selected text, and images. It writes them to `raw/`, creates a Source record with status inbox.
3. The Chat pane shows an Ingest card listing the Schema, index, and related pages it will read.
4. The LLM reads the source and first returns a key takeaway summary. After the user confirms, it writes a summary page, updates entity and concept pages, updates `index.md`, and appends to `log.md`.
5. The app creates a Git commit. The card shows "Touched N pages" and lists changed pages and new links.
6. The user opens a page in a Split or undoes the whole ingest.

### Ask the Wiki

1. The user types a question in Chat, or selects page text and clicks Ask.
2. Chat gathers context: the current page, Split context, `index.md`, and retrieved Wiki pages.
3. The LLM reads the index first, then the pages, and returns an answer with citations.
4. Citation chips point to Wiki pages, Sources, or web pages. Clicking a citation opens the matching pane in the Split.
5. The user clicks File to Wiki. The answer becomes a new page, updates the index and log, and creates a Git commit.

### Lint the Wiki

1. The user clicks Run Lint in the Wiki Lint view, or a Routine runs it on a schedule.
2. The LLM scans all Wiki pages for contradictions, stale claims, orphan pages, missing concept pages, missing cross-references, and data gaps.
3. Results list by severity. Each item includes affected pages, evidence, and a suggested fix.
4. The user selects fixes. The LLM writes patches and creates a Git commit. Unfixed items stay in the list.

### Split workflow

1. The user clicks `+ Add` and chooses Webpage, Chat, Note, or Wiki page.
2. The new pane appears in the current Split, or creates a new Split.
3. When a Split is created, the app gathers context from the current page and Wiki search results and shows it as context chips.
4. The user drags pane edges to resize, drags a sidebar tab to another pane to create a Split, and minimizes panes.
5. The user names the Split and picks a theme. The layout is saved locally and opens with one click next time.
6. Note panes and Chat panes read and write each other. When Chat edits a Note, the UI shows a patch and an undo action.

### Space switch

When the pointer hovers over the sidebar, a horizontal two-finger trackpad swipe switches to the previous or next Space, matching Dia. The gesture does not switch Spaces when the pointer is over Web content or another pane. Vertical sidebar scrolling is unchanged.

1. The user clicks the Space name or presses `⌘1` to `⌘9`.
2. The sidebar gradient and content area crossfade. Tabs, Splits, Chat history, and the Wiki root switch to the new Space.
3. In v1, Spaces switch organization, theme, and Wiki. Separate sign-in state is limited by NSH WebView data storage. See the key constraints in `docs/ARCHITECTURE.md`.
