# ArcNote 概念确认

英文版本: [CONCEPT.md](CONCEPT.md)

## 1. 目标与最小变更

目标是用 NSH 生态构建一款外观与交互接近 Dia Browser 的桌面应用，把 Dia 的浏览与工作区能力、Obsidian 与 Notion 的笔记能力、Karpathy 的 LLM Wiki 模式放进同一个产品。

本阶段的最小变更只包括技术栈确认、Dia 功能与更新分析、产品概念、信息架构、UI/UX 规范、可复用的 Dia 主题和待确认问题。应用代码尚未创建。

本阶段的产出：

- `design/dia-theme.json`：在 nsh-longbridge Customize 页面生成并验证的 Light 与 Dark 主题。
- `design/THEME.md` 与 `design/THEME_zh.md`：颜色、字体、间距、动效和组件映射规范。
- `design/screenshots/theme-light.png` 与 `theme-dark.png`：Customize 页面的主题预览截图。
- `docs/NSH_ECOSYSTEM.md` 与 `docs/NSH_ECOSYSTEM_zh.md`：NSH 生态扫描与 UI 库对比。
- `docs/ROADMAP.md` 与 `docs/ROADMAP_zh.md`：阶段计划、任务清单、验收标准与决策日志。
- 本文件与 `docs/CONCEPT.md`：产品概念与架构决策。

2026-12-16 已确认：

1. 产品名使用 ArcNote。
2. macOS 优先。v1 使用 NSH WebView，在 macOS 上是 WebKit。
3. Light 主题的蓝色已调亮。主题调整只通过 nsh-longbridge Customize 页面进行，`design/dia-theme.json` 从页面输出原样复制。
4. 第一个可演示版本只做浏览器外壳，LLM Wiki 放到后续阶段。
5. NSH 生态扫描建议在 Phase 0 脚手架前评估 shadcn-nsh，不引入 nsh-shadcn。

## 2. 技术栈确认

本机环境：`nsh 0.9.0`，`cargo 1.102.0`，macOS 已安装 Dia.app 与 Obsidian.app。nsh-longbridge 要求 NSH 0.9，版本匹配。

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

UI 库决策：当前基线是 nsh-longbridge。`docs/NSH_ECOSYSTEM.md` 的生态扫描建议在 Phase 0 脚手架前做一个短的 macOS 验证原型，对比 nsh-longbridge 与 shadcn-nsh。shadcn-nsh 拥有 nsh-longbridge 缺少的 TitleBar、DockArea、SplitView、Editor、Rich Editor、DiffView、Tree、DataTable 与 Chat 组件。不引入 nsh-shadcn。应用中只使用一套组件库。

安装方式在脚手架阶段执行：

```sh
nsh add github:longbridge/nsh-longbridge
nsh add nsh-icon
nsh add nsh-icon-lucide
```

## 3. Dia 分析

Dia 官网当前版本是 1.62.0（2026 年 12 月）。最近几个版本的功能方向清楚：

- 1.62.0：Splits 升级。顶部新增 Add 菜单，可把网页、Chat、Note 等加入 Split；支持拖拽标签、面板与任务，支持重排与最小化面板；创建 Split 时自动收集相关文档、会话与转录；Note 可被同一 Split 的其他面板读取和修改；Split 可命名并设置主题；加入 Autopilot 与定时 Routines。
- 1.61.0：非活动标签自动归档更频繁；Peek 展开到标签或 Split 的过渡动画；顶栏模式下点击 Space 圆点切换；关闭并删除已打开的固定标签；YouTube 标签预览控制；Chromium 升级到 M159。
- 1.57.0：标签组可嵌套，最多八层，子组继承父组颜色；Figma 可读写；Office 文件可附加到 Chat；可选择新标签是否打开在标签组内。
- 1.56.0：Profile 主题增加强度滑杆；链接按 Profile 自动归位并学习规则；Toast 匹配主题并支持快捷键显示；设置面板统一设计。
- 1.45.0 至 1.50.0：安全、Notion、Linear、Microsoft、工具集成与工作区外观。

值得借鉴的交互：

