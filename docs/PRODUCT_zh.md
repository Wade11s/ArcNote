# ArcNote 产品

英文版本: [PRODUCT.md](PRODUCT.md)

## 产品概念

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

## Karpathy LLM Wiki 模型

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

## 信息架构与界面

第一个演示版本只实现窗口结构、侧栏、工具栏与 Split 工作区，并且只包含网页面板：窗口、侧栏、工具栏、标签、地址栏、Space 与 Split 网页面板。Chat、Note、Wiki、Graph、Sources 与 Brief 放到后续阶段。

### 窗口结构

```text
┌────────────────────┬──────────────────────────────────────────────┐
│ 侧栏 220px         │ 工具栏 52px                                  │
│ 红绿灯             │ 后退 前进 刷新  地址栏  Capture  + Add        │
│ 开关  Space 名称   ├──────────────────────────────────────────────┤
│ Tabs               │ 默认主页或当前 Tab 页面                       │
│  Library（固定）   │ Ask anything...                              │
│  Home              │ + Add tabs or files                          │
│  Web / Note / Chat │ Chat  Note  Wiki  Sources                    │
│  页面 Tab          │                                              │
└────────────────────┴──────────────────────────────────────────────┘
```

侧栏占据窗口左侧全高，红绿灯位于侧栏顶部。工具栏从侧栏右边开始，延伸到窗口右侧。这个结构来自用户提供的 Dia Light 截图。

### 侧栏

侧栏只显示 Space 切换器和 Tabs。默认宽度 220px，可在 200px 到 360px 之间调整。行高 32px。

1. 顶部行。macOS 红绿灯、侧栏开关和当前 Space 名称位于同一行。Space 名称是这里唯一的标签。点击后打开 Space 选项框，用于切换、重命名、删除或新增 Space。每个 Space 有自己的侧栏渐变，颜色由强调色决定：Light 下为 Blue、Rose、Violet、Green，Dark 下为带色调的炭黑渐变。
2. Tabs。一个简洁的列表包含所有 Tab：固定的 Library Tab、Home Tab、Web 页面、Markdown Note、Agent 对话，以及 Wiki、Sources、Lint、Graph、Notes、Chat、Splits、Recents、Downloads、Settings 页面 Tab。每行显示类型图标、标题与选中状态。归档或恢复和关闭操作仅在指针悬停该行或键盘焦点位于行内时显示。Tab 可从该行进入已显示的操作。固定的 Library Tab 不能关闭或归档。

快捷入口、Recents、Splits、Wiki、Notes、Chat、Captured、Downloads、外观设置和 Settings 不再作为独立侧栏区块出现。它们的内容作为页面 Tab 打开，操作位于所属页面内。Delete Split 保持为保存 Split 行上的直接操作。

每个 Tab 默认在 pane 0 中作为页面打开。打开页面不会增加 Split 面板。选择 Tab 会在 pane 0 显示其内容。Split 仍通过 Add > New Split、`⌘⇧S` 或 Splits 页面显式创建。Web 面板不在页面上方显示标签条。

点击面板或将键盘焦点移入面板时，该面板成为页面命令的目标。Back、Forward、Reload、Capture、地址栏与对应快捷键都作用于这个面板。选择侧栏标签会把目标切回始终显示活动标签内容的 pane 0。Capture 显示带 Show Sources 的结果卡片；捕获的来源在 Sources 页面中选中。Captured 不再是侧栏区块。

侧栏背景使用 `design/THEME_zh.md` 中当前 Space 的渐变 token。选中行使用 `browser-sidebar-selected`，次要文字使用 `browser-sidebar-muted`。

### 主页

Home 是首次启动和每个新标签的默认页面。它显示居中的输入框，占位文字为 `Ask anything...`，带 `+ Add tabs or files` 控件和四个快捷操作：Chat、Note、Wiki、Sources。Schedule 与 Autopilot 属于 Phase 4 功能，不在本页面中。

提交输入框会以该问题新建一个 Agent 对话 Tab。`+ Add tabs or files` 列出打开的 Tab、Wiki 页面、Note 和 Sources，并把所选项加入当前 Space 的上下文 chip。快捷操作会新建 Chat 或 Note Tab，或打开 Wiki 索引、Sources 页面。

### Library 页面

Library 页面是固定的 Library Tab。顶部 Grid 让窄窗口也能到达所有目标与新建操作。下方每个区块最多显示五个 Wiki 页面、Note 或 Chat 线程，完整列表位于各自 Page。行打开页面 Tab。Splits 区块和 Splits 页面把 Delete Split 直接放在每个保存 Split 行上。

### 工具栏

工具栏从左到右：

