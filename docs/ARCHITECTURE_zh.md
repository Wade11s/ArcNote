# ArcNote 架构

英文版本: [ARCHITECTURE.md](ARCHITECTURE.md)

## 技术栈确认

本机环境：`nsh 0.9.0`，`cargo 1.102.0`（huacnlee/cargo 0.103.0-3 分支），`rustc 1.99.1`（rustup stable），`uv 0.13.15`，`bun 1.4.5`，macOS 已安装 Dia.app 与 Obsidian.app。nsh-longbridge 要求 NSH 0.9，版本匹配。 2026-12-16 用 `nsh init --template mixed` 生成的最小应用在 cargo 分支与 rustc 1.99.1 下通过了 `nsh check` 与 `nsh test`。首次冷编译约 5 分钟。

| 层 | 选择 | 依据与约束 |
|---|---|---|
| UI 框架 | NSH 0.9.0，mixed 模式 | UI 用 TSX，保留热更新；重计算放 Rust nshm crate。macOS 14 或更高版本。 |
| 组件库 | nsh-longbridge | 官方社区组件库，作为 ArcNote 的 `ui` 层。已有 Button、ResizablePanelGroup、Tree、Tabs、Command、Dialog、Sheet、Toast、ScrollArea、DataTable 等组件。 |
| 图标 | nsh-icon 与 nsh-icon-lucide | 图标以矢量绘制，跟随文字颜色与尺寸，只把用到的图标打进包。需要时加 Phosphor 或 Tabler。 |
| 桌面窗口 | nsh/desktop | 提供 Window、自定义标题栏、应用菜单、全局快捷键与窗口状态。 |
| 网页内容 | NSH WebView | macOS 使用 WKWebView，Windows 使用 WebView2，Linux 使用 WebKitGTK。支持导航事件、前进后退、刷新、注入脚本、postMessage、下载事件和 incognito。 |
| 核心逻辑 | Rust crate，放在 `ext/` | Vault、Markdown 解析、链接图、搜索索引、Git、LLM 调用与工具循环放在 Rust。 |
| 存储 | 本地文件夹加应用数据 | Wiki 与笔记是普通 Markdown 文件夹；标签、Space、历史、窗口状态放本地数据库或 JSON。 |
| 目标平台 | macOS 优先 | Windows 放到后续阶段。Linux 不在 v1。 |

关键约束：

- NSH WebView 使用系统网页引擎，不是 Chromium。Dia 基于 Chromium M159，ArcNote 在 macOS 上是 WebKit。Chrome 专属站点、Chrome 扩展和 Chrome DevTools 协议不能按 Dia 的方式复刻。
- NSH WebView 的网站数据默认与应用共享。只有 `incognito` 创建独立的内存数据存储。Space 之间真正隔离登录状态，需要额外的数据存储能力或原生扩展，当前 API 不能直接做到。
- NSH 的 `WebView.evaluate` 在 iOS、Android、macOS 可用。Windows 与 Linux 不能评估页面脚本，只能通过注入脚本加 postMessage 传递数据。因此 macOS 优先也与页面上下文提取能力一致。
- Windows 的 WebView2 是子窗口，NSH 内容绘制在它上面时会被 WebView 遮住。弹窗、菜单和 Split 叠加层在 Windows 上需要额外处理。
- NSH 0.9.0 仍是 1.0 之前的版本。实现时先查 `.nsh/types` 和官方文档，不按其他框架的 API 类推。

模式选择：UI 与页面组合用 TSX，Vault 文件操作、Markdown 解析、链接图、搜索、Git 和 LLM 工具循环用 Rust。纯 TSX 会让文件与索引逻辑受 QuickJS 能力和性能限制。纯 Rust 会拖慢界面迭代，也失去 TSX 热更新和组件库的 TSX 体验。

