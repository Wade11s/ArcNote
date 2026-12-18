# ArcNote 架构

英文版本: [ARCHITECTURE.md](ARCHITECTURE.md)

## 技术栈确认

本机环境：`nsh 0.9.0`，`cargo 1.102.0`（huacnlee/cargo 0.103.0-3 分支），`rustc 1.99.1`（rustup stable），`uv 0.13.15`，`bun 1.4.5`，macOS 已安装 Dia.app 与 Obsidian.app。nsh-longbridge 要求 NSH 0.9，版本匹配。 2026-12-16 用 `nsh init --template mixed` 生成的最小应用在 cargo 分支与 rustc 1.99.1 下通过了 `nsh check` 与 `nsh test`。首次冷编译约 5 分钟。

| 层 | 选择 | 依据与约束 |
|---|---|---|
| UI 框架 | NSH 0.9.0，mixed 模式 | UI 用 TSX，保留热更新；重计算放 Rust nshm crate。macOS 14 或更高版本。 |
| 组件库 | shadcn-nsh 加 `src/ui/controls.tsx` | 由验证原型 R5 选定（D6）。shadcn-nsh 提供原生控件，应用用一套组合层实现按钮、列表行、卡片、通知、空状态与页面布局。共享比例位于 `src/ui/scales.ts`。两者只有 TSX，Rust 核心不导出组件。 |
| 图标 | nsh-icon 与 nsh-icon-lucide | 图标以矢量绘制，跟随文字颜色与尺寸，只把用到的图标打进包。需要时加 Phosphor 或 Tabler。 |
| 桌面窗口 | nsh/desktop | 提供 Window、自定义标题栏、应用菜单、全局快捷键与窗口状态。 |
| 网页内容 | NSH WebView | macOS 使用 WKWebView，Windows 使用 WebView2，Linux 使用 WebKitGTK。支持导航事件、前进后退、刷新、注入脚本、postMessage、下载事件和 incognito。 |
| 核心逻辑 | Rust crate，放在 `ext/` | `ext/arcnote-core` 负责 Vault、Markdown 解析、链接图、搜索、Git 与 Lint；`ext/arcnote-llm` 负责 LLM provider 与提示词；`ext/arcnote-native` 保留浏览器状态持久化与 raw 捕获。 |
| 存储 | 本地文件夹加应用数据 | Wiki 与笔记是普通 Markdown 文件夹；标签、Space、历史、窗口状态放本地数据库或 JSON。 |
| 目标平台 | macOS 优先 | Windows 放到后续阶段。Linux 不在 v1。 |

关键约束：

- NSH WebView 使用系统网页引擎，不是 Chromium。Dia 基于 Chromium M159，ArcNote 在 macOS 上是 WebKit。Chrome 专属站点、Chrome 扩展和 Chrome DevTools 协议不能按 Dia 的方式复刻。
- NSH WebView 的网站数据默认与应用共享。只有 `incognito` 创建独立的内存数据存储。Space 之间真正隔离登录状态，需要额外的数据存储能力或原生扩展，当前 API 不能直接做到。
- NSH 的 `WebView.evaluate` 在 iOS、Android、macOS 可用。Windows 与 Linux 不能评估页面脚本，只能通过注入脚本加 postMessage 传递数据。因此 macOS 优先也与页面上下文提取能力一致。
- Windows 的 WebView2 是子窗口，NSH 内容绘制在它上面时会被 WebView 遮住。弹窗、菜单和 Split 叠加层在 Windows 上需要额外处理。
- NSH 0.9.0 仍是 1.0 之前的版本。实现时先查 `.nsh/types` 和官方文档，不按其他框架的 API 类推。

模式选择：UI 与页面组合用 TSX，Vault 文件操作、Markdown 解析、链接图、搜索、Git 和 LLM 调用用 Rust。纯 TSX 会让文件与索引逻辑受 QuickJS 能力和性能限制。纯 Rust 会拖慢界面迭代，也失去 TSX 热更新和组件库的 TSX 体验。

UI 库决策：验证原型 R5 用两套库实现同一个浏览器外壳切片，选定 shadcn-nsh（D6）。它提供 TitleBar、DockArea、SplitView、Command、Dialog 与 token 主题契约，nsh-longbridge 没有 TitleBar、DockArea、SplitView，主题是靠 Customize 页面生成的 JSON 文件。不引入 nsh-shadcn。应用中只使用一套组件库。它的组件只在样式和文本表达式里读主题值，不要提前存到 const：组件函数体只执行一次。