- 后退、前进、刷新。
- 地址栏。未聚焦时显示域名，宽度足够时也显示页面标题面包屑。聚焦后变成可编辑 Omnibox。输入网址直接导航，输入普通文本走搜索，输入 `?` 或 `wiki:` 走 Wiki 搜索与提问。
- 上下文按钮。显示当前 Split 收集的上下文数量，点击打开上下文列表。
- 右侧图标。Chat 开关、翻译、扩展位、Space 头像。
- `+ Add` 胶囊按钮。打开 Add 菜单：Webpage、Chat、Note、Wiki page、Sources、Lint、Graph、New tab（Home）、New Split（显式面板）和 New Space。页面项打开页面 Tab；只有 New Split 增加面板。

工具栏使用 `browser-chrome`，在 Light 与 Dark 下都是深色。`+ Add` 使用 `browser-add`，即 Space 强调色，Light 为蓝色，Dark 为莓红。色值见 `design/THEME_zh.md`。

### Split 工作区

Split 是 ArcNote 的主要工作区域。一个 Split 包含一个或多个面板，面板之间可拖拽调整大小。

pane 0 中的页面 Tab：

- Home：默认新标签页面。
- Library：Wiki、Notes、Chat、Splits、Recents、Downloads 与 Settings 的固定入口页面。
- Web：NSH WebView，显示网页。
- Note：Markdown 笔记，Write 与 Read 两种模式。
- Chat：带上下文 chip 与引用的 Agent 对话。
- Wiki：Wiki 索引或 Wiki 页面，包含正文、属性、反向链接与来源。
- Graph：Wiki 链接图。
- Sources：当前 Space 的来源收件箱与已 ingest 来源。每张卡片的主要元数据行保留 Source 域名与捕获时间。
- Lint：Wiki Lint 结果。
- Notes、Chat 列表、Splits、Recents、Downloads、Settings：列表或设置页面。

显式 Split 面板：

- Web、Chat、Note、Wiki、Sources、Lint、Graph。
- Brief：Daily Brief，显示 Wiki 变化、待处理来源与 Lint 结果，属于 Phase 4。

Split 通过 Add > New Split、`⌘⇧S` 或 Splits 页面显式创建。Splits 页面列出当前面板，允许增加面板、保存、重命名、打开和删除已保存 Split，并设置 Split 主题。

面板头部包含类型图标、标题、面板菜单与关闭按钮。Split 可命名并选择主题。主题只改变 Split 的强调色与图标色，不改变全应用的 Light 与 Dark。

### Chat 面板

Chat 面板从上到下：

- 上下文条。显示当前 Split 自动收集的页面、Wiki 页面与固定来源。每个 chip 可移除。
- 消息区。用户消息使用 `chat-user`，助手回答使用 `chat-assistant` 和 `chat-assistant-border` 边界。回答下方显示引用 chip。
- 引用预览。悬停引用显示 Wiki 页面摘要或来源信息，点击在 Split 中打开对应面板。
- 操作条。回答可以 File to Wiki、Create Note、Copy、Open in Split。
- 输入框。胶囊形，支持附件、@ 引用 Wiki 页面、/ 命令。`⌘Enter` 发送。

Chat 的系统提示词包含 Schema 摘要、`index.md` 与相关页面正文。回答必须带引用。引用指向不存在的页面时，界面显示未验证标记。

### Wiki 页面

Wiki 页面视图：

- 顶部面包屑：Wiki / 类型 / 页面标题。
- 标题与属性行：类型、状态与标签。
- 正文：Markdown 阅读视图，最大宽度 760px，Wiki 链接以可读链接显示。
- 底部检查区：Backlinks、Sources 与 History 共用一条紧凑标签栏和内容区。
- 操作：Edit、Ask about this page、Lint this page、Open source。窄面板中的操作条可横向滚动。

人类编辑 Wiki 页面时，界面显示“Human edit”标记。LLM 下一次 ingest 会保留人类修改，并在日志中记录合并结果。

### Note 编辑器

v1 采用 Markdown 原生方案：

- Write 模式是等宽文本编辑器，支持 `[[wikilink]]` 补全、Markdown 语法高亮、`/` 插入模板。
- Read 模式渲染 Markdown，支持标题、列表、任务、代码块、引用、表格与 Wiki 链接。
- 属性区编辑 YAML frontmatter 中的 title 与 tags，宽度允许时两个字段同行。
- `⌘S` 保存当前 Note 或 Wiki 页面。Note 保存后打开 Read 模式，让键盘焦点离开 Markdown 编辑器。Tab 仍用于 Markdown 缩进。
- 同一 Split 的 Chat 面板可以读取并修改当前 Note。修改以补丁形式展示，可撤销。

Notion 式块编辑器放到后续阶段。块编辑器需要完整的光标、选区、拖拽与输入法处理，在 NSH 中成本高，先保证 Markdown 写入与阅读体验。

### 命令面板与快捷键

`⌘K` 打开命令面板，可执行：

