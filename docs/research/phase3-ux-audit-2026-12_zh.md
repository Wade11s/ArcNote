# Phase 3 UI/UX 审计，2026 年 12 月

英文版本: [phase3-ux-audit-2026-12.md](phase3-ux-audit-2026-12.md)

本审计对应 `docs/ROADMAP.md` 的任务 3.1。它在真实的 macOS 窗口中，以 Light 和 Dark 两种外观走查 Phase 2 核心循环，记录每一个可用性、视觉和无障碍缺口。每个缺口都带截图和文件行号指针。研究文件已冻结。在任务 3.4 到 3.8 中修复这些缺口，并在 3.9 中验证结果。

任务 3.1 写的是打包版应用。`verify-arcnote` skill 把证明窗口定义为 `nsh test --target macos` 打开的开发宿主，因为打包版应用会写入真实数据目录。审计遵循该 skill。

## 范围与方法

审计通过 `nsh test --target macos` 驱动开发版应用，驱动文件是 `.agents/skills/verify-arcnote/drive/phase3-audit.test.tsx`。审计没有使用打包版应用，也没有使用 `~/Library/Application Support/com.arcnote.app/` 下的真实数据目录。每种外观都是一次全新的 `open()`，以 1280 × 820 打开 `App.tsx`，并把 `colorScheme` 设为 `light` 或 `dark`，所以每次运行都从一个 Space、一个标签页和一个面板开始。

两次运行走同一条路径，使用真实网络和真实的 pi 模型：

1. 浏览。打开 Add 菜单，打开第二个标签页，把 Split 填到四个网页面板，聚焦地址栏。
2. 捕获页面，添加 Sources 面板，预览 ingest 计划，确认 ingest。
3. 在 Wiki 面板中打开 ingest 后的页面，添加 Chat 面板，提一个带引用的问题，把答案归档到 Wiki。
4. 添加 Note，编辑，保存，切换到 Read 模式。
5. 悬停侧栏行和工具栏按钮，用 Tab 移动焦点，打开 Space 菜单，把侧栏滚动到底，打开命令面板和 Settings，加载一个失败页面，把窗口缩到最小尺寸 720 × 480。

在基线 `e8e54cf` 上，两种外观的每一步都通过。日志、浏览器状态和 Vault 副本在审计工作树的 `.pstack/verify-arcnote/last-run/` 中。60 张截图在 `design/screenshots/phase3-audit/` 中，命名为 `<appearance>-<step>-<name>.png`。文末的截图索引列出全部截图。有两处截图伪影不是缺口。每张截图的红绿灯按钮都是灰色的，因为测试窗口不是 key window。部分截图的侧栏是滚动过的，因为驱动在按下某一行之前把它滚进了可视区。

## 严重程度与任务映射

- **Blocking** 表示用户无法完成核心循环的某一步，或者某个控件唯一的界面看不到或够不到。
- **Non-blocking** 表示该步骤能完成，但有摩擦、困惑或与预期不符。
- Task 列写明负责修复的 Phase 3 任务。3.4 澄清导航、面板上下文、主操作和结果位置。3.5 把主题和 Design Guides 应用到布局、间距、排版、颜色、图标和组件。3.6 补齐各种状态。3.7 打磨动效。3.8 验证键盘、焦点、标签、对比度和缩放后的窗口。
- "Design Guides" 按章节引用 `.agents/skills/nsh-design-guides/references/design-guides.md`。"THEME" 按章节引用 `design/THEME.md`。本文只写 token 名，不写颜色值。

## 摘要

核心循环在 Light 和 Dark 下都能完成。审计发现 45 个缺口。其中 1 个是 blocking。地址栏的建议列表被工具栏裁掉，无法看到。

| 区域 | 缺口数 | Blocking |
|---|---|---|
| 浏览 | 7 | 1 |
| 捕获与 ingest | 6 | 0 |
| Chat 与归档 | 6 | 0 |
| Note 编辑 | 3 | 0 |
| Wiki 页面 | 3 | 0 |
| 侧栏与 Spaces | 12 | 0 |
| Settings、命令面板与窗口 | 4 | 0 |
| 横跨各处 | 4 | 0 |

三个主题贯穿这些缺口。文字和控件低于主题的最小尺寸。循环需要的选择、加载和成功状态缺失。在四个面板或最小窗口尺寸下，面板内容放不进面板。

## 浏览中的缺口