1. Space 与 Profile 的窗口结构。整高侧栏承载红绿灯、Space 标题、快捷入口、固定标签、最近标签和标签组；右侧是深色工具栏与内容区。侧栏颜色由 Space 主题决定，工具栏保持深色。
2. Splits 作为工作台。一个 Split 可以同时放网页、Chat、Note 和其他面板。Add 菜单是创建入口。Split 可命名、设主题、记忆布局。
3. 上下文主动到来。创建 Split 时自动收集相关页面、文档与线程，用户也可以手动固定或移除上下文。
4. Note 与 Split 互通。Note 不是孤立文档，同一 Split 的 Chat 或网页面板可以读取并更新它。
5. 标签组织。固定标签、标签组、嵌套组、自动归档、Peek 预览、链接规则。
6. Chat 作为工作入口。Chat 汇总多个来源并给出可分享的结果；回答可以转成页面、幻灯片或其他产物。
7. 隐私控制。Memory、个性化、追踪拦截、广告拦截、内容分享分别可控。

不照搬的部分：

- Chromium 引擎、Chrome 扩展、Chrome 企业策略。
- Figma、Notion、Slack 等第三方连接器。ArcNote v1 先把网页与本地 Wiki 做好。
- Autopilot 与 Routines 放到后续阶段。它们依赖稳定的 WebView 自动化与权限模型。
- Decks 与会议页放到后续阶段。Karpathy 的 Wiki 模式已经提到 Marp，后续可以从 Wiki 页面生成幻灯片。
- Windows 同步首发。v1 只做 macOS。

## 4. Karpathy LLM Wiki 模型

这一模型属于 Phase 1 及后续阶段。第一个演示版本不包含 Vault、Chat 或 Wiki。

Karpathy 在 2026 年 4 月发布 `llm-wiki` 文档，核心是把 LLM 从“每次查询都重新检索原文”改成“增量编译并维护一份持久 Wiki”。

三层结构：

- Raw sources：用户收集的原始资料，只读，是事实来源。网页、文章、论文、图片、数据文件都放这里。
- Wiki：LLM 生成并维护的 Markdown 文件目录，包含摘要、实体页、概念页、对比、总览与综合。LLM 创建页面、更新页面、维护交叉引用、标注矛盾。
- Schema：一份 `AGENTS.md` 或同类文档，规定目录结构、页面类型、命名、引用格式与工作流。用户和 LLM 共同演化这份 Schema。

三个操作：

- Ingest：新增来源进入 raw，LLM 阅读后写摘要页，更新索引，更新相关实体页与概念页，追加日志。一个来源可能改动十几个页面。
- Query：针对 Wiki 提问，LLM 先读索引，再读相关页面，给出带引用的回答。好的回答可以回写成 Wiki 新页面。
- Lint：定期检查页面矛盾、过期声明、孤立页面、缺失概念页、缺失交叉引用与资料缺口。

两个特殊文件：

- `index.md` 是内容目录，按类别列出每个页面、链接与一句话摘要。
- `log.md` 是只追加的时间线，记录 ingest、query、lint。固定前缀便于 grep。

Karpathy 的比喻是 Obsidian 是 IDE，LLM 是程序员，Wiki 是代码库。Wiki 本身是 Git 仓库，天然有版本历史与回滚。Graph view 用来观察连接结构。

ArcNote 的对应关系：

| LLM Wiki 概念 | ArcNote 中的实现 |
|---|---|
| Raw sources | 浏览器抓取的网页 Markdown、图片与元数据，放在 `vault/raw/`，只读 |
| Wiki | `vault/wiki/` 下的 Markdown 页面，由 LLM 维护，用户可读可改 |
| Schema | `vault/AGENTS.md`，可在设置中编辑 |
| Ingest | 当前标签页或选中内容执行“Ingest to Wiki” |
| Query | Chat 面板，回答带 Wiki 页面与原始来源引用 |
| File answer | 把 Chat 回答保存为 Wiki 页面并更新索引 |
| Lint | Wiki 的 Lint 视图，列出问题并给出修复建议 |
| index.md | `vault/index.md`，Wiki 首页的目录 |
| log.md | `vault/log.md`，时间线视图 |
| Graph view | Wiki 的 Graph 面板，后续阶段实现 |
| Git | 每次 ingest 自动提交，可查看历史与回滚 |
| Obsidian 兼容 | Vault 是普通 Markdown 文件夹，可直接用 Obsidian 打开 |