- 打开 Home、Library、Wiki、Notes、Chat、Splits、Recents、Downloads、Sources、Lint、Graph 或 Settings 页面。
- 打开已有标签、Wiki 页面、Note 或 Chat。
- 切换 Space、切换 Split、切换主题。
- Ingest current page、Ingest first inbox Source、Confirm ingest plan、Ask Wiki、Lint Wiki、New Note、New Split。
- 搜索全文。

快捷键：

| 快捷键 | 动作 |
|---|---|
| `⌘T` | 新标签 |
| `⌘W` | 关闭标签或面板 |
| `⌘L` | 聚焦地址栏 |
| `⌘K` | 命令面板 |
| `⌘⇧A` | 将当前页面捕获到 `raw/` |
| `⌘S` | 保存当前 Note 或 Wiki 页面，Note 保存后打开 Read 模式 |
| `⌘⇧S` | 新建 Split |
| `⌘\` | 切换侧栏 |
| `⌘,` | 打开 Settings 页面 |
| `⌘1` 到 `⌘9` | 切换 Space |
| `⌘Enter` | 发送 Chat 消息 |
| `⌘[` 与 `⌘]` | 后退与前进 |

### Daily Brief

Daily Brief 对应 Dia 的 Morning Brief，但数据来自本地：

- 昨天以来 Wiki 新增与更新的页面。
- 待 ingest 的来源数量。
- Lint 发现的问题数量。
- 最近打开的标签与 Split。
- 后续接入日历与邮件后，再显示今日日程与未读邮件。

## 核心交互流程

Ingest、提问与 Lint 三个流程属于 Phase 1 及后续阶段。第一个演示版本只覆盖 Split 工作流与 Space 切换，并且只包含网页面板。

### 当前页面 Ingest 到 Wiki

1. 用户浏览网页，点击工具栏 `+ Add` 或按 `⌘⇧A`，选择 Ingest to Wiki。
2. 应用抓取页面标题、URL、正文 Markdown、选中文本与图片，写入 `raw/`，生成 Source 记录，状态为 inbox。
3. Chat 面板显示一条 Ingest 卡片，列出将要读取的 Schema、索引与相关页面。
4. LLM 阅读来源，先给出关键要点摘要。用户确认后，LLM 写入摘要页，更新实体页与概念页，更新 `index.md`，追加 `log.md`。
5. 应用创建一个 Git 提交，卡片显示“Touched N pages”，列出改动页面与新增链接。
6. 用户打开页面 Tab，或撤销整次 ingest。

### 向 Wiki 提问

1. 用户在 Chat 输入问题，或选中网页文本后点击 Ask。
2. Chat 收集上下文：当前页面、Split 上下文、`index.md`、检索到的 Wiki 页面。
3. LLM 先读索引，再读页面，输出带引用的回答。
4. 引用 chip 指向 Wiki 页面、Source 或网页。点击引用打开对应页面 Tab。
5. 用户点击 File to Wiki，回答变成新页面，更新索引与日志，产生 Git 提交。

### Lint Wiki

1. 用户在 Wiki 的 Lint 视图点击 Run Lint，或由 Routine 定时触发。
2. LLM 扫描所有 Wiki 页面，检查矛盾、过期声明、孤立页面、缺失概念页、缺失交叉引用与资料缺口。
3. 结果按严重程度列出。每项包含涉及页面、证据与建议修复。
4. 用户选择修复项，LLM 写入补丁，产生 Git 提交。未修复项保留在列表中。

### Split 工作流

1. 用户点击 `+ Add` 并选择 New Split，或打开 Splits 页面。
2. 新面板出现在当前 Split。打开 Tab 或从 Library 打开页面不会创建 Split。
3. 用户从 Splits 页面增加面板，拖拽面板边缘调整大小，并从面板头部关闭面板。
4. 用户命名 Split、选择主题、保存，并在 Splits 页面或 Library 打开或删除已保存 Split。Delete Split 是保存行上的直接操作。
5. Note 面板与 Chat 面板可以互相读写。Chat 修改 Note 时显示补丁与撤销。

### Space 切换

指针悬浮在侧栏上时，触控板双指横向滑动切换到上一个或下一个 Space，与 Dia 一致。指针位于网页内容或其他面板上时，不触发 Space 切换。侧栏原有的纵向滚动保持不变。

1. 用户点击 Space 名称或按 `⌘1` 到 `⌘9`。Space 选项框用于切换、重命名、删除或新增 Space。
2. 侧栏渐变切换到新 Space 的颜色。标签、Split、Chat 历史与新 Space 的 Vault 一起切换。
3. v1 的 Space 切换组织、主题与 Wiki。独立登录状态受 NSH WebView 数据存储限制，见 `docs/ARCHITECTURE_zh.md` 的关键约束。