安装方式在脚手架阶段执行：

```sh
nsh add github:aningdev/shadcn-nsh
nsh add nsh-icon
nsh add nsh-icon-lucide
nsh add nsh-browsers
nsh add github:AkaraChen/nsh-directories
```

## 数据形状

先确定数据形状，再写逻辑。

### Phase 0 浏览器状态

Phase 0 保存一个 Space、它的标签、一个带网页面板的 Split，以及浏览历史。`Pane.kind` 在 Phase 0 只有 `web`，下表里的其他类型留给 Phase 1 及以后。一个 Split 最多挂载四个 WebView（R1）。隐藏的标签保留 URL、标题与前进后退状态，卸载它的 WebView。

持久化文件是 `process.dataDir/browser-state.json`（通过 `capabilities.fs`）。应用在每次有意义的变更后防抖写入完整状态，启动时恢复。Phase 0 不读写 Vault。

```text
BrowserState
  version: 1
  activeSpaceId: Space.id
  spaces: list of Space
  history: list of HistoryEntry

HistoryEntry
  url
  title
  visitedAt

Space
  id
  name
  accent: token name, e.g. browser-add
  intensity: 0..1
  tabs: list of Tab
  split: Split

Tab
  id
  url
  title
  favicon
  groupId: null in Phase 0
  pinned: false in Phase 0
  splitId: Split.id

Split
  id
  name
  theme: token name or null
  layout: sizes as a list of fractions, one per pane
  panes: list of Pane

Pane
  id
  kind: web
  target: url
  state: scroll offset, canGoBack, canGoForward
```

读取 `browser-state.json` 时把它当外部输入：在边界解析，丢弃未知字段，文件缺失或格式错误时回退到全新状态。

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
  kind: web | chat | note | page | wiki | graph | sources | lint | brief
  target: url | note path | wiki path | conversation id | encoded page target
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
  content: WebTab | NoteTab | ChatTab | PageTab
  groupId
  pinned
  splitId
  paneId

WebTab
  kind: web
  url
  title
  favicon

NoteTab
  kind: note
  notePath
  title

ChatTab
  kind: chat
  conversationId
  title

PageTab
  kind: page
  page: home | library | wiki-index | wiki-page | sources | lint | graph | notes | chat-list | splits | recents | downloads | settings
  target: wiki path or selected source path, empty otherwise
  title
```

侧栏顶部行显示 Space 切换器，下方只有一个 Tabs 列表。快捷入口、Recents、Splits、Wiki、Notes、Chat、Captured、Downloads、外观设置和 Settings 都是通过 Tab 打开的页面，不再是侧栏区块。Library 页面是每个 Space 中的固定 Tab。Home 是首次启动和每个新标签的默认 Tab。

Tab 操作的可见性是 `src/app/Sidebar.tsx` 中以 `Tab.id` 索引的临时 UI 状态。`hoveredTab` 与 `focusedTab` 仅在行 hover 或键盘 focus-within 时挂载 Archive、Restore 和 Close。它们不改变 `Tab` 或 `BrowserState`，也不持久化。固定的 Library 行永远不挂载这些操作。

每个 Tab 默认在 pane 0 中作为页面打开。PageTab 映射到 `page` 面板，其 target 编码为 `page` 或 `page:target`。打开页面不会增加 Split 面板。Split 仍通过 Add > New Split、`⌘⇧S` 或 Splits 页面显式创建。Agent 对话使用 ChatTab 与 `chat` 面板。侧栏读取 `Tab.content`，确定图标、标题与目标。每个 Tab 指向一个 Pane。

Space 切换会调用 `src/wiki/vaultStore.ts` 注册的 Vault 刷新处理函数，使新 Space 打开自己的 Vault 根目录。Note 保存和 Chat 首条消息会更新对应 Tab 标题。固定的 Library Tab 不能关闭或归档。

## 边界规则

网页内容、页面脚本返回值和 LLM 输出都是外部输入。它们在进入 Vault 之前要经过校验与路径限制。

- `raw/` 只能新增，不能被 LLM 修改或删除。
- LLM 写入只允许 `wiki/`、`notes/`、`index.md`、`log.md`。
- 写入通过补丁或受限写文件工具完成，路径先规范化，再检查是否在允许目录内。
- 每次 ingest 产生一个 Git 提交。用户可以回滚整次操作。
- `WebView.evaluate` 的结果按不可信数据处理，不直接拼进系统提示词。
- LLM 的引用必须指向存在的 Wiki 页面或 Source。引用校验失败时，界面标出未验证。

## 目录

Phase 0 实现了 `src/app`、`src/browser`、`src/splits`、`src/ui` 与主题。Phase 1 增加了 `src/chat`、`src/wiki`、`src/notes`、`src/llm`、`ext/arcnote-core` 与 `ext/arcnote-llm`。`src/brief` 放到 Phase 4。

```text
ArcNote/
  nsh.json
  App.tsx
  src/
    app/            窗口、路由、Space 状态、页面 Tab、Pages.tsx
    browser/        标签、地址栏、WebView 面板
    splits/         Split 布局与面板
    chat/           Chat、上下文、引用
    wiki/           Wiki 页面、来源、Lint、Graph
    notes/          Markdown 编辑器
    llm/            LLM provider 设置与确定性模拟响应
    fixture/        empty、typical 与 extreme 应用及 Vault 构造器
    theme/          Dia 主题色板
    brief/          Daily Brief
    ui/             token、比例、共享控件、变体、gallery、诊断
  ext/
    arcnote-native/ 浏览器状态与 raw 捕获
    arcnote-core/   Vault nshm crate（paths、markdown、graph、search、git、vault）
    arcnote-llm/    LLM provider（pi、OpenAI 兼容、Anthropic、Ollama）与提示词
  design/
    dia-theme.json
    THEME.md