| ID | 用户看到什么 | 为什么是缺口 | 位置 | 截图 | 严重程度 | Task |
|---|---|---|---|---|---|---|
| P3-01 | 聚焦地址栏。地址栏下方出现一条白色细边。已打开的标签页、历史记录行和 "Search for …" 都在无障碍树中并能接受点击，但看不到任何一行。 | 建议列表是从地址栏选择标签页或历史记录的唯一途径。它的弹层开在 52pt 高的工具栏行内，被工具栏裁掉。Design Guides, Finishing checklist, Other states: popups share one surface and focus rings sit outside the clip. | `src/browser/Omnibox.tsx:139-152`, `src/browser/Toolbar.tsx:26-30` | [Light](../../design/screenshots/phase3-audit/light-05-omnibox.png), [Dark](../../design/screenshots/phase3-audit/dark-05-omnibox.png) | Blocking | 3.5 |
| P3-02 | 在 Light 下悬停 **Back**、**Forward**、**Reload** 或 **Capture**。按钮染上一层浅色底，接近白色的图标和文字随之消失。 | 组件库的悬停底色是 `accent` token，在 Light 下是浅色。工具栏的墨色是 `browser-chrome-foreground` 配 `browser-chrome`，在 Light 下是深色。图标与底色不满足对比度规则。Design Guides, Accessibility checklist: text and meaningful boundaries have sufficient contrast. Finishing checklist, Hover: the same treatment for every control of one kind. | `src/ui/primitives.tsx:20-35`, `src/browser/Toolbar.tsx:50-58` | [Capture](../../design/screenshots/phase3-audit/light-06-captured.png), [Reload](../../design/screenshots/phase3-audit/light-17c-hover-toolbar.png) | Non-blocking | 3.5 |
| P3-03 | 点击第三个面板，再按 **Reload** 或输入网址。刷新或导航的是第一个面板。**Capture** 读的也是第一个面板。 | 工具栏始终作用于第一个面板，而没有任何面板显示工具栏当前控制的是哪一个。Design Guides, Design thesis 5: state must be visible. Design review checklist 2: every action keeps its promise. | `src/app/store.ts:83`, `src/browser/Toolbar.tsx:20-47`, `App.tsx:37-40` | [Light](../../design/screenshots/phase3-audit/light-04-four-web-panes.png), [Dark](../../design/screenshots/phase3-audit/dark-04-four-web-panes.png) | Non-blocking | 3.4 |
| P3-04 | 四个面板时，第一个网页面板的头显示页面标题，另外三个显示原始网址。Sources、Wiki、Chat 和 Note 的头把标题缩成 "Wiki · N…" 或缩没了，按钮却保持完整尺寸。 | 头部按钮先占宽度，标题排在后面。非首个面板用网址而不是标题作标签。Design Guides, Finishing checklist, Alignment: repeated rows keep fixed lanes and a missing part does not move the rest. | `src/splits/Workspace.tsx:47-53`, `src/ui/PaneShell.tsx:26-47` | [网页面板](../../design/screenshots/phase3-audit/light-04-four-web-panes.png), [混合面板](../../design/screenshots/phase3-audit/light-14-four-panes.png) | Non-blocking | 3.4 |
| P3-05 | 标签条的行没有悬停、按下或焦点样式（代码）。两个标题相同的标签看起来一样。关闭按钮嵌在标签按钮里面。 | 标签行是带 button 角色的普通视图，favicon 字段从未绘制，关闭按钮嵌在另一个按钮里。Design Guides, Finishing checklist, Hover and Pressed: every pressable element answers hover and has a pressed state. Build each `ui` control on its `nsh/base` counterpart. 任务 3.2 会移除这条标签条。替代它的侧栏标签需要同样的状态。 | `src/browser/TabStrip.tsx:43-93`, `src/app/model.ts:31` | [Light](../../design/screenshots/phase3-audit/light-03-two-tabs.png) | Non-blocking | 3.6 |
| P3-06 | 按下地址栏。选中的网址是浅灰色压在浅色选区上，难以阅读。建议行的搜索图标位置是一个空框。 | 输入框在失焦时提交，没有取消，所以用户点击别处时草稿会被导航，Escape 也不会恢复网址（代码）。选区颜色没有保持文字可读。搜索图标是一个空视图。Design Guides, Interaction states: every state of every control is designed. | `src/browser/Omnibox.tsx:133-135`, `src/browser/Omnibox.tsx:180-186` | [Light](../../design/screenshots/phase3-audit/light-05-omnibox.png) | Non-blocking | 3.6 |
| P3-07 | 页面加载失败。错误视图显示原因、网址和 **Try again**。**Capture** 在错误视图上仍然可用。 | Capture 读取当前页面，会把错误视图捕获下来。Design Guides, Accessibility checklist: disabled and read-only states are distinguishable. | `src/browser/Toolbar.tsx:50-58`, `src/browser/WebPane.tsx:103-121` | [Light](../../design/screenshots/phase3-audit/light-23-web-error.png), [Dark](../../design/screenshots/phase3-audit/dark-23-web-error.png) | Non-blocking | 3.6 |

## 捕获与 ingest 中的缺口