### 4.1 数据形状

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

### 4.2 边界规则

网页内容、页面脚本返回值和 LLM 输出都是外部输入。它们在进入 Vault 之前要经过校验与路径限制。

- `raw/` 只能新增，不能被 LLM 修改或删除。
- LLM 写入只允许 `wiki/`、`notes/`、`index.md`、`log.md`。
- 写入通过补丁或受限写文件工具完成，路径先规范化，再检查是否在允许目录内。
- 每次 ingest 产生一个 Git 提交。用户可以回滚整次操作。
- `WebView.evaluate` 的结果按不可信数据处理，不直接拼进系统提示词。
- LLM 的引用必须指向存在的 Wiki 页面或 Source。引用校验失败时，界面标出未验证。

## 5. 产品概念

一句话：ArcNote 是一款 Dia 式 AI 浏览器，浏览与对话会持续编译成一份由 LLM 维护的 Markdown Wiki。

四个角色：

- 浏览器负责采集。标签、Split、Space 和网页上下文是知识入口。
- Chat 负责编译。它读取当前页面、Split 上下文与 Wiki 索引，回答问题并把结果回写。
- Wiki 负责长期记忆。页面、链接、索引、日志与 Git 历史都在本地文件夹里。
- 用户负责选择来源、提出问题、修改 Schema。LLM 负责整理、交叉引用、标注矛盾和维护索引。

与 Dia 的差别：

- Dia 的 Chat 记忆和 Notes 更偏当前工作区。ArcNote 把每次浏览和问答沉淀到可读、可版本化、可迁移的 Wiki。
- Dia 的 Note 是工作区草稿。ArcNote 的 Note 是人类拥有的 Markdown，Wiki 是 LLM 维护的 Markdown，两者在同一个 Vault 里互相链接。
- ArcNote 不依赖云端知识库。Vault 是本地文件夹，可以离线阅读，可以用 Obsidian 打开，可以推到 Git 远端。

与 Obsidian 和 Notion 的差别：

- ArcNote 把浏览、抓取、编译、问答放在同一个窗口。用户不需要复制粘贴到另一个应用。
- ArcNote 的 Wiki 默认由 LLM 维护。用户不需要手工建立双链与目录。
- ArcNote 提供浏览器式的 Space、Split、标签组与工具栏，而不是文档式导航。

## 6. 信息架构与界面

第一个演示版本只实现 6.1 到 6.4，并且只包含网页面板：窗口、侧栏、工具栏、标签、地址栏、Space 与 Split 网页面板。Chat、Note、Wiki、Graph、Sources 与 Brief 放到后续阶段。

### 6.1 窗口结构

```text
┌────────────────────┬──────────────────────────────────────────────┐
│ 侧栏 220px         │ 工具栏 52px                                  │
│ 红绿灯  Space 标题  │ 后退 前进 刷新  地址栏  上下文  图标  + Add   │
│ 快捷入口            ├──────────────────────────────────────────────┤
│ Pinned             │                                              │
│ Recents            │ Split 工作区                                 │
│ Tab groups         │ 面板：Web / Chat / Note / Wiki / Graph       │
│ Splits             │ 每个面板有头部与标签条                        │
│ Wiki               │                                              │
│ Notes              │                                              │
│ Chat history       │                                              │
│ Settings           │                                              │
└────────────────────┴──────────────────────────────────────────────┘
```

侧栏占据窗口左侧全高，红绿灯位于侧栏顶部。工具栏从侧栏右边开始，延伸到窗口右侧。这个结构来自用户提供的 Dia Light 截图。

### 6.2 侧栏

侧栏从上到下：

1. Space 切换器。显示当前 Space 名称、主题色点与切换菜单。
2. 快捷入口。最多四个方形快捷按钮，对应常用 Space 或固定页面。
3. Pinned。固定标签与固定 Wiki 页面。
4. Recents。最近标签与最近 Wiki 页面。
5. Tab groups。标签组与嵌套组，显示颜色与数量。
6. Splits。已保存的 Split，显示名称与面板数量。
7. Wiki。入口包括 Index、Sources、Graph、Lint。
8. Notes。人类笔记列表。
9. Chat history。历史对话与已归档回答。
10. 底部是 Settings 与 Theme。

