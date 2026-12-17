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
│ 红绿灯  Space 标题  │ 后退 前进 刷新  地址栏  上下文  图标  + Add   │
│ 快捷入口            ├──────────────────────────────────────────────┤
│ Tabs               │                                              │
│ Recents            │ Split 工作区                                 │
│ Splits             │ 面板：Web / Chat / Note / Wiki / Graph       │
│ Wiki               │ Web 面板没有标签条                            │
│ Notes              │                                              │
│ Chat               │                                              │
│ Settings           │                                              │
└────────────────────┴──────────────────────────────────────────────┘
```

侧栏占据窗口左侧全高，红绿灯位于侧栏顶部。工具栏从侧栏右边开始，延伸到窗口右侧。这个结构来自用户提供的 Dia Light 截图。

### 侧栏

侧栏从上到下：

1. Space 切换器。显示当前 Space 名称、主题色点与切换菜单。
2. 快捷入口。最多四个方形快捷按钮，对应常用 Space 或固定页面。
3. Tabs。Web、Note 与 Chat 标签共用一个列表，并显示类型图标。固定与归档状态保留在标签上。
4. Recents。Web 导航历史。
5. Splits。已保存的 Split，显示名称与面板数量。
6. Wiki。入口包括 Index、Sources、Graph、Lint。
7. Notes。人类笔记列表。行会创建或选中 Note 标签。
8. Chat。历史对话。行会创建或选中 Chat 标签。
9. 底部是 Settings 与 Theme。

侧栏标签表示内容，不只表示 Web 页面。标签可以表示 Web 页面、Markdown Note 或现有 Chat 面板中的 Agent 对话。每个标签显示内容类型与标题。选择标签时，在 Split 工作区激活对应内容。Web 面板不在页面上方显示自己的标签条。

点击面板或将键盘焦点移入面板时，该面板成为页面命令的目标。Back、Forward、Reload、Capture、地址栏与对应快捷键都作用于这个面板。选择侧栏标签会把目标切回始终显示活动标签内容的 pane 0。Captured 行会打开或复用 Sources 面板并选中对应来源，完整文件名可换行显示。

侧栏背景是 `browser-sidebar-top` 到 `browser-sidebar-bottom` 的竖向渐变。Dark 下两个 token 是同一种炭黑，侧栏呈纯色。色值见 `design/THEME_zh.md`。选中行使用 `browser-sidebar-selected` 胶囊。分组标题使用 `browser-sidebar-muted`。

### 工具栏

工具栏从左到右：

- 后退、前进、刷新。
- 地址栏。未聚焦时显示域名，宽度足够时也显示页面标题面包屑。聚焦后变成可编辑 Omnibox。输入网址直接导航，输入普通文本走搜索，输入 `?` 或 `wiki:` 走 Wiki 搜索与提问。
- 上下文按钮。显示当前 Split 收集的上下文数量，点击打开上下文列表。
- 右侧图标。Chat 开关、翻译、扩展位、Space 头像。
- `+ Add` 胶囊按钮。打开 Add 菜单，创建或扩展 Split。

工具栏使用 `browser-chrome`，在 Light 与 Dark 下都是深色。`+ Add` 使用 `browser-add`，即 Space 强调色，Light 为蓝色，Dark 为莓红。色值见 `design/THEME_zh.md`。

### Split 工作区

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
- 标题与属性行：类型、标签、更新时间、来源数量。
- 正文：Markdown 阅读视图，最大宽度 760px。
- 右侧或底部面板：反向链接、来源列表、变更历史。
- 操作：Edit、Ask about this page、Lint this page、Open source。

人类编辑 Wiki 页面时，界面显示“Human edit”标记。LLM 下一次 ingest 会保留人类修改，并在日志中记录合并结果。

### Note 编辑器

v1 采用 Markdown 原生方案：

- Write 模式是等宽文本编辑器，支持 `[[wikilink]]` 补全、Markdown 语法高亮、`/` 插入模板。
- Read 模式渲染 Markdown，支持标题、列表、任务、代码块、引用、表格与 Wiki 链接。
- 属性区编辑 YAML frontmatter 中的 title、tags、links。
- 同一 Split 的 Chat 面板可以读取并修改当前 Note。修改以补丁形式展示，可撤销。

Notion 式块编辑器放到后续阶段。块编辑器需要完整的光标、选区、拖拽与输入法处理，在 NSH 中成本高，先保证 Markdown 写入与阅读体验。

### 命令面板与快捷键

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
| `⌘⇧A` | 将当前页面捕获到 `raw/` |
| `⌘⇧S` | 新建 Split |
| `⌘\` | 切换侧栏 |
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
6. 用户点击页面在 Split 中打开，或撤销整次 ingest。

### 向 Wiki 提问

1. 用户在 Chat 输入问题，或选中网页文本后点击 Ask。
2. Chat 收集上下文：当前页面、Split 上下文、`index.md`、检索到的 Wiki 页面。
3. LLM 先读索引，再读页面，输出带引用的回答。
4. 引用 chip 指向 Wiki 页面、Source 或网页。点击引用在 Split 中打开对应面板。
5. 用户点击 File to Wiki，回答变成新页面，更新索引与日志，产生 Git 提交。

### Lint Wiki

1. 用户在 Wiki 的 Lint 视图点击 Run Lint，或由 Routine 定时触发。
2. LLM 扫描所有 Wiki 页面，检查矛盾、过期声明、孤立页面、缺失概念页、缺失交叉引用与资料缺口。
3. 结果按严重程度列出。每项包含涉及页面、证据与建议修复。
4. 用户选择修复项，LLM 写入补丁，产生 Git 提交。未修复项保留在列表中。

### Split 工作流

1. 用户点击 `+ Add`，选择 Webpage、Chat、Note 或 Wiki page。
2. 新面板出现在当前 Split，或新建 Split。
3. 创建 Split 时，应用根据当前页面与 Wiki 检索结果自动收集上下文，显示为上下文 chip。
4. 用户拖拽面板边缘调整大小，拖拽侧栏标签到另一面板创建 Split，最小化面板。
5. 用户命名 Split 并选择主题。Split 布局保存到本地，下次一键打开。
6. Note 面板与 Chat 面板可以互相读写。Chat 修改 Note 时显示补丁与撤销。

### Space 切换

指针悬浮在侧栏上时，触控板双指横向滑动切换到上一个或下一个 Space，与 Dia 一致。指针位于网页内容或其他面板上时，不触发 Space 切换。侧栏原有的纵向滚动保持不变。

1. 用户点击 Space 名称或按 `⌘1` 到 `⌘9`。
2. 侧栏渐变与内容区交叉淡入。标签、Split、Chat 历史、Wiki 根目录切换到新 Space。
3. v1 的 Space 切换组织、主题与 Wiki。独立登录状态受 NSH WebView 数据存储限制，见 `docs/ARCHITECTURE_zh.md` 的关键约束。