| ID | 用户看到什么 | 为什么是缺口 | 位置 | 截图 | 严重程度 | Task |
|---|---|---|---|---|---|---|
| P3-08 | 按下 **Capture**。按钮附近没有任何变化。**CAPTURED** 行在侧栏末尾，位于可视区之下。屏幕上唯一的变化是 Sources 计数。 | 操作的结果没有显示在操作附近。Design Guides, Forms and settings: show the result near the action. Finishing checklist, Platforms and states of content. | `src/app/Sidebar.tsx:391-400`, `src/browser/Toolbar.tsx:50-58` | [按下后](../../design/screenshots/phase3-audit/light-06a-capture-press.png), [捕获后](../../design/screenshots/phase3-audit/light-06-captured.png) | Non-blocking | 3.6 |
| P3-09 | 滚动到 **CAPTURED**。文件名被截成 "example-dor"。这一行的按下处理函数是空的（代码）。 | 一行看起来像链接却什么也不做，而且它的附加信息被截断。Design review checklist 2: every action keeps its promise. | `src/app/Sidebar.tsx:394-400` | [Light](../../design/screenshots/phase3-audit/light-20-sidebar-bottom.png) | Non-blocking | 3.6 |
| P3-10 | 按下 **Ingest to Wiki**。按钮变暗，最长持续两分钟。文字不变，也没有进度。 | 唯一的加载状态是按钮禁用。Design Guides, Forms and settings: a loading treatment must represent actual waiting. Finishing checklist, Other states: disabled and loading are distinct. | `src/wiki/SourcesPane.tsx:62-68` | [Light](../../design/screenshots/phase3-audit/light-08a-ingest-planning.png), [Dark](../../design/screenshots/phase3-audit/dark-08a-ingest-planning.png) | Non-blocking | 3.6 |
| P3-11 | Sources 面板的头里 **Capture** 是主按钮，卡片里 **Ingest to Wiki** 也是主按钮。计划卡片再加第三个主按钮 **Confirm ingest**。 | 两个或三个主操作在一个面板上竞争。Design Guides, Components and composition: primary is reserved for the default commit. Finishing checklist, Color and surfaces: one primary action per surface. | `src/wiki/SourcesPane.tsx:33`, `src/wiki/SourcesPane.tsx:62-68`, `src/wiki/SourcesPane.tsx:88` | [Light](../../design/screenshots/phase3-audit/light-08-ingest-plan.png), [Dark](../../design/screenshots/phase3-audit/dark-08-ingest-plan.png) | Non-blocking | 3.5 |
| P3-12 | Sources 筛选 **All**、**Inbox**、**Ingested** 不显示选中项。每次按下后三个按钮看起来都一样。 | 选中状态哪里都没有画出来，无障碍树也不报告选中状态。Design Guides, Accessibility and keyboard: states are exposed, not only drawn. | `src/wiki/SourcesPane.tsx:29-33` | [Light](../../design/screenshots/phase3-audit/light-07-sources.png) | Non-blocking | 3.8 |
| P3-13 | 来源卡片显示 `raw/example-domain-2026….md · 2026-12-16T16:56:16.557Z`。计划卡片显示原始的 `Log:` 行。Wiki 页面显示 `[src:88f5…]`。 | 路径、id 和时间戳被当作界面文案显示。Design Guides, Interface language. Finishing checklist, Typography: monospace and identifiers belong to code, not to reading text. | `src/wiki/SourcesPane.tsx:52`, `src/wiki/SourcesPane.tsx:85`, `src/wiki/WikiPane.tsx:113` | [卡片](../../design/screenshots/phase3-audit/light-07-sources.png), [计划](../../design/screenshots/phase3-audit/light-08-ingest-plan.png) | Non-blocking | 3.4 |

## Chat 与归档中的缺口

| ID | 用户看到什么 | 为什么是缺口 | 位置 | 截图 | 严重程度 | Task |
|---|---|---|---|---|---|---|
| P3-14 | 按下 **Send**。面板仍然是空状态 "Ask the Wiki"。问题要到答案到达后才出现。头部仍然显示 "Chat · 0 threads"。唯一的忙碌信号是禁用的 **Send** 按钮上的 "…"。 | 用户消息在模型回答之后才加入。等待期间没有加载状态。Design Guides, Forms and settings: a loading treatment must represent actual waiting. THEME §7 列出的聊天消息动效缺失。 | `src/chat/ChatPane.tsx:95-107`, `src/wiki/operations.ts:221-247` | [Light](../../design/screenshots/phase3-audit/light-12a-chat-busy.png), [Dark](../../design/screenshots/phase3-audit/dark-12a-chat-busy.png) | Non-blocking | 3.6 |
| P3-15 | 四个面板时，答案比 Chat 面板高。**File to Wiki**、**Insert into Note** 和 **Copy** 只有滚动后才可见。归档后，"Filed wiki/…" 这一行是列表的最后一行，被输入区裁掉。新页面不会打开。 | 答案的主操作和结果的位置都在屏幕之外。Design Guides, Interaction states: make the result understandable before the click. Design review checklist 2. | `src/chat/ChatPane.tsx:70-88`, `src/chat/ChatPane.tsx:143-146` | [答案](../../design/screenshots/phase3-audit/light-12-chat-answer.png), [归档后](../../design/screenshots/phase3-audit/light-13-filed.png), [Dark](../../design/screenshots/phase3-audit/dark-13-filed.png) | Non-blocking | 3.4 |
| P3-16 | Chat 头部在 **New chat** 旁边显示 **Clear**。没有任何标记说明它是破坏性操作。 | **Clear** 立即调用 `clearChat()`，没有确认，也没有撤销（代码）。THEME §8: use `AlertDialog` before irreversible actions. Design Guides, Buttons and confirmation dialogs. | `src/chat/ChatPane.tsx:38`, `src/app/store.ts:400-405` | [Light](../../design/screenshots/phase3-audit/light-11-chat-empty.png) | Non-blocking | 3.6 |
| P3-17 | 答案正文把 `[wiki:wiki/example-domain.md] [src:88f5…]` 当纯文本显示。列表的圆点独占一行，与条目分开。答案下方的引用 chip 是 10pt。 | 引用没有按引用渲染。文字低于最小尺寸。Finishing checklist, Typography: nothing below 12pt for reading. Design Guides, Interface language. | `src/chat/ChatPane.tsx:149-152`, `src/chat/ChatPane.tsx:170-197` | [Light](../../design/screenshots/phase3-audit/light-12-chat-answer.png) | Non-blocking | 3.4 |
| P3-18 | 输入区胶囊被朗读为一个按钮 **Chat input**，里面有一个带标签但没有角色的文本框。可见文字是 **Edit Note** 的按钮被朗读为 "Ask about Note"。 | 一个控件包着另一个控件，可见标签与无障碍名称不一致。Design Guides, Accessibility and keyboard: use semantic components and give everything one name. | `src/chat/ChatPane.tsx:85-100`, `src/chat/ChatPane.tsx:102-107`, `src/chat/ChatPane.tsx:119-130` | [Light](../../design/screenshots/phase3-audit/light-12-chat-answer.png) | Non-blocking | 3.8 |
| P3-19 | 在 Dark 下，助手气泡比面板背景深一档，只有 1pt 的边框把它们分开。ingest 计划卡片也是同样的搭配。 | `chat-assistant` 的 Dark 值接近 `background` 的 Dark 值。THEME §3 和 §4 定义了两者。Finishing checklist, Color and surfaces: Light and Dark are balanced. Accessibility checklist: meaningful boundaries have sufficient contrast. | `src/chat/ChatPane.tsx:147`, `src/wiki/SourcesPane.tsx:72` | [Chat](../../design/screenshots/phase3-audit/dark-12-chat-answer.png), [计划](../../design/screenshots/phase3-audit/dark-08-ingest-plan.png) | Non-blocking | 3.5 |