侧栏背景在 Light 下是 `#6496CF` 到 `#8FD3E2` 的竖向渐变，在 Dark 下是 `#17191A`。选中行使用 `browser-sidebar-selected` 胶囊。分组标题使用 `browser-sidebar-muted`。

### 6.3 工具栏

工具栏从左到右：

- 后退、前进、刷新。
- 地址栏。未聚焦时显示“域名 / 页面标题”的面包屑，聚焦时变成可输入的 Omnibox。输入网址直接导航，输入普通文本走搜索，输入 `?` 或 `wiki:` 走 Wiki 搜索与提问。
- 上下文按钮。显示当前 Split 收集的上下文数量，点击打开上下文列表。
- 右侧图标。Chat 开关、翻译、扩展位、Space 头像。
- `+ Add` 胶囊按钮。打开 Add 菜单，创建或扩展 Split。

工具栏背景在 Light 下是 `#181A1B`，在 Dark 下是 `#1D1F20`。`+ Add` 使用 `browser-add`，Light 为 `#046291`，Dark 为 `#872D4B`。

### 6.4 Split 工作区

Split 是 ArcNote 的主要工作区域。一个 Split 包含一个或多个面板，面板之间可拖拽调整大小。

面板类型：

- Web：NSH WebView，显示网页。
- Chat：对话面板，读取当前 Split 上下文与 Wiki。
- Note：Markdown 笔记，Write 与 Read 两种模式。
- Wiki：Wiki 页面，包含正文、属性、反向链接与来源。
- Graph：Wiki 链接图，后续阶段实现。
- Sources：当前 Space 的来源收件箱与已 ingest 来源。
- Brief：Daily Brief，显示 Wiki 变化、待处理来源与 Lint 结果。

Add 菜单项目：Webpage、Chat、Note、Wiki page、Sources、Brief。选择后在当前 Split 新建面板，或新建一个 Split。

面板头部包含类型图标、标题、面板菜单与关闭按钮。Split 可命名并选择主题。主题只改变 Split 的强调色与图标色，不改变全应用的 Light 与 Dark。

### 6.5 Chat 面板

Chat 面板从上到下：

- 上下文条。显示当前 Split 自动收集的页面、Wiki 页面与固定来源。每个 chip 可移除。
- 消息区。用户消息使用 `chat-user`，助手回答使用 `chat-assistant`。回答下方显示引用 chip。
- 引用预览。悬停引用显示 Wiki 页面摘要或来源信息，点击在 Split 中打开对应面板。
- 操作条。回答可以 File to Wiki、Create Note、Copy、Open in Split。
- 输入框。胶囊形，支持附件、@ 引用 Wiki 页面、/ 命令。`⌘Enter` 发送。

Chat 的系统提示词包含 Schema 摘要、`index.md` 与相关页面正文。回答必须带引用。引用指向不存在的页面时，界面显示未验证标记。

### 6.6 Wiki 页面

Wiki 页面视图：

- 顶部面包屑：Wiki / 类型 / 页面标题。
- 标题与属性行：类型、标签、更新时间、来源数量。
- 正文：Markdown 阅读视图，最大宽度 760px。
- 右侧或底部面板：反向链接、来源列表、变更历史。
- 操作：Edit、Ask about this page、Lint this page、Open source。

人类编辑 Wiki 页面时，界面显示“Human edit”标记。LLM 下一次 ingest 会保留人类修改，并在日志中记录合并结果。

### 6.7 Note 编辑器

v1 采用 Markdown 原生方案：

- Write 模式是等宽文本编辑器，支持 `[[wikilink]]` 补全、Markdown 语法高亮、`/` 插入模板。
- Read 模式渲染 Markdown，支持标题、列表、任务、代码块、引用、表格与 Wiki 链接。
- 属性区编辑 YAML frontmatter 中的 title、tags、links。
- 同一 Split 的 Chat 面板可以读取并修改当前 Note。修改以补丁形式展示，可撤销。

Notion 式块编辑器放到后续阶段。块编辑器需要完整的光标、选区、拖拽与输入法处理，在 NSH 中成本高，先保证 Markdown 写入与阅读体验。

### 6.8 命令面板与快捷键

`⌘K` 打开命令面板，可执行：

