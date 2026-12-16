# ArcNote architecture

Chinese version: [ARCHITECTURE_zh.md](ARCHITECTURE_zh.md)

## Technology stack confirmation

Local environment: `nsh 0.9.0`, `cargo 1.102.0` from the huacnlee/cargo 0.103.0-3 fork, `rustc 1.99.1` from rustup stable, `uv 0.13.15`, `bun 1.4.5`, macOS with Dia.app and Obsidian.app installed. nsh-longbridge requires NSH 0.9, so the versions match. On 2026-12-16 a minimal `nsh init --template mixed` app passed `nsh check` and `nsh test` with the cargo fork and rustc 1.99.1. The first cold build takes about 5 minutes.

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

UI library decision: nsh-longbridge is the current baseline. The ecosystem scan in `docs/research/nsh-ecosystem-2026-12.md` recommends a short macOS spike comparing nsh-longbridge with shadcn-nsh before the Phase 0 scaffold. shadcn-nsh has TitleBar, DockArea, SplitView, Editor, Rich Editor, DiffView, Tree, DataTable, and Chat components that nsh-longbridge lacks. Do not add nsh-shadcn. Use one component library in the app.

Install commands for the scaffold stage:

```sh
nsh add github:longbridge/nsh-longbridge
nsh add nsh-icon
nsh add nsh-icon-lucide
```

## Data shapes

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

## Boundary rules

Web page content, page script results, and LLM output are external input. They pass through validation and path limits before they enter the Vault.

- `raw/` is append-only. The LLM cannot modify or delete it.
- LLM writes are allowed only in `wiki/`, `notes/`, `index.md`, and `log.md`.
- Writes go through a patch or a restricted file-write tool. Normalize the path first, then check that it is inside an allowed directory.
- Each ingest produces one Git commit. The user can roll back the whole operation.
- Treat `WebView.evaluate` results as untrusted data. Do not paste them into the system prompt directly.
- LLM citations must point to an existing Wiki page or Source. When citation validation fails, the UI marks the citation as unverified.

## Directory layout

Phase 0 implements `src/app`, `src/browser`, `src/splits`, `src/ui`, and the theme. `src/chat`, `src/wiki`, `src/notes`, `src/brief`, and `ext/arcnote-core` come in Phase 1.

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

## Browser layer

- Each active pane mounts one NSH WebView. Background tabs keep URL, title, favicon, back and forward stack, and scroll position. Switching back restores them.
- `onNavigationStateChange` updates the tab title, URL, loading state, and back and forward availability.
- `onDownload` manages downloads. `onError` shows the error page. `incognito` is used for private windows.
- macOS uses `WebView.evaluate` to extract body text, selected text, and metadata. Windows and Linux use `injectedJavaScript` plus `postMessage`.
- Page extraction uses a readability algorithm first. It falls back to a main content selector or selected text.
- With many tabs, suspend background WebViews and keep only their state. A Split mounts several WebViews at once, so each Split needs a WebView limit.

## Vault and LLM

- The Vault is a plain folder. Markdown files are the only source of truth. The index and link graph can be rebuilt from files.
- Rust handles file watching, parsing, the link graph, search, Git commits, and rollback.
- The LLM provider interface supports OpenAI-compatible APIs, Anthropic, and Ollama. The default uses the user's own key or local Ollama.
- The tool loop exposes restricted tools: read file, search, write patch, update index, append log, create commit. Tools may access only allowed paths inside the Vault.
- Context order: Schema summary, `index.md`, retrieved pages, current web page content, user question. When the budget is exceeded, trim web page content first, then low-relevance pages.
- Validate answer citations before rendering. When a target does not exist, mark the citation as unverified.

## Theme

Colors, typography, spacing, motion, component mapping, and how to apply the theme live in `design/THEME.md`. UI code reads tokens only and does not write hex colors.

## References

- Dia website: https://www.diabrowser.com/
- Dia Changelog: https://www.diabrowser.com/changelog
- Dia 1.62 Splits release: https://www.diabrowser.com/release-notes/latest
- Dia 1.57: https://www.diabrowser.com/release-notes/1-57-find-your-flow
- Dia 1.56: https://www.diabrowser.com/release-notes/1-56-make-yourself-at-home
- Dia Apps: https://www.diabrowser.com/apps
- Dia Security: https://www.diabrowser.com/security
- Karpathy LLM Wiki: https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f
- NSH directory: https://nsh.dev/directory
- NSH ecosystem scan: `docs/research/nsh-ecosystem-2026-12.md`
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
- Dia Light screenshot provided by the user: `design/reference/dia-light.png`