## Note 编辑中的缺口

| ID | 用户看到什么 | 为什么是缺口 | 位置 | 截图 | 严重程度 | Task |
|---|---|---|---|---|---|---|
| P3-20 | Note 面板并排显示两个输入框，只有占位文字。tags 的占位文字被截成 "tags, comm"。两种模式下 **Write** 和 **Read** 看起来都一样。**Save** 是主按钮，没有改动时也可用。 | 字段没有可见标签。模式切换没有选中状态。Design Guides, Forms and settings: use a visible label for each field. Accessibility checklist: states are exposed. | `src/notes/NotePane.tsx:42-52`, `src/notes/NotePane.tsx:68-79` | [Write](../../design/screenshots/phase3-audit/light-14-four-panes.png), [Read](../../design/screenshots/phase3-audit/light-16-note-read.png) | Non-blocking | 3.5 |
| P3-21 | 归档答案之后，Note 面板显示 "Last change: file answer: …" 和 **Undo**。**Undo** 回滚的是归档的页面，不是 Note 的编辑。 | Note 面板对任何上一步操作都提供撤销。`isNoteChange` 已存在但没有使用。Design review checklist 2: every action keeps its promise. | `src/notes/NotePane.tsx:128-133`, `src/notes/NotePane.tsx:141-143` | [Light](../../design/screenshots/phase3-audit/light-14-four-panes.png) | Non-blocking | 3.6 |
| P3-22 | 添加 Note。Wiki 面板切换到同一个 note，标题仍是 "Wiki · N…"。两个面板显示同一个页面。 | Wiki 面板和 Note 面板读取同一个当前页面。面板标题不再描述面板。Design review checklist 2. Design thesis 5. | `src/wiki/WikiPane.tsx:36`, `src/notes/NotePane.tsx:29-36` | [Light](../../design/screenshots/phase3-audit/light-14-four-panes.png), [Dark](../../design/screenshots/phase3-audit/dark-14-four-panes.png) | Non-blocking | 3.4 |

## Wiki 页面中的缺口

| ID | 用户看到什么 | 为什么是缺口 | 位置 | 截图 | 严重程度 | Task |
|---|---|---|---|---|---|---|
| P3-23 | Wiki 页面内容块浮在面板中部，上方是空白。面包屑被操作行挤没了。四个面板时，**Open source** 被截断，主操作 **Edit** 在屏幕之外。标题行伸到了相邻面板下面。 | 头部各行放不进面板，既不换行、不滚动，也不把操作收进菜单。Design Guides, Responsive windows: scroll only the region whose content overflows and move low-frequency actions into a menu. Finishing checklist, Alignment: each surface has named spines. | `src/wiki/WikiPane.tsx:74-112`, `src/ui/PaneShell.tsx:48-50` | [三个面板](../../design/screenshots/phase3-audit/light-10-wiki.png), [四个面板](../../design/screenshots/phase3-audit/light-12-chat-answer.png), [Dark](../../design/screenshots/phase3-audit/dark-10-wiki.png) | Non-blocking | 3.5 |
| P3-24 | 按 Wiki 头部的 **Index**、**Log** 或 **History**，或标题下的 **Backlinks**、**Sources**、**History**。视图切换了。没有任何标签看起来是选中的。 | 这些标签是普通按钮，在界面和无障碍树中都没有选中状态。Design Guides, Build each `ui` control on its `nsh/base` counterpart: wrap `Tabs`, not a row of pressables with a selected flag. | `src/wiki/WikiPane.tsx:30-34`, `src/wiki/WikiPane.tsx:114-118` | [Light](../../design/screenshots/phase3-audit/light-10-wiki.png) | Non-blocking | 3.8 |
| P3-25 | Wiki 页面标题是 22pt 的无衬线粗体。 | THEME §5 规定页面标题用系统衬线字体，24 / 32。 | `src/wiki/WikiPane.tsx:107` | [Light](../../design/screenshots/phase3-audit/light-10-wiki.png) | Non-blocking | 3.5 |