- 打开标签、打开 Wiki 页面、打开 Note。
- 切换 Space、切换 Split、切换主题。
- Ingest current page、Ask Wiki、Lint Wiki、New Note、New Split。
- 搜索全文。

快捷键：

| 快捷键 | 动作 |
|---|---|
| `⌘T` | 新标签 |
| `⌘W` | 关闭标签或面板 |
| `⌘L` | 聚焦地址栏 |
| `⌘K` | 命令面板 |
| `⌘⇧A` | 当前页面 Ingest to Wiki |
| `⌘⇧S` | 新建 Split |
| `⌘\` | 切换侧栏 |
| `⌘1` 到 `⌘9` | 切换 Space |
| `⌘Enter` | 发送 Chat 消息 |
| `⌘[` 与 `⌘]` | 后退与前进 |

### 6.9 Daily Brief

Daily Brief 对应 Dia 的 Morning Brief，但数据来自本地：

- 昨天以来 Wiki 新增与更新的页面。
- 待 ingest 的来源数量。
- Lint 发现的问题数量。
- 最近打开的标签与 Split。
- 后续接入日历与邮件后，再显示今日日程与未读邮件。

## 7. 核心交互流程

7.1 到 7.3 属于 Phase 1 及后续阶段。第一个演示版本只覆盖 7.4 与 7.5，并且只包含网页面板。

### 7.1 当前页面 Ingest 到 Wiki

1. 用户浏览网页，点击工具栏 `+ Add` 或按 `⌘⇧A`，选择 Ingest to Wiki。
2. 应用抓取页面标题、URL、正文 Markdown、选中文本与图片，写入 `raw/`，生成 Source 记录，状态为 inbox。
3. Chat 面板显示一条 Ingest 卡片，列出将要读取的 Schema、索引与相关页面。
4. LLM 阅读来源，先给出关键要点摘要。用户确认后，LLM 写入摘要页，更新实体页与概念页，更新 `index.md`，追加 `log.md`。
5. 应用创建一个 Git 提交，卡片显示“Touched N pages”，列出改动页面与新增链接。
6. 用户点击页面在 Split 中打开，或撤销整次 ingest。

### 7.2 向 Wiki 提问

1. 用户在 Chat 输入问题，或选中网页文本后点击 Ask。
2. Chat 收集上下文：当前页面、Split 上下文、`index.md`、检索到的 Wiki 页面。
3. LLM 先读索引，再读页面，输出带引用的回答。
4. 引用 chip 指向 Wiki 页面、Source 或网页。点击引用在 Split 中打开对应面板。
5. 用户点击 File to Wiki，回答变成新页面，更新索引与日志，产生 Git 提交。

### 7.3 Lint Wiki

1. 用户在 Wiki 的 Lint 视图点击 Run Lint，或由 Routine 定时触发。
2. LLM 扫描所有 Wiki 页面，检查矛盾、过期声明、孤立页面、缺失概念页、缺失交叉引用与资料缺口。
3. 结果按严重程度列出。每项包含涉及页面、证据与建议修复。
4. 用户选择修复项，LLM 写入补丁，产生 Git 提交。未修复项保留在列表中。

### 7.4 Split 工作流

1. 用户点击 `+ Add`，选择 Webpage、Chat、Note 或 Wiki page。
2. 新面板出现在当前 Split，或新建 Split。
3. 创建 Split 时，应用根据当前页面与 Wiki 检索结果自动收集上下文，显示为上下文 chip。
4. 用户拖拽面板边缘调整大小，拖拽标签到另一面板创建 Split，最小化面板。
5. 用户命名 Split 并选择主题。Split 布局保存到本地，下次一键打开。
6. Note 面板与 Chat 面板可以互相读写。Chat 修改 Note 时显示补丁与撤销。

### 7.5 Space 切换

1. 用户点击 Space 名称或按 `⌘1` 到 `⌘9`。
2. 侧栏渐变与内容区交叉淡入。标签、Split、Chat 历史、Wiki 根目录切换到新 Space。
3. v1 的 Space 切换组织、主题与 Wiki。独立登录状态受 NSH WebView 数据存储限制，见第 9 节。

## 8. 技术架构

Phase 0 实现 `src/app`、`src/browser`、`src/splits`、`src/ui` 与主题。`src/chat`、`src/wiki`、`src/notes`、`src/brief` 与 `ext/arcnote-core` 放到 Phase 1。

### 8.1 目录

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

### 8.2 浏览器层

- 每个活动面板挂载一个 NSH WebView。后台标签保留 URL、标题、favicon、前进后退栈与滚动位置，切回时恢复。
- `onNavigationStateChange` 更新标签标题、URL、加载状态与前进后退可用性。
- `onDownload` 管理下载。`onError` 显示错误页。`incognito` 用于无痕窗口。
- macOS 使用 `WebView.evaluate` 提取正文、选中文本与元数据。Windows 与 Linux 通过 `injectedJavaScript` 加 `postMessage` 回传。
- 页面正文提取优先使用可读性算法，失败时回退到正文选择器或选区文本。
- 标签数量多时挂起后台 WebView，只保留状态。Split 同时挂载多个 WebView，需要限制每个 Split 的 WebView 数量。

### 8.3 Vault 与 LLM

- Vault 是普通文件夹，Markdown 文件是唯一事实来源。索引与链接图可以从文件重建。
- Rust 负责文件监听、解析、链接图、搜索、Git 提交与回滚。
- LLM provider 接口支持 OpenAI 兼容 API、Anthropic 与 Ollama。默认使用用户自己的 Key 或本地 Ollama。
- 工具循环提供受限工具：读文件、搜索、写补丁、更新索引、追加日志、创建提交。工具只允许访问 Vault 内的允许路径。
- 上下文组装顺序：Schema 摘要、`index.md`、检索到的页面、当前网页内容、用户问题。超出预算时先裁剪网页正文，再裁剪低相关页面。
- 回答引用在写入界面前校验目标是否存在。

### 8.4 主题

`nsh.json` 的 `"theme"` 指向 `design/dia-theme.json`。Light 主题按用户提供的 Dia 截图实现，并把蓝色调亮：蓝色渐变侧栏、深色工具栏与蓝色 `+ Add`。Dark 主题沿用本机 Dia 深色截图的炭黑外观与莓红 `+ Add`。主题调整只通过 nsh-longbridge Customize 页面进行，JSON 文件从页面输出原样复制，不手改。Space 强调色通过 `ThemeScope` 覆盖 `browser-add`、`browser-sidebar-selected` 等应用 token。界面代码只读 token，不写十六进制颜色。

## 9. 范围与阶段

任务清单、验收标准与状态记录在 `docs/ROADMAP.md` 与 `docs/ROADMAP_zh.md`。

### Phase 0：浏览器外壳（第一个演示版本）

- NSH mixed 项目脚手架、nsh-longbridge 或验证原型通过后的 shadcn-nsh、nsh-icon。
- nshvm、nsh-directories、nsh-browsers。
- 窗口与自定义标题栏、侧栏、工具栏、Light 与 Dark 主题。
- WebView 标签、地址栏、前进后退、刷新、下载、历史。
- Space 的组织、主题与切换。
- Split 工作区与网页面板，Add 菜单先支持 Webpage。
- 命令面板与快捷键。
- 本阶段不做 Vault、LLM、Wiki、Chat 与 Notes。

### Phase 1：LLM Wiki 核心

- Vault 结构、`AGENTS.md` 默认 Schema、Markdown 解析、链接图、搜索。
- 当前页面 Ingest 到 `raw/`，LLM 生成与更新 Wiki 页面。
- Wiki 页面、来源列表、反向链接、`index.md`、`log.md`。
- Chat 面板带引用的问答，File to Wiki。
- Note 编辑器，包含 Write 与 Read 两种模式。
- Lint 视图与一键修复。
- Git 自动提交、历史与回滚。
- nsh-secure-storage 保存 LLM API Key。
- 用 Obsidian 打开 Vault 验证兼容性。

### Phase 2：Dia 式工作区

- Split 中加入 Chat 与 Note 面板，命名 Split 与主题，自动收集上下文。
- 嵌套标签组、自动归档、Peek 预览。
- Daily Brief。
- Routines：定时 Ingest、定时 Lint。
- 用 nsh-graph 实现 Wiki Graph。
- 可选 nsh-gpu-lexer、nsh-fonts 与 nsh-thinking-orbs。

### Phase 3：Agent 与连接器

- Autopilot：在 WebView 中点击、填表、导航，执行前确认。
- Live sources：GitHub、Notion、Linear 等来源的变更进入收件箱。
- 用 nsh-oauth2 接入 Notion、GitHub、Linear 连接器。
- 从 Wiki 生成 Deck。
- 移动端与 Windows。

### v1 不做

- Chromium 引擎与 Chrome 扩展。
- 云端同步服务与团队协作。
- 密码管理器与支付。
- Windows 首发。
- 完整的 Notion 式块编辑器。
- 第三方连接器。

## 10. 风险与待确认

### 风险

| 风险 | 影响 | 应对 |
|---|---|---|
| NSH WebView 是 WebKit，不是 Chromium | 部分站点行为不同，不能装 Chrome 扩展 | 明确 v1 是 WebKit 浏览器；先验证目标站点；后续评估原生 Chromium 组件 |
| WebView 网站数据共享 | Space 之间无法隔离登录状态 | v1 把 Space 定义为组织、Wiki 与主题；无痕用 incognito；隔离登录等 NSH 提供数据存储 API 或自建原生组件 |
| Windows WebView2 子窗口遮挡 | 菜单与弹窗在 Windows 上被网页盖住 | macOS 优先；Windows 阶段改用原生弹层或 WebView2 合成方案 |
| NSH 0.9 仍在演进 | API 变化导致返工 | 锁定版本；实现前查 `.nsh/types` 与 release notes；保持 Rust 核心与 UI 解耦 |
| 多 WebView 内存占用 | 多标签与多面板 Split 卡顿 | 后台标签挂起；限制 Split 的 WebView 数量；记录内存数据 |
| Markdown 编辑器体验 | 富文本编辑成本高 | 先做 Write 与 Read 两种模式；块编辑器后置 |
| UI 库覆盖不足 | nsh-longbridge 缺少 TitleBar、DockArea、SplitView、Editor、DiffView 与 Chat 组件 | Phase 0 前做 macOS 验证原型，对比 nsh-longbridge 与 shadcn-nsh，只选一套库 |
| LLM 输出改动 Vault | 错误修改或路径越界 | 路径白名单；补丁预览；Git 提交；一键回滚；引用校验 |
| LLM 成本与隐私 | 长文与多次 ingest 消耗大 | 默认 BYOK 或 Ollama；上下文预算；Ingest 前显示将要读取的范围 |

### 已确认决策

- 产品名：ArcNote。
- 平台：macOS 优先。v1 使用 NSH WebView，在 macOS 上是 WebKit。
- Light 主题：蓝色已通过 Customize 页面调亮。Dark 主题：炭黑外观与莓红 `+ Add`。
- 第一个演示版本：只做浏览器外壳，LLM Wiki 放到后续阶段。

### 剩余待确认问题

1. UI 库：保留 nsh-longbridge，还是验证原型通过后切换到 shadcn-nsh。建议做验证原型，通过就切换。
2. 第一个演示版本的细节：是否包含 Split 网页面板与 Add 菜单的 Webpage 项，还是只做标签与 Space。建议包含 Split 网页面板，因为它是 Dia 外壳的一部分。
3. Note 编辑器：先做 Markdown Write 与 Read，块编辑器后置。建议是。
4. LLM 访问：默认 BYOK 加本地 Ollama。建议是。
5. Vault：每个 Space 独立一个文件夹。建议是。

## 11. 参考来源

- Dia 官网：https://www.diabrowser.com/
- Dia Changelog：https://www.diabrowser.com/changelog
- Dia 1.62 Splits 更新：https://www.diabrowser.com/release-notes/latest
- Dia 1.57：https://www.diabrowser.com/release-notes/1-57-find-your-flow
- Dia 1.56：https://www.diabrowser.com/release-notes/1-56-make-yourself-at-home
- Dia Apps：https://www.diabrowser.com/apps
- Dia Security：https://www.diabrowser.com/security
- Karpathy LLM Wiki：https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f
- NSH 目录：https://nsh.dev/directory
- NSH 生态扫描：docs/NSH_ECOSYSTEM.md 与 docs/NSH_ECOSYSTEM_zh.md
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
- 用户提供的 Dia Light 截图：`/var/folders/st/mclynzq1739d20ft0npp79gr0000gn/T/rex-clipboard-69CE2394-66BE-413E-98E3-5774C937C155.png`