UI 库决策：当前基线是 nsh-longbridge。`docs/research/nsh-ecosystem-2026-12_zh.md` 的生态扫描建议在 Phase 0 脚手架前做一个短的 macOS 验证原型，对比 nsh-longbridge 与 shadcn-nsh。shadcn-nsh 拥有 nsh-longbridge 缺少的 TitleBar、DockArea、SplitView、Editor、Rich Editor、DiffView、Tree、DataTable 与 Chat 组件。不引入 nsh-shadcn。应用中只使用一套组件库。

安装方式在脚手架阶段执行：

```sh
nsh add github:longbridge/nsh-longbridge
nsh add nsh-icon
nsh add nsh-icon-lucide
```

## 数据形状

先确定数据形状，再写逻辑。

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

## 边界规则

网页内容、页面脚本返回值和 LLM 输出都是外部输入。它们在进入 Vault 之前要经过校验与路径限制。

- `raw/` 只能新增，不能被 LLM 修改或删除。
- LLM 写入只允许 `wiki/`、`notes/`、`index.md`、`log.md`。
- 写入通过补丁或受限写文件工具完成，路径先规范化，再检查是否在允许目录内。
- 每次 ingest 产生一个 Git 提交。用户可以回滚整次操作。
- `WebView.evaluate` 的结果按不可信数据处理，不直接拼进系统提示词。
- LLM 的引用必须指向存在的 Wiki 页面或 Source。引用校验失败时，界面标出未验证。

## 目录

Phase 0 实现 `src/app`、`src/browser`、`src/splits`、`src/ui` 与主题。`src/chat`、`src/wiki`、`src/notes`、`src/brief` 与 `ext/arcnote-core` 放到 Phase 1。

```text
ArcNote/
  nsh.json
  App.tsx
  src/
    app/            窗口、路由、Space 状态
    browser/        标签、地址栏、WebView 面板
    splits/         Split 布局与面板
    chat/           Chat、上下文、引用
    wiki/           Wiki 页面、来源、Lint、Graph
    notes/          Markdown 编辑器
    brief/          Daily Brief
    ui/             应用组合组件
  ext/
    arcnote-core/   Rust nshm crate
      vault/        raw、wiki、notes、assets
      markdown/     解析、frontmatter、wikilink
      graph/        链接图、反向链接
      search/       索引与全文搜索
      git/          提交、历史、回滚
      llm/          provider、工具循环、提示词
  design/
    dia-theme.json
    THEME.md
  vault/            默认示例 Vault
```

## 浏览器层

- 每个活动面板挂载一个 NSH WebView。后台标签保留 URL、标题、favicon、前进后退栈与滚动位置，切回时恢复。
- `onNavigationStateChange` 更新标签标题、URL、加载状态与前进后退可用性。
- `onDownload` 管理下载。`onError` 显示错误页。`incognito` 用于无痕窗口。
- macOS 使用 `WebView.evaluate` 提取正文、选中文本与元数据。Windows 与 Linux 通过 `injectedJavaScript` 加 `postMessage` 回传。
- 页面正文提取优先使用可读性算法，失败时回退到正文选择器或选区文本。
- 标签数量多时挂起后台 WebView，只保留状态。Split 同时挂载多个 WebView，需要限制每个 Split 的 WebView 数量。

## Vault 与 LLM

- Vault 是普通文件夹，Markdown 文件是唯一事实来源。索引与链接图可以从文件重建。
- Rust 负责文件监听、解析、链接图、搜索、Git 提交与回滚。
- LLM provider 接口支持 OpenAI 兼容 API、Anthropic 与 Ollama。默认使用用户自己的 Key 或本地 Ollama。
- 工具循环提供受限工具：读文件、搜索、写补丁、更新索引、追加日志、创建提交。工具只允许访问 Vault 内的允许路径。
- 上下文组装顺序：Schema 摘要、`index.md`、检索到的页面、当前网页内容、用户问题。超出预算时先裁剪网页正文，再裁剪低相关页面。
- 回答引用在写入界面前校验目标是否存在。

## 主题

颜色、字体、间距、动效、组件映射与主题应用方式只写在 `design/THEME_zh.md`。界面代码只读 token，不写十六进制颜色。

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