## 侧栏与 Spaces 中的缺口

| ID | 用户看到什么 | 为什么是缺口 | 位置 | 截图 | 严重程度 | Task |
|---|---|---|---|---|---|---|
| P3-26 | 一个标签页出现三次。**Recents** 把它列成一个标签行，又列成一个历史记录行，**Work tabs** 把它列成一个 Peek 胶囊，标签条再列一次。Note 和 Chat 会话是可视区之下的独立分区，不是标签页。 | 三个列表显示同一件事，而 Phase 3 的两种内容类型不是标签页。决策 D21 和 Phase 3 设计负责修复。Design review checklist 4: the interface could do less, better. | `src/app/Sidebar.tsx:192-247`, `src/app/Sidebar.tsx:373-389`, `src/browser/TabStrip.tsx` | [Light](../../design/screenshots/phase3-audit/light-03-two-tabs.png), [Dark](../../design/screenshots/phase3-audit/dark-01-start.png) | Non-blocking | 3.2 |
| P3-27 | 侧栏对分组折叠、archive、restore、New group、Auto-archive、Save Split、Gather context 和 Rename Split 使用 10pt 文字。这些控件高 20 到 24pt。Split 主题色点是 18pt。 | `src/` 中 30 处 10pt 文字有 18 处在侧栏。THEME §2 规定最小文字为 12，最小控件为 24。THEME §5 规定小字为 12 / 16。Finishing checklist, Typography: nothing below 12pt for reading. | `src/app/Sidebar.tsx:217-221`, `src/app/Sidebar.tsx:238-243`, `src/app/Sidebar.tsx:316-329`, `src/app/Sidebar.tsx:341-345` | [Light](../../design/screenshots/phase3-audit/light-01-start.png), [底部](../../design/screenshots/phase3-audit/light-20-sidebar-bottom.png) | Non-blocking | 3.5 |
| P3-28 | 在 Light 下，四个 Space 强调色点中有三个、四个 Split 主题色点中有三个是同一种蓝色。在 Dark 下，四个色点各不相同。 | 在 Light 下，`browser-add`、`primary` 和 `info` 共用一个值。THEME §3 列出了它们。在 Light 下这个选择不构成选择。Finishing checklist, Color and surfaces. | `src/app/Sidebar.tsx:341-357`, `src/app/Sidebar.tsx:432-452` | [Light](../../design/screenshots/phase3-audit/light-20-sidebar-bottom.png), [Dark](../../design/screenshots/phase3-audit/dark-20-sidebar-bottom.png) | Non-blocking | 3.5 |
| P3-29 | `N/4 WebViews` 计数压在列表上。只要列表比页脚上方的区域更长，**Graph**、**CAPTURED** 或 **New chat** 这样的行就会从计数文字下面露出来。 | 滚动区域画到了自己的底边之外，页脚没有底色。Finishing checklist, Alignment: hairlines are drawn once by the owner of the boundary and scrollbars sit at the edge of the scrolling region. | `src/app/Sidebar.tsx:80-81`, `src/app/Sidebar.tsx:463-465` | [Light](../../design/screenshots/phase3-audit/light-13-filed.png), [Dark](../../design/screenshots/phase3-audit/dark-12-chat-answer.png) | Non-blocking | 3.5 |
| P3-30 | 在默认高度下，**Notes**、**Chat history**、**Captured** 和 **Space accent** 位于可视区之下。没有任何迹象表明列表可以滚动，滚动后的行紧贴 ArcNote 标题下方，没有分隔。 | 一半导航被藏起来，而且没有提示。Design Guides, Responsive windows: scroll only the region whose content overflows. Design review checklist 1: the task is clear. | `src/app/Sidebar.tsx:80-81` | [顶部](../../design/screenshots/phase3-audit/light-01-start.png), [底部](../../design/screenshots/phase3-audit/light-20-sidebar-bottom.png) | Non-blocking | 3.4 |
| P3-31 | 快捷链接中有一个分割图标，被朗读为 "New Split"。它打开的是一个新标签页（代码）。 | 标签承诺的是 Split，处理函数调用的却是 `addTab()`。Design review checklist 2. | `src/app/Sidebar.tsx:172` | [Light](../../design/screenshots/phase3-audit/light-01-start.png) | Non-blocking | 3.4 |
| P3-32 | **Pinned** 始终显示 "No pinned tabs"。没有任何控件设置 `pinned`（代码）。 | 一个无法填充的分区是未完成的空状态。Finishing checklist, Platforms and states of content: empty states are designed. | `src/app/Sidebar.tsx:176-190`, `src/app/store.ts:506` | [Light](../../design/screenshots/phase3-audit/light-01-start.png) | Non-blocking | 3.6 |
| P3-33 | **Split 1** 被画成 Splits 分区的选中行。它的按下处理函数是空的（代码）。 | 一个接受点击却什么也不做的选中行违背了行的承诺。Design review checklist 2. | `src/app/Sidebar.tsx:312-319` | [Light](../../design/screenshots/phase3-audit/light-01-start.png) | Non-blocking | 3.4 |
| P3-34 | 打开 Space 菜单。快捷链接和下面的每个分区立刻下移约 125pt。焦点停在菜单后面的控件上。只有触发器或某个菜单项能关闭菜单。 | 这个菜单是内联的可点击行列表，不是 `Menu` 组件，所以它会挤动布局、不接管焦点，也没有点击外部关闭或 Escape。Design Guides, Build each `ui` control on its `nsh/base` counterpart: use `Menu`, not rows that expand in place. Accessibility and keyboard: opening a menu moves focus into it. THEME §7. | `src/app/Sidebar.tsx:43`, `src/app/Sidebar.tsx:83-166` | [Light](../../design/screenshots/phase3-audit/light-19-space-menu.png), [Dark](../../design/screenshots/phase3-audit/dark-19-space-menu.png) | Non-blocking | 3.7 |
| P3-35 | 屏幕阅读器把颜色点朗读为 "Split theme browser-add" 和 "Accent primary"。 | token 名不是人能据以操作的名字。Design Guides, Accessibility and keyboard: everything has a name. | `src/app/Sidebar.tsx:342`, `src/app/Sidebar.tsx:433` | [Light](../../design/screenshots/phase3-audit/light-20-sidebar-bottom.png) | Non-blocking | 3.8 |
| P3-36 | Wiki、Note 和 Chat 行读作 "Wiki page Example Domain Is Not a Service"、"Note New note" 和 "Chat What does this page say?"，附加信息是消息数。长标签在侧栏宽度处截断。没有图标的行让图标栏位空着。 | 类型前缀重复了分区标签的内容，栏位也没有对齐。Finishing checklist, Alignment: repeated rows keep fixed lanes for icon, label, metadata, and trailing actions. Design Guides, Interface language. | `src/app/Sidebar.tsx:361-389` | [Light](../../design/screenshots/phase3-audit/light-12-chat-answer.png) | Non-blocking | 3.4 |
| P3-37 | 在 Light 下用 Tab 把焦点移到快捷链接。焦点环是一种接近侧栏渐变的蓝色，很难看清。在 Dark 下焦点环清晰可辨。 | 焦点环是 Light 的 `ring` token 以一半不透明度压在蓝色底上。THEME §6 规定了焦点环。Accessibility checklist: focus remains visible. | `design/THEME.md` §6, `src/ui/primitives.tsx:48-70` | [Light](../../design/screenshots/phase3-audit/light-18-keyboard-focus.png), [Dark](../../design/screenshots/phase3-audit/dark-18-keyboard-focus.png) | Non-blocking | 3.8 |

