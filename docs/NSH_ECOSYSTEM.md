# NSH ecosystem scan

Chinese version: [NSH_ECOSYSTEM_zh.md](NSH_ECOSYSTEM_zh.md)

Scan date: 2026-12-16. Sources: the official NSH directory at https://nsh.dev/directory, GitHub repository metadata, READMEs, docs sites, and live demos opened in ego-lite. Stars and versions change. Treat them as signals, not guarantees.

## 1. Decisions

1. Do not add https://github.com/caoxing9/nsh-shadcn as a dependency. It is a solid shadcn port, but it is not in the official NSH directory, it overlaps almost entirely with nsh-longbridge, and adding it would create a second component library and a second theme system.
2. Evaluate shadcn-nsh (https://github.com/aningdev/shadcn-nsh) as a possible replacement for nsh-longbridge before the Phase 0 scaffold. shadcn-nsh is the official directory's shadcn-style entry. It has more components, more stars, and several components ArcNote needs for a Dia-like browser shell: TitleBar, DockArea, SplitView, Editor, Rich Editor, DiffView, Tree, DataTable, and the Chat family.
3. Run a short macOS spike before committing to a UI library. Build the same browser-shell slice with both libraries: title bar, sidebar, tabs, split pane, command palette, and the Dia Light theme. Compare visual match, theme port effort, performance, and API stability. Then use one library for the app. Do not mix two component libraries.
4. Add these NSH ecosystem tools by phase: nshvm for development, nsh-directories and nsh-browsers in Phase 0, nsh-secure-storage in Phase 1, nsh-graph in Phase 2, and nsh-oauth2 in Phase 3. Optional tools are listed in section 5.

## 2. nsh-shadcn review

Repository: https://github.com/caoxing9/nsh-shadcn

Facts as of 2026-12-16:

| Item | Value |
|---|---|
| Version | v0.1.1 on the docs site. crates.io lists 0.1.2 |
| License | MIT in the LICENSE file. GitHub API reports NOASSERTION |
| Stars and forks | 22 stars, 1 fork |
| Created | 2026-11-26 |
| Last push | 2026-12-15 |
| Components | 60 components on the docs site. Every shadcn/ui new-york-v4 component except form |
| Platforms | macOS, iOS, Android, Windows, Linux, web |
| NSH version | NSH 0.9.0 |
| Distribution | One Rust nshm crate for Rust and TSX apps. `cargo add nsh-shadcn` or `nsh add nsh-shadcn` |
| Official directory | Not listed in nsh.dev/directory |

Strengths:

- Faithful shadcn/ui port. It uses shadcn's class strings, props, variants, and sizes, and checks components against shadcn's browser rendering in light and dark.
- Rust and TSX from one crate. Useful for Rust apps and for TSX apps that want the same component in both.
- Includes a Chat family (Attachment, Bubble, Marker, Message, Message Scroller, Direction), Sidebar (partial), Chart, Carousel, Menubar, Drawer, and Sonner.
- Live docs site with per-component previews running on NSH's web runtime. Opened in ego-lite on 2026-12-16. The docs are clean and the preview frame is present. Some pages need time to load the NSH runtime.

Limits:

- Not in the official NSH directory. The directory's shadcn-style entry is shadcn-nsh by aningdev.
- Missing components ArcNote needs: Tree, DataTable, DockArea, TitleBar, Editor, Rich Editor, DiffView, SplitView. Sidebar is partial: no mobile sheet, collapsed-state tooltips, sub-menus, menu badges or actions, or rail.
- Theming uses shadcn's `cssVars` token set. The port documents limits: `rounded-sm/md/lg/xl` do not follow `--radius`, `set_tokens` replaces the theme and drops app tokens, and several CSS selectors and animation utilities are not available in NSH.
- Young project: created 2026-11-26, v0.1.x, 23 commits, 1 fork.
- Adding it next to nsh-longbridge means two component libraries, two theme systems, and overlapping behavior.

Verdict: good library, wrong addition for ArcNote. Do not add it now. If the project later needs its Chat or Sidebar implementation, compare with shadcn-nsh first. The official directory entry has more components and more activity.

## 3. shadcn-nsh review

Repository: https://github.com/aningdev/shadcn-nsh
Docs: https://shadcn-nsh.aning.dev/

Facts as of 2026-12-16:

| Item | Value |
|---|---|
| Version | v0.20.0 on the docs site |
| License | MIT |
| Stars and forks | 44 stars, 4 forks, 8 open issues |
| Created | 2026-10-31 |
| Last push | 2026-12-16 |
| Components | 83 components: Base, Enhanced, Desktop, Mobile, System |
| Distribution | TSX nshm (`nsh add github:aningdev/shadcn-nsh`) or copy-into-app CLI (`npx shadcn-nsh@latest add <name>`) |
| Runtime dependencies | None. Built on nsh/base. Ships 39 UI icons |
| Official directory | Listed in nsh.dev/directory |
| NSH version | NSH 0.9+ |

Components relevant to ArcNote:

- TitleBar: window drag bar, window buttons for a frameless window, resize edges.
- DockArea: dockable workspace chrome for tabs, splits, and edge docks.
- SplitView: two or three columns of navigation stacks.
- Resizable, Tabs, Command, Context Menu, Dropdown Menu, Menubar, Tooltip, Toast.
- Tree and DataTable for the Wiki later.
- Editor, Rich Editor, DiffView, CodeBlock, TextView for Markdown and diff review later.
- Chat family: Attachment, Bubble, Marker, Message, Message Scroller, Trace. Trace shows an agent's steps line by line.
- ColorPicker, DatePicker, Time Field, Emoji Picker, and other inputs.

Theming:

- Two layers. `theme.json` holds colors, radii, fonts, and scrim for light and dark. A ThemeSpec holds surfaces, controls, metrics, elevation, feedback, and motion.
- Built-in themes: nsh-gallery, shadcn, apple, material, winui, and nativeTheme() which picks by platform.
- `defineTheme()` derives a theme from an existing spec. `selectTheme()` switches at run time.
- Exports W3C DTCG token files and a DESIGN.md.
- The copy-in CLI writes theme.json and copied component files that the app owns. `diff` shows drift.

Strengths:

- The strongest component coverage for a Dia-like browser shell. It has the title bar, dock area, split view, editor, diff view, tree, data table, and chat components that nsh-longbridge lacks.
- MIT license, official directory listing, active development, more stars and forks than nsh-longbridge.
- Copy-in CLI lets ArcNote own and edit the component source when the Dia look needs changes.
- Built-in themes and `defineTheme` give a clear path for the Dia Light and Dark palette.

Risks:

- TSX only. There is no Rust component API. ArcNote's UI is TSX, so this fits, but Rust UI code cannot share components.
- Young project: created 2026-10-31, v0.20.0, 8 open issues. API may change.
- Theme system has two layers. Porting the Dia palette needs `theme.json` and possibly a ThemeSpec for surfaces and controls.
- Live previews on the docs site run in NSH's web runtime and can take several seconds to load in ego-lite. Native macOS rendering and performance need a real app spike.
- Larger surface area than nsh-longbridge: 83 components. Use only what the app needs.

Verdict: the best candidate to replace nsh-longbridge as ArcNote's UI library. Run the Phase 0 spike before deciding.

## 4. nsh-longbridge review

Repository: https://github.com/longbridge/nsh-longbridge
Customize page: https://longbridge.github.io/nsh-longbridge/customize

Facts as of 2026-12-16:

| Item | Value |
|---|---|
| License | Apache-2.0 |
| Stars and forks | 11 stars, 4 forks, 3 open issues |
| Created | 2026-11-26 |
| Last push | 2026-12-15 |
| Components | 54 components |
| Distribution | Rust nshm for TSX and Rust |
| Official directory | Listed in nsh.dev/directory |

Strengths:

- Token system with three tiers: seeds, semantic roles, and component tokens. Seeds cover radius, spacing, control height, text size, and duration.
- Customize page with live preview and a generated theme JSON. ArcNote's current Dia theme was built and verified there.
- Rust and TSX from one crate.
- Components include Tree, DataTable, ResizablePanelGroup, Command, Tabs, Dialog, Sheet, Toast, SelectionBar, Shimmer, and 54 in total.

Missing for ArcNote:

- No TitleBar, DockArea, SplitView, Editor, Rich Editor, DiffView, Chat family, or Sidebar. The browser shell would build these from nsh/base and nsh/desktop.

Verdict: keep as the baseline until the shadcn-nsh spike finishes. The Dia theme work stays useful either way because the color roles are portable.

## 5. Other NSH ecosystem tools

Stars and licenses as of 2026-12-16.

| Tool | Repository | Stars and license | What it does | Recommendation |
|---|---|---|---|---|
| nsh-icon | https://github.com/native-shell/nsh-icon | 15 stars, Apache-2.0 | Icon sets (Lucide, Heroicons, Tabler, Phosphor, Remix, Wonder) as nshm, only used icons bundled | Already adopted |
| nsh-directories | https://github.com/AkaraChen/nsh-directories | 3 stars, Apache-2.0 | Platform-standard config, cache, data, runtime, and user directories for Rust and TSX | Add in Phase 0 for app data and default Vault path |
| nsh-browsers | https://github.com/AkaraChen/nsh-browsers | 2 stars, Apache-2.0 | Enumerate installed browsers and open a URL in a chosen browser | Add in Phase 0 for "Open in external browser" and import prompts |
| nsh-secure-storage | https://github.com/SuperNSH/secure-storage | 0 stars, license not checked | Secure key-value storage on Keychain, AndroidKeyStore, Credential Manager, Secret Service | Add in Phase 1 for LLM API keys and OAuth tokens |
| nsh-graph | https://github.com/JetSquirrel/nsh-graph | 16 stars, Apache-2.0 | Interactive network graph on Canvas: force, hierarchical, circular, grid layouts, pan, zoom, selection, communities, PNG export, optional Rust backend | Add in Phase 2 for Wiki Graph |
| nsh-flow | https://github.com/brilliantnz/nsh-flow | 1 star, MIT | Flow and graph canvas with nodes, edges, handles, minimap, viewport math, Controller | Optional Phase 2+ if ArcNote adds an editable canvas or whiteboard. nsh-graph is the better fit for Wiki Graph |
| nsh-gpu-lexer | https://github.com/AkaraChen/nsh-gpu-lexer | 0 stars, MIT | Learned syntax highlighter with Editor and TextView hooks, CPU and GPU backends | Optional Phase 1 for code blocks and Markdown source highlighting |
| nsh-fonts | https://github.com/AkaraChen/nsh-fonts | 5 stars, MIT or Apache-2.0 | Enumerate system font families | Optional Phase 1 for the theme font picker |
| nshvm | https://github.com/AkaraChen/nshvm | 1 star, no license file | NSH version manager with `.nsh_version`, semver, aliases, checksums | Use in development to pin NSH 0.9.0 |
| nsh-ui-sdk | https://github.com/realmorrisliu/nsh-ui-sdk | 27 stars, license not checked | Headless UI primitives and behaviors, contract tests, semantic agent bridge, optional MCP server | Optional Phase 2 for testing and agent inspection. Do not use as the visual UI layer |
| nsh-thinking-orbs | https://github.com/brookqin/nsh-thinking-orbs | 1 star, MIT | Shader-driven dotted status indicators and thinking orbs | Optional Phase 1 for the Chat thinking indicator |
| nsh-oauth2 | https://github.com/longbridge/nsh-oauth2 | 5 stars, license not checked | OAuth 2 sign-in sessions for NSH apps | Add in Phase 3 for Notion, GitHub, and Linear connectors |
| supernsh-icons | https://github.com/SuperNSH/icons | 2 stars, MIT | Every Iconify set, about 465,000 icons in 260 sets, one Icon component | Not needed now. nsh-icon covers Lucide and the other UI sets. Revisit for brand icons |
| nsh-system-controls | https://github.com/longbridge/nsh-system-controls | 0 stars, license not checked | Native segmented control, switch, and date and time picker on iOS and Android | Not for macOS. Skip |
| nsh-miuix | https://github.com/ShintoKosei/nsh-miuix | 28 stars, license not checked | Xiaomi HyperOS 4 and Miuix components, Liquid Glass, Monet color, 580 icons, MiSans | Different visual language. Skip |
| hero-nsh | https://github.com/c-w-xiaohei/hero-nsh | 4 stars, Apache-2.0 | HeroUI v3 components in TSX, 60+ components | Different visual language. Skip |
| nsh-neobrutalism | nsh.dev/directory | 0 stars | Neobrutalism components with 53 TSX components and 30 palettes | Different visual language. Skip |
| Open Intelligent NSH | nsh.dev/directory | 0 stars | 55 TSX components in a solid-glass visual language | Different visual language. Skip |
| nsh-skia | https://github.com/SuperNSH/skia | 0 stars | Skia canvas for NSH | Not needed. nsh-graph covers the Wiki graph |
| nsh-webgpu | https://github.com/SuperNSH/webgpu | 0 stars | WebGPU for NSH | Not needed now |
| nsh-ghostty | https://github.com/richerfu/nsh-ghostty | 2 stars | Ghostty terminal engine | Not needed. ArcNote is not a terminal |
| nsh-o11y | https://github.com/JetSquirrel/nsh-o11y | 26 stars, Apache-2.0 | Observability charts on native canvas | Not needed for v1 |
| nsh-omarchy | https://github.com/huacnlee/nsh-omarchy | 12 stars | Omarchy theme components | Not needed. ArcNote has its own theme |
| nsh-perform | https://github.com/brynnjustherenow/nsh-perform | 1 star | iOS Dynamic Island and Live Activities | iOS only. Skip |
| a2ui-nsh | https://github.com/yerlytech/a2ui-nsh | 1 star | A2UI renderer for agent-described UI | Optional Phase 3+ for LLM-generated UI |
| nsh-biometrics | nsh.dev/directory | 0 stars | Face ID, Touch ID, Windows Hello, polkit | Optional Phase 3 for app lock |
| nsh-firebase | nsh.dev/directory | 0 stars | Firebase services | Not needed. ArcNote is local-first |
| nsh-platform-miniprogram | https://github.com/huacnlee/nsh-platform-miniprogram | 45 stars | WeChat Mini Program platform | Not needed |
| nsh-platform-harmonyos | https://github.com/huacnlee/nsh-platform-harmonyos | 33 stars | HarmonyOS platform | Not needed |
| native-shell-with-ns | https://github.com/nstudio/native-shell-with-ns | 23 stars | NativeScript integration | Not needed |
| nsh-vue | https://github.com/Snoozyman/nsh-vue | 1 star | Vue single-file components for NSH | Not needed. ArcNote uses TSX |
| nsh-website-translates | https://github.com/native-shell/nsh-website-translates | n/a | Website translation data | Not needed |

## 6. Adoption plan by phase

### Phase 0: browser shell

- nshvm: pin NSH 0.9.0 with `.nsh_version`.
- nsh-directories: app data, cache, and default Vault locations.
- nsh-browsers: "Open in external browser" and browser import prompts.
- UI library: decide between nsh-longbridge and shadcn-nsh with the spike in section 1. Do not add nsh-shadcn.

### Phase 1: LLM Wiki core

- nsh-secure-storage: LLM API keys and OAuth tokens.
- nsh-gpu-lexer (optional): code block and Markdown source highlighting.
- nsh-fonts (optional): system font picker in theme settings.
- nsh-thinking-orbs (optional): Chat thinking indicator.

### Phase 2: Dia-style workspace and Wiki Graph

- nsh-graph: Wiki Graph.
- nsh-flow (optional): editable canvas or whiteboard if needed.
- nsh-ui-sdk (optional): contract tests and semantic agent bridge for QA.
- nsh-fonts: theme font picker.

### Phase 3: Agent and connectors

- nsh-oauth2: Notion, GitHub, Linear, and other connectors.
- nsh-biometrics (optional): app lock.
- a2ui-nsh (optional): agent-generated UI experiments.

## 7. Open decision

The UI library choice is the only decision that affects Phase 0 scaffolding. The recommendation is to spend one short spike on shadcn-nsh before writing the app shell. If shadcn-nsh renders the Dia Light and Dark themes correctly on macOS and its DockArea, TitleBar, Tabs, and Command components behave well, switch ArcNote's primary UI library to shadcn-nsh and port the theme into its theme.json and ThemeSpec. If the spike shows rendering or API problems, keep nsh-longbridge and build the missing shell pieces on nsh/base and nsh/desktop.

## 8. References

- NSH directory: https://nsh.dev/directory
- NSH modules: https://nsh.dev/modules
- nsh-shadcn: https://github.com/caoxing9/nsh-shadcn and https://caoxing9.github.io/nsh-shadcn/
- nsh-shadcn DESIGN.md: https://github.com/caoxing9/nsh-shadcn/blob/main/DESIGN.md
- shadcn-nsh: https://github.com/aningdev/shadcn-nsh and https://shadcn-nsh.aning.dev/
- shadcn-nsh architecture: https://shadcn-nsh.aning.dev/docs/architecture
- shadcn-nsh customizing: https://shadcn-nsh.aning.dev/docs/customizing
- nsh-longbridge: https://github.com/longbridge/nsh-longbridge
- nsh-longbridge components: https://longbridge.github.io/nsh-longbridge/components
- nsh-icon: https://github.com/native-shell/nsh-icon
- nsh-graph: https://github.com/JetSquirrel/nsh-graph
- nsh-flow: https://github.com/brilliantnz/nsh-flow
- nsh-browsers: https://github.com/AkaraChen/nsh-browsers
- nsh-directories: https://github.com/AkaraChen/nsh-directories
- nsh-secure-storage: https://github.com/SuperNSH/secure-storage
- nsh-fonts: https://github.com/AkaraChen/nsh-fonts
- nshvm: https://github.com/AkaraChen/nshvm
- nsh-ui-sdk: https://github.com/realmorrisliu/nsh-ui-sdk
- nsh-oauth2: https://github.com/longbridge/nsh-oauth2