```

## 浏览器层

- 每个活动面板挂载一个 NSH WebView。后台标签保留 URL、标题、favicon、前进后退栈与滚动位置，切回时恢复。
- `onNavigationStateChange` 更新对应 Web 面板的加载状态与前进后退可用性。只有来自面板 0 的事件才更新活动标签的标题与 URL。
- 一个仅在当前会话存在的面板 ID 决定页面命令的目标。该 ID 缺失或失效时，`commandPane` 回退到面板 0。选择标签时也会重置到面板 0。这个 signal 不属于 `BrowserState`，不会持久化。`activePane(space)` 仍表示面板 0，因此 `ActiveTabMatchesPane` 保持不变。
- 页面 Tab 通过 `src/app/Pages.tsx` 中的 `PageHost` 在 pane 0 渲染。`HomePage` 从输入框启动 Chat，或打开 Chat、Note、Wiki 索引、Sources 页面。`LibraryPage` 列出被移走的区块并打开页面 Tab。Delete Split 是保存 Split 行上的直接操作。`SettingsPage` 包含外观、Space 颜色、Auto-archive、Vault 路径以及 LLM 与 Vault 对话框入口。
- Space 切换更新 `activeSpaceId`，把命令面板重置到 pane 0，并调用 Vault 刷新处理函数。Vault 层在加载新根目录前清除上一个 Space 的活动页面与错误状态。删除 Space 时先记录显式 `vaultPath`，使幸存 Space 不会继承被删除 Space 的根目录。侧栏背景使用 `spaceSidebarFill(space.accent)` 和四组 Space 渐变 token。
- `onDownload` 管理下载。`onError` 显示错误页。`incognito` 用于无痕窗口。
- 所有平台都用 `injectedJavaScript` 加 `postMessage` 提取。验证原型 R3 发现 `WebView.evaluate` 在 GitHub、MDN、Hacker News、X 与 YouTube 上被页面 CSP 拦截，而注入脚本到处都能运行。`evaluate` 保留为可用时的次要路径。
- 页面正文提取优先使用可读性算法，失败时回退到正文选择器或选区文本。正文由 canvas 渲染的页面（例如公开 Notion 页面）提取不到多少文本。
- 标签数量多时挂起后台 WebView，只保留状态。Split 同时挂载多个 WebView，R1 把每个 Split 的上限定为四个。R1 在 macOS 上测得 1、2、4 个 WebView 总内存分别为 183、236、305 MB，四个同时滚动保持 60 fps。
- macOS 上 NSH 弹出层、对话框与命令面板显示在 WebView 内容上方，并获得键盘焦点（R2）。

## Vault 与 LLM

- Vault 是普通文件夹，Markdown 文件是唯一事实来源。索引与链接图可以从文件重建。
- Rust 负责文件监听、解析、链接图、搜索、Git 提交与回滚。
- LLM provider 接口支持 OpenAI 兼容 API、Anthropic 与 Ollama，默认后端是本地 pi CLI（D16）。API Key 通过 nsh-secure-storage 存放在系统密钥库。
- LLM 调用不带工具：它读取 Schema、索引与上下文页面，返回 JSON 计划。计划里的文件写入经过 `Vault.apply_writes`，先按允许列表检查每个路径，再写入全部文件、追加日志并创建一次 Git 提交；校验错误时不写入任何文件。
- 上下文组装顺序：Schema 摘要、`index.md`、检索到的页面、当前网页内容、用户问题。超出预算时先裁剪网页正文，再裁剪低相关页面。
- 回答引用在写入界面前校验目标是否存在。

## 主题

颜色、字体、间距、动效、组件映射与主题应用方式只写在 `design/THEME_zh.md`。界面代码只读 token，不写十六进制颜色。`scripts/gen-theme.ts` 生成 `theme.json` 与 `src/theme/palette.ts`。`src/ui/scales.ts` 管理颜色以外的比例。`src/ui/controls.tsx` 是唯一的页面控件实现。

## UI 测量

`host.params.fixture` 选择确定性的 UI 数据。`src/fixture/config.ts` 接受 `scenario`、`diag`、`fakeLlm`、`llmDelayMs` 与 `variant`。`src/fixture/build.ts` 通过现有 Rust Vault API 创建新的浏览器状态与各 Space 的真实 Vault。场景包括 `empty`、`typical` 与 `extreme`，覆盖中英混合长标题、多标签、四窗格、大 Graph、历史与 Chat 长线程。`src/fixture/pages.ts` 提供离线 WebView HTML 与确定性失败页面。

启用 `fakeLlm` 时，`src/llm/fake.ts` 为 ingest、query、归档、lint 与 Note 编辑返回确定性 JSON。生产 provider 行为不变。启用 `diag` 时，`src/ui/diag.ts` 把焦点区域、控件焦点、Page 切换、当前与最大 WebView 数量写入应用存储。

真实 macOS 驱动位于 `.agents/skills/verify-arcnote/drive/ui-*.test.tsx`。运行 `bash scripts/ui-run.sh after` 采集 Page 矩阵、指针与键盘核心循环、焦点与无障碍数据、FPS、内存及设计变体。`bun run scripts/ui-report.ts` 比较 before 与 after 指标，并拒绝不完整的 after 运行。`bun run scripts/check-contrast.ts` 检查文档中的 token 组合。`src/ui/variant.ts` 选择 `compact`、`sections` 或推荐的 Library grid，不修改持久化浏览器状态。

## 参考来源

- Dia 官网：https://www.diabrowser.com/
- Dia Changelog：https://www.diabrowser.com/changelog
- Dia 1.62 Splits 更新：https://www.diabrowser.com/release-notes/latest
- Dia 1.57：https://www.diabrowser.com/release-notes/1-57-find-your-flow
- Dia 1.56：https://www.diabrowser.com/release-notes/1-56-make-yourself-at-home
- Dia Apps：https://www.diabrowser.com/apps
- Dia Security：https://www.diabrowser.com/security
- Karpathy LLM Wiki：https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f
- NSH 目录：https://nsh.dev/directory
- NSH 生态扫描：`docs/research/nsh-ecosystem-2026-12_zh.md`
- shadcn-nsh：https://github.com/aningdev/shadcn-nsh
- nsh-shadcn：https://github.com/caoxing9/nsh-shadcn
- NSH WebView 指南：https://nsh.dev/docs/web-view-and-video.md
- NSH WebView 模块：https://nsh.dev/modules/nsh-webview.md
- NSH Desktop 模块：https://nsh.dev/modules/nsh-desktop.md
- NSH macOS：https://nsh.dev/docs/macos.md
- nsh-longbridge 组件：https://longbridge.github.io/nsh-longbridge/components
- nsh-longbridge Customize：https://longbridge.github.io/nsh-longbridge/customize
- nsh-longbridge theming：https://github.com/longbridge/nsh-longbridge
- nsh-icon：https://github.com/native-shell/nsh-icon
- 用户提供的 Dia Light 截图：`design/reference/dia-light.png`