## Settings、命令面板与窗口中的缺口

| ID | 用户看到什么 | 为什么是缺口 | 位置 | 截图 | 严重程度 | Task |
|---|---|---|---|---|---|---|
| P3-38 | 四个面板时把窗口缩到 720 × 480。每个面板约 125pt 宽。面板标题消失，**Send** 压在 Chat 输入框上，Note 的输入框缩成空框，"Last change" 一行一个词地换行。 | 布局在最小窗口尺寸下没有适配。面板保持 180pt 的最小宽度，也没有操作收进菜单。Design Guides, Responsive windows, steps 1 to 5. Finishing checklist, Platforms: checked at the minimum window size. | `src/splits/Workspace.tsx:32`, `nsh.json` `window.minSize` | [Light](../../design/screenshots/phase3-audit/light-24-min-window.png), [Dark](../../design/screenshots/phase3-audit/dark-24-min-window.png) | Non-blocking | 3.8 |
| P3-39 | Settings 对话框把 pi 模型列成每行一个胶囊，表头是一行以空格分隔的 10pt 列名。 | 一个表格用胶囊画出来。Design Guides, Components and composition: use the standard component for the semantic role. Finishing checklist, Typography. | `src/app/SettingsDialog.tsx:56-66` | [Light](../../design/screenshots/phase3-audit/light-22-settings.png), [Dark](../../design/screenshots/phase3-audit/dark-22-settings.png) | Non-blocking | 3.5 |
| P3-40 | 命令面板列出标签页、布局、捕获和 Spaces。它没有 Chat、Note、ingest、主题或 Settings 命令。**New Split** 不显示快捷键，捕获命令读作 "Capture page to raw/"。 | 命令面板是核心循环的键盘路径，却没有覆盖核心循环。Design Guides, Interaction states: prefer command surfaces, and show shortcuts for frequent commands. Interface language. | `src/app/CommandPalette.tsx:35-60` | [Light](../../design/screenshots/phase3-audit/light-21-palette.png) | Non-blocking | 3.4 |
| P3-41 | Add 菜单给 **Webpage**、**Sources** 和 **New Space** 同一个文件图标，给 **Graph** 分享图标，面板、标签页和 Spaces 之间没有分隔线，**New tab** 和 **New Space** 只按文字朗读。 | 图标在不同操作间重复，菜单项没有分组和标签。Design Guides, Component standards: preserve the component family's geometry. Accessibility and keyboard: everything has a name. Finishing checklist, Other states: one icon family. | `src/browser/Toolbar.tsx:88-143` | [Light](../../design/screenshots/phase3-audit/light-02-add-menu.png), [Dark](../../design/screenshots/phase3-audit/dark-02-add-menu.png) | Non-blocking | 3.5 |

## 横跨各处的缺口

| ID | 用户看到什么 | 为什么是缺口 | 位置 | 截图 | 严重程度 | Task |
|---|---|---|---|---|---|---|
| P3-42 | 标签页、面板、Spaces、主题切换、对话框、ingest 卡片和聊天消息都在一帧内切换。没有任何步骤有动效。 | THEME §7 的动效清单没有实现。只有三处过渡，`reduceMotion()` 从未被读取。Design Guides, Motion inventory (required) and Reduced motion. | `src/ui/primitives.tsx:63-64`, `src/app/Sidebar.tsx:508-509`, `src/browser/Toolbar.tsx:77-78` | [瞬间位移](../../design/screenshots/phase3-audit/light-19-space-menu.png) | Non-blocking | 3.7 |
| P3-43 | 网页面板的头和 Wiki、Chat 或 Note 的头并排时，下划线是两种不同的颜色。 | 网页头部用 `border` 画下划线，其他头部用 muted foreground。Finishing checklist, Alignment and Color and surfaces: hairlines are drawn once and popups and headers share one treatment. | `src/browser/WebPane.tsx:31`, `src/ui/PaneShell.tsx:29` | [Light](../../design/screenshots/phase3-audit/light-14-four-panes.png) | Non-blocking | 3.5 |
| P3-44 | 无障碍树列出 **Note title**、**Note tags**、**Note body** 和 **Chat message** 时有标签但没有角色。 | 没有角色的文本框会被朗读成普通文本。Design Guides, Accessibility and keyboard: every control has a role and a name. 没有运行 VoiceOver。用 VoiceOver 确认这个缺口。 | `src/notes/NotePane.tsx:68-79`, `src/chat/ChatPane.tsx:119-130` | [Light](../../design/screenshots/phase3-audit/light-16-note-read.png) | Non-blocking | 3.8 |
| P3-45 | 侧栏页脚显示 "1/4 WebViews"。Chat 头部显示 "Chat · 1 threads" 和 "Chat · 0 threads"。 | 一个实现术语和一个错误的复数形式充当了界面文案。Design Guides, Interface language. | `src/app/Sidebar.tsx:463-465`, `src/chat/ChatPane.tsx:31` | [Light](../../design/screenshots/phase3-audit/light-12-chat-answer.png) | Non-blocking | 3.4 |

## 截图索引

驱动的每一步在每种外观下各有一张截图。缺口表格链接它们引用的截图。

| 步骤 | 画面 | Light | Dark |
|---|---|---|---|
| 01 | 新窗口，一个标签页，一个面板 | [png](../../design/screenshots/phase3-audit/light-01-start.png) | [png](../../design/screenshots/phase3-audit/dark-01-start.png) |
| 02 | Add 菜单打开 | [png](../../design/screenshots/phase3-audit/light-02-add-menu.png) | [png](../../design/screenshots/phase3-audit/dark-02-add-menu.png) |
| 03 | 两个标签页 | [png](../../design/screenshots/phase3-audit/light-03-two-tabs.png) | [png](../../design/screenshots/phase3-audit/dark-03-two-tabs.png) |
| 04 | 四个网页面板 | [png](../../design/screenshots/phase3-audit/light-04-four-web-panes.png) | [png](../../design/screenshots/phase3-audit/dark-04-four-web-panes.png) |
| 05 | 地址栏聚焦 | [png](../../design/screenshots/phase3-audit/light-05-omnibox.png) | [png](../../design/screenshots/phase3-audit/dark-05-omnibox.png) |
| 06a | 按下 Capture 后 150 ms | [png](../../design/screenshots/phase3-audit/light-06a-capture-press.png) | [png](../../design/screenshots/phase3-audit/dark-06a-capture-press.png) |
| 06 | 已捕获 | [png](../../design/screenshots/phase3-audit/light-06-captured.png) | [png](../../design/screenshots/phase3-audit/dark-06-captured.png) |
| 07 | Sources 面板 | [png](../../design/screenshots/phase3-audit/light-07-sources.png) | [png](../../design/screenshots/phase3-audit/dark-07-sources.png) |
| 08a | 按下 Ingest to Wiki 后 300 ms | [png](../../design/screenshots/phase3-audit/light-08a-ingest-planning.png) | [png](../../design/screenshots/phase3-audit/dark-08a-ingest-planning.png) |
| 08 | Ingest 计划 | [png](../../design/screenshots/phase3-audit/light-08-ingest-plan.png) | [png](../../design/screenshots/phase3-audit/dark-08-ingest-plan.png) |
| 09a | 按下 Confirm ingest 后 300 ms | [png](../../design/screenshots/phase3-audit/light-09a-ingest-busy.png) | [png](../../design/screenshots/phase3-audit/dark-09a-ingest-busy.png) |
| 09 | 已 ingest | [png](../../design/screenshots/phase3-audit/light-09-ingested.png) | [png](../../design/screenshots/phase3-audit/dark-09-ingested.png) |
| 10 | Wiki 页面打开 | [png](../../design/screenshots/phase3-audit/light-10-wiki.png) | [png](../../design/screenshots/phase3-audit/dark-10-wiki.png) |
| 11 | Chat 面板，空 | [png](../../design/screenshots/phase3-audit/light-11-chat-empty.png) | [png](../../design/screenshots/phase3-audit/dark-11-chat-empty.png) |
| 12a | 按下 Send 后 400 ms | [png](../../design/screenshots/phase3-audit/light-12a-chat-busy.png) | [png](../../design/screenshots/phase3-audit/dark-12a-chat-busy.png) |
| 12 | Chat 答案 | [png](../../design/screenshots/phase3-audit/light-12-chat-answer.png) | [png](../../design/screenshots/phase3-audit/dark-12-chat-answer.png) |
| 13 | 答案已归档 | [png](../../design/screenshots/phase3-audit/light-13-filed.png) | [png](../../design/screenshots/phase3-audit/dark-13-filed.png) |
| 14 | Web、Wiki、Chat 和 Note 面板 | [png](../../design/screenshots/phase3-audit/light-14-four-panes.png) | [png](../../design/screenshots/phase3-audit/dark-14-four-panes.png) |
| 15 | Note 已保存 | [png](../../design/screenshots/phase3-audit/light-15-note-saved.png) | [png](../../design/screenshots/phase3-audit/dark-15-note-saved.png) |
| 16 | Read 模式下的 Note | [png](../../design/screenshots/phase3-audit/light-16-note-read.png) | [png](../../design/screenshots/phase3-audit/dark-16-note-read.png) |
| 17 | 悬停 Index 行 | [png](../../design/screenshots/phase3-audit/light-17-hover.png) | [png](../../design/screenshots/phase3-audit/dark-17-hover.png) |
| 17b | 悬停当前标签页 | [png](../../design/screenshots/phase3-audit/light-17b-hover-tab.png) | [png](../../design/screenshots/phase3-audit/dark-17b-hover-tab.png) |
| 17c | 悬停 Reload | [png](../../design/screenshots/phase3-audit/light-17c-hover-toolbar.png) | [png](../../design/screenshots/phase3-audit/dark-17c-hover-toolbar.png) |
| 18 | 按四次 Tab 后的焦点 | [png](../../design/screenshots/phase3-audit/light-18-keyboard-focus.png) | [png](../../design/screenshots/phase3-audit/dark-18-keyboard-focus.png) |
| 19 | Space 菜单打开 | [png](../../design/screenshots/phase3-audit/light-19-space-menu.png) | [png](../../design/screenshots/phase3-audit/dark-19-space-menu.png) |
| 20 | 侧栏滚动到底 | [png](../../design/screenshots/phase3-audit/light-20-sidebar-bottom.png) | [png](../../design/screenshots/phase3-audit/dark-20-sidebar-bottom.png) |
| 21 | 命令面板 | [png](../../design/screenshots/phase3-audit/light-21-palette.png) | [png](../../design/screenshots/phase3-audit/dark-21-palette.png) |
| 22 | Settings | [png](../../design/screenshots/phase3-audit/light-22-settings.png) | [png](../../design/screenshots/phase3-audit/dark-22-settings.png) |
| 23 | 网页错误视图 | [png](../../design/screenshots/phase3-audit/light-23-web-error.png) | [png](../../design/screenshots/phase3-audit/dark-23-web-error.png) |
| 24 | 720 × 480 的窗口 | [png](../../design/screenshots/phase3-audit/light-24-min-window.png) | [png](../../design/screenshots/phase3-audit/dark-24-min-window.png) |

## 未验证

- 标有（代码）的行为是从源码读出的，没有驱动：地址栏失焦提交、**Clear** 聊天、**New Split** 快捷链接、**Split 1** 和 **CAPTURED** 行、Space 菜单的关闭方式，以及非当前标签条行的悬停。

- VoiceOver。审计读取的是 `nsh test` 报告的无障碍树，没有运行屏幕阅读器。P3-44 需要 VoiceOver 确认。
- 标签条各行的键盘可达性。它们是带 button 角色的普通视图。驱动把焦点移过侧栏和工具栏，没有到达标签条。
- 按下状态。macOS 驱动没有按住不放的步骤，所以按下状态只来自代码。
- 侧栏 Space 滑动切换。任务 3.3 在本审计之后添加。
- 面板头部的 Split 主题强调色。驱动保持默认的 Split 主题。

## 复现本审计

在 macOS 上从仓库根目录运行：

```sh
bash .agents/skills/verify-arcnote/scripts/doctor.sh
bash .agents/skills/verify-arcnote/scripts/drive.sh phase3-audit.test.tsx
```

驱动把截图写到 `design/screenshots/phase3-audit/`，把日志、浏览器状态和 Vault 副本写到 `.pstack/verify-arcnote/last-run/`。它需要网络、模型的 pi 登录，耗时约四分钟。Add 菜单是原生菜单，在繁忙的主机上打开较慢。驱动会重试。
