# ArcNote 路线图

英文版本: [ROADMAP.md](ROADMAP.md)

状态日期: 2026-12-18。

概念确认已经完成。Phase 0 已完成：风险验证原型通过，里程碑 M1 到 M6 已实现，打包后的 macOS 应用可运行浏览器外壳，收尾清单的缺口已补齐。Phase 1 与 Phase 2 已完成：Vault 核心、Ingest、带引用 Chat、Lint、Notes、Wiki Graph 与 Dia 风格工作区已在 macOS 应用中验证。

## 1. 状态

| 阶段 | 范围 | 状态 | 进入条件 | 退出条件 |
|---|---|---|---|---|
| 概念确认 | 产品概念、技术栈、UI/UX、Dia 主题、NSH 生态扫描 | 已完成 | 无 | 文档评审完成，主题在 Customize 页面验证，范围确认 |
| Phase 0 | 浏览器外壳，第一个演示版本 | 已完成 | 概念确认完成，验证原型的每个门槛都有记录结果 | 打包后的 macOS 应用可运行浏览器外壳。不包含 LLM、Wiki、Chat 与 Notes |
| Phase 1 | LLM Wiki 核心 | 已完成 | Phase 0 退出 | Ingest、Wiki 页面、带引用 Chat、Lint、Git 与 Notes 已验证 |
| Phase 2 | Dia 式工作区 | 已完成 | Phase 1 退出 | Split 中的 Chat 与 Note 面板、Wiki Graph |
| Phase 3 | 统一侧栏标签、深化仅 Tabs 侧栏、Space 手势与 UI/UX 优化 | 已完成 | Phase 2 退出 | 顶部 Space 切换器的仅 Tabs 侧栏、页面 Tab、默认 Home、侧栏 Space 滑动手势与核心循环体验验证 |
| Phase 4 | Agent、连接器与自动化 | 未开始 | Phase 3 退出 | Autopilot、连接器、Daily Brief、Routines、Deck、Windows |

## 2. Phase 0：浏览器外壳（第一个演示版本）

目标是用 macOS 应用还原 Dia 浏览器外壳的外观与交互，并通过 NSH WebView 打开真实网页。

Phase 0 先做风险验证原型，再按里程碑推进。每个里程碑结束时都要有可运行的应用和 Light 与 Dark 截图。上一个里程碑的退出条件通过之前，不开始下一个。

### 0.0 技术风险验证原型（阻塞项）

Phase 0 最大的风险在 WebView，不在组件库。每一项都有通过门槛。门槛失败会改变计划，所以在 M1 之前把每个结果记录到决策日志。

- [x] R3 与 R4 的目标站点（D12，由 D15 更新）：GitHub、Wikipedia、MDN、arXiv、Hacker News、一篇 Substack 文章、一个公开 Notion 页面、Bluesky、W3Schools HTML Video 与阮一峰的网络日志。它们覆盖静态文档、长文、单页应用与视频页。没有站点需要登录。
- [x] R1 多 WebView。在一个 macOS 窗口里分别挂载 1、2、4 个 WebView，记录每种数量下的常驻内存。门槛：4 个 WebView 时滚动仍然流畅。测得的数字决定每个 Split 的 WebView 上限。结果：总内存 183、236、305 MB（宿主 112 到 116 MB 加 WebKit WebContent 进程 75.8、127.3、199.0 MB）；四个同时滚动保持 60 fps。每个 Split 的 WebView 上限为 4。
- [x] R2 浮层。在 macOS 的 WebView 上方打开 NSH 弹出层、对话框与命令面板。门槛：三者都显示在网页内容上方，并能获得键盘焦点。结果：三者都显示在 WebView 上方。对话框与命令面板获得键盘焦点。WebView 上方的弹出层输入框需要 `onOpen` 加 `autoFocus` 才能保持焦点，见风险表。
- [x] R3 正文提取。对每个目标站点运行 `WebView.evaluate`，提取标题、URL 与正文。门槛：10 个站点中至少 8 个的正文可用。记录每个失败项。结果：`evaluate` 在 GitHub、MDN 与 Hacker News 上被页面 CSP 拦截。`injectedJavaScript` 加 `postMessage` 在 10 个站点中的 8 个提取到标题、URL 与正文。失败项：Notion 公开页面用 canvas 渲染正文，提取不到文本；Bluesky 是单页应用，文本很少。捕获使用注入脚本。
- [x] R4 站点兼容。在 WebKit 中使用每个目标站点。门槛：失败的站点列入风险表。结果：10 个站点都能在 WebKit 中加载并使用，无需登录。Notion 用 canvas 渲染正文，Bluesky 是文本很少的单页应用；两者已列入风险表。
- [x] R5 UI 库。分别用 nsh-longbridge 与 shadcn-nsh 实现标题栏、侧栏、标签、Split 面板与命令面板，覆盖 Dia Light 与 Dark。比较视觉还原、主题迁移成本、API 稳定性与未关闭 issue。门槛：选定一套库，记录为 D6。结果：选定 shadcn-nsh。它提供 TitleBar、DockArea、SplitView、Command、Dialog 与 token 主题契约。nsh-longbridge 没有 TitleBar、DockArea 与 SplitView。
- [x] R5 改变 UI 库时，更新 `docs/ARCHITECTURE_zh.md` 与 `design/THEME_zh.md`。

退出：每个门槛都有记录结果。R1、R2 或 R3 失败时，先修订 Phase 0 范围，再开始 M1。

### M1. 一个窗口，一个页面

- [x] 在 `docs/ARCHITECTURE_zh.md` 写出 Phase 0 的 Tab、Space、Split 与 Pane 状态形状和持久化格式。Phase 0 中 Pane 的 `kind` 只有 `web`，并为后续类型留出位置。
- [x] 用 `nsh init` 创建 NSH mixed 项目，保留生成的 manifest 与入口接线。
- [x] 用 `.nsh_version` 锁定 NSH 0.9.0。本机没有安装 nshvm；CLI 是 nsh 0.9.0。
- [x] 引入 nsh-icon、nsh-icon-lucide、nsh-directories、nsh-browsers 与 R5 选定的 UI 库。
- [x] 把 `nsh.json` 的 `"theme"` 指向 `theme.json`，由 `design/THEME.md` 的颜色编译为 shadcn-nsh 主题。应用外框 token 放在 `src/ui/tokens.ts`。
- [x] 自定义标题栏，macOS 红绿灯放在侧栏顶部。
- [x] 侧栏全高，默认 220px，可拖到 200px 至 360px。Light 下是渐变，Dark 下是纯炭黑。
- [x] 工具栏高 52px，Light 与 Dark 下都是深色，包含后退、前进、刷新、地址栏与 `+ Add`。
- [x] 一个 WebView 打开输入的网址。

退出：`nsh check` 与 `nsh test` 通过。应用能打开网址。Light 与 Dark 符合 `design/THEME_zh.md`，侧栏与工具栏可拖拽窗口。

### M2. 标签、地址栏与历史

- [x] 使用 M1 的标签模型。每个活动面板挂载一个 WebView。后台标签保留 URL、标题、favicon 与历史。
- [x] 新建标签、关闭标签、重排标签、切换标签。
- [x] `onNavigationStateChange` 更新标题、URL、加载状态与前进后退状态。
- [x] 后退、前进、刷新、停止加载与错误页。
- [x] 通过 `onDownload` 管理下载。
- [x] 地址栏。未聚焦时显示域名与标题，聚焦时可输入网址或搜索词。建议来自历史与打开的标签。
- [x] 历史记录保存在本地。

退出：打开三个站点，切换标签，前进后退，刷新，下载文件，用键盘从地址栏搜索，重启后恢复历史。

### M3. Space

- [x] 创建、重命名、删除与切换 Space。
- [x] 每个 Space 保留自己的标签、Split 布局与强调色。
- [x] 强调色通过应用 token 改变 `+ Add` 与 Space 圆点。强度已保存，尚未应用到所有表面。
- [x] `⌘1` 到 `⌘9` 切换 Space。
- [x] v1 的 Space 不隔离登录状态。在 Space 切换菜单中说明这一点。

退出：两个 Space 保留各自的标签与主题，切换不丢失标签状态。

### M4. Split 网页面板

- [x] Split 工作区支持网页面板。
- [x] Add 菜单第一项是 Webpage。
- [x] 拖拽面板边缘调整大小，最小化面板，关闭面板。
- [x] Split 布局保存在本地，重启后恢复。
- [x] 执行 R1 得出的 WebView 上限（每个 Split 4 个）。后台标签卸载它的 WebView。

退出：创建两栏 Split，调整大小，重启应用后看到相同布局。

### M5. 命令面板、快捷键与打包

- [x] `⌘K` 命令面板包含打开标签、切换 Space、新建标签、新建 Split、切换侧栏。
- [x] 快捷键包括 `⌘T`、`⌘W`、`⌘L`、`⌘K`、`⌘\`、`⌘1` 到 `⌘9`、`⌘[`、`⌘]`。
- [x] 每个纯图标控件都有 `accessibilityLabel`。
- [x] `nsh package --target macos` 生成应用包。应用可启动，并把 `browser-state.json` 写入数据目录。
- [x] 在打包后的应用中按 NSH Design Guides 的 Finishing checklist 检查 Light 与 Dark。补齐了三个缺口：侧栏行有悬停底色，主题切换有 System / Light / Dark 控件，Space 强调色圆点有焦点环。

退出：打包后的应用可运行 M1 到 M4，所有快捷键可用，检查清单通过或列出缺口。

### M6. 不接 LLM 的页面捕获

- [x] 把当前页面以 Markdown 写入 `raw/` 文件夹，frontmatter 包含 URL、标题与捕获时间。使用 R3 的提取方式。文件写入 `<数据目录>/vault/raw/`。
- [x] 不接 LLM，不建索引，不生成 Wiki 页面。

退出：捕获三个页面，并用 Obsidian 打开这些文件。

### Phase 0 不做

- LLM、Wiki、Chat、Notes、Graph、Sources、Git，以及 M6 的 `raw/` 之外的所有 Vault 文件夹。
- Chrome 扩展、Chromium 引擎、云端同步、Windows、移动端。
- Notion 式块编辑器。

## 3. Phase 1：LLM Wiki 核心

目标：浏览与对话持续编译成一份由 LLM 维护的持久 Markdown Wiki。

- [x] 1.1 Vault 结构：`AGENTS.md`、`index.md`、`log.md`、`raw/`、`wiki/`、`notes/`、`assets/`。
- [x] 1.2 Rust 核心：Markdown 与 frontmatter 解析、wikilink、反向链接、链接图、全文搜索、Git 提交与回滚。
- [x] 1.3 采集：在 M6 捕获的基础上增加选区与 Source 元数据。`raw/` 只追加。
- [x] 1.4 Ingest：LLM 读取 Schema、索引与相关页面，写摘要页与实体页，更新索引与日志，创建 Git 提交。
- [x] 1.5 Wiki 视图：页面、属性、反向链接、来源列表、`index.md`、`log.md`、变更历史。
- [x] 1.6 Chat 面板：上下文 chip、带引用的回答、引用预览、File to Wiki。
- [x] 1.7 Lint 视图：矛盾、过期声明、孤立页面、缺失页面、缺失链接、资料缺口。一键修复。
- [x] 1.8 Note 编辑器：Write 与 Read 模式、wikilink 补全、frontmatter 属性。
- [x] 1.9 nsh-secure-storage 保存 LLM API Key。Provider 接口支持 OpenAI 兼容 API、Anthropic 与 Ollama。
- [x] 1.10 用 Obsidian 打开 Vault，验证 Markdown、wikilink、frontmatter 与资源。
- [x] 1.11 边界测试：路径白名单、raw 不可修改、引用校验、回滚。

退出：Ingest 一个页面，看到 Wiki 页面与 Git 提交；提出带引用的问题；把回答写成 Wiki 页面；运行 Lint；编辑 Note；用 Obsidian 打开 Vault。

## 4. Phase 2：Dia 式工作区

目标：Split 工作区承载浏览、Ingest、提问这条核心循环，Wiki 增加图谱视图。

- [x] 2.1 Split 中加入 Chat 与 Note 面板。
- [x] 2.2 命名 Split、Split 主题、布局记忆、上下文自动收集与上下文 chip。
- [x] 2.3 Note 与 Chat 互读互写，带补丁预览与撤销。
- [x] 2.4 嵌套标签组、自动归档、Peek 预览。
- [x] 2.5 用 nsh-graph 实现 Wiki Graph。
- [x] 2.6 可选 nsh-gpu-lexer、nsh-fonts 与 nsh-thinking-orbs。已评估，不加入（D19）。

退出：在一个 Split 中完成浏览、Ingest、提问与编辑 Note，然后在 Wiki Graph 中找到结果。

## 5. Phase 3：UI/UX 优化

目标：让 Phase 2 核心循环更容易理解和操作。把 Web、Note 与 Agent 对话标签放进侧栏。增加与 Dia 一致的侧栏 Space 手势，并在增加自动化能力前统一视觉与交互行为。

- [x] 3.1 在打包后的 macOS 应用中审计浏览、捕获、Ingest、Chat、归档与 Note 编辑。用截图记录每个易用性、视觉与无障碍缺口。
- [x] 3.2 扩展侧栏 Tab 模型，使其能表示 Web 页面、Markdown Note 与通过现有 Chat 面板打开的 Agent 对话。选择标签时在 Split 工作区打开对应内容。移除 Web 面板上方自己的标签条。
- [x] 3.3 指针悬浮在侧栏上时，触控板双指横向滑动切换到上一个或下一个 Space，与 Dia 一致。指针位于网页内容或其他面板上时，不触发 Space 切换。
- [x] 3.4 明确 Browser、Chat、Notes、Wiki、Lint 与 Graph 中的导航、面板上下文、主要操作与结果位置。
- [x] 3.5 按 `design/THEME_zh.md` 与 NSH Design Guides 统一布局、间距、字体、颜色、图标与组件变体。删除重复 token 或组件的一次性样式。
- [x] 3.6 补齐核心循环的加载、空、错误、成功、禁用、悬停、焦点、确认与撤销状态。
- [x] 3.7 优化标签、Space、Split、面板与浮层的动效，并检查减少动态效果的行为。
- [x] 3.8 验证键盘导航、焦点顺序、无障碍标签、对比度，以及窗口调整大小后的可读布局。
- [x] 3.9 使用 `verify-arcnote` 技能验证打包应用的 Light 与 Dark。覆盖每种侧栏标签、已移除的 Web 标签条与侧栏 Space 滑动手势。记录核心循环的截图，并修复或延后处理每个剩余缺口。
- [x] 3.10 深化侧栏。顶部行只保留侧栏开关与 Space 名称，持久内容只有 Tabs，被移走的区块作为页面 Tab 打开，加入默认 Home 页面，保持 Delete Split 直接操作，并让每个 Space 使用独立渐变。
- [x] 3.11 在 macOS 上以 Light、Dark、减少动态效果、720 × 480 与侧栏最小宽度验证深化后的侧栏。覆盖 Home、Library、不产生 Split 的页面 Tab、捕获、ingest、Chat 归档、Note 编辑、Wiki、Lint、Graph、Splits、Recents、Downloads、Settings、Tab 归档与恢复、Space 切换与重启恢复。
- [x] 3.12 在真实 macOS 窗口中采集确定性重构前 baseline。覆盖 empty、typical、extreme fixture、所有 Page 与浮层、Light 与 Dark、1440 × 900、1024 × 768、720 × 480、侧栏 200 与 360px、减少动效、指针与键盘任务，以及帧率与内存样本。
- [x] 3.13 重建语义 token、共享比例和组件层、所有 Page、浮层、窄窗与长内容状态、焦点顺序、键盘保存和极端场景 Space 切换器。保持 NSH 0.9.0，不增加 Phase 4 功能。
- [x] 3.14 在相同任务上比较可切换 NSH 变体，再采集最终矩阵、核心循环、无障碍、对比度、帧率、内存、WebView 数量和独立盲视评审。同步证据、文档与 ROADMAP 决策。
- [x] 3.15 落实用户的审美选择：保留 Space 渐变与 Source 域名、时间，仅在行 hover 或键盘 focus-within 时挂载标签操作。验证指针、键盘、减少动效及现有核心循环行为。

收尾验证：`phase3-exit.test.tsx` 在 Light 与 Dark 下通过核心循环，包括纯键盘捕获、Ingest、Chat 归档与 Note 编辑。覆盖三种侧栏标签、已移除的 Web 标签条、活动面板导航与捕获、Captured 行，以及 720 × 480 窗口。截图位于 `design/screenshots/phase3/exit/`。所需的 Wiki、Chat 捕获、侧栏标签、面板与外壳驱动也通过。更新后的 TLA+ 模型检查了 8,128,512 个状态，`ActiveTabMatchesPane`、`StateShape` 与 `NoDeadlock` 均保持成立。

侧栏深化验证：`sidebar-navigation.test.tsx` 通过 Light 核心循环与 Dark 减少动态效果的 720 × 480 运行。覆盖顶部 Space 名称与开关相邻、每 Space 独立渐变、仅 Tabs 侧栏、Home 输入框与快捷操作、Library 页面、保持单面板的页面 Tab、直接 Delete Split、捕获、ingest、带引用 Chat 归档、Note 编辑与标题同步、Wiki、Lint、Graph、Recents、Downloads、Settings、Tab 归档与恢复，以及显式 New Split。截图与日志位于 `design/screenshots/sidebar-navigation/`。独立的 Space Vault 回归驱动覆盖陈旧页面状态与删除第一个 Space。更新后的 TLA+ 模型检查了 28,570,112 个状态，`ActiveTabMatchesPane`、`StateShape` 与 `NoDeadlock` 均保持成立。

UI 重构验证：`design/metrics/ui-refactor/after/report.md` 记录最终矩阵、指针与键盘循环、无障碍、FPS 和变体测试零失败。before/after 对比与复现命令见 `docs/research/ui-refactor-2026-12_zh.md`。20 个可独立运行的既有 proof 文件通过。独立盲视评审见 `design/metrics/ui-refactor/blind-review_zh.md`。本轮未采集目标用户 SEQ 或 SUS，两个附着式 restart 文件保持跳过，帧率证据不证明零掉帧。

偏好验证：`ui-preferences.test.tsx` 的静止、hover、键盘焦点与减少动效共 4/4 测试通过。`sidebar-research.test.tsx` 完成 Archive 与 Restore，受控旧/new 基准未显示可测量的性能差异。证据与取舍见 `docs/research/ui-preferences-2026-12_zh.md` 与 `design/metrics/ui-refactor/benchmark/README_zh.md`。

审计收尾：P3-03、P3-09 与 P3-44 已修复。其余行由此前的 Phase 3 PR 修复，P3-05 与 P3-26 则由 3.2 取代。P3-32 的空 Pinned 区域已移除。没有审计行仍未修复或缺少替代设计。

验证限制：`nsh test --target macos` 使用全新数据目录驱动与打包应用等价的开发宿主，没有让打包 `.app` 接触真实数据目录。`nsh/test` 无法注入触控板滚轮事件，因此侧栏滑动手势已有单元测试与处理器覆盖，但仍需执行 `.agents/skills/verify-arcnote/features/spaces.md` 中的人工检查。未运行 VoiceOver。Note 正文现在会暴露 textbox 角色，并已通过编辑与保存验证。命令面板搜索输入在 `nsh/test` 树中仍缺少 textbox 角色。其键盘路径已通过，屏幕阅读器确认等待 NSH 组件修复。

退出：侧栏标签能打开正确的 Web、Note 或 Agent 内容。Web 面板不显示标签条。只有指针悬浮在侧栏上时，双指横向滑动才切换 Space。打包后的 macOS 应用能在 Light 与 Dark 下完成 Phase 2 核心循环，并支持纯键盘导航。没有已知问题阻塞核心循环。其余非阻塞缺口都有延后处理的理由。Light 与 Dark 截图验证结果。

## 6. Phase 4：Agent、连接器与自动化

目标：ArcNote 可以操作网页、连接外部来源，并按计划执行任务。

- [ ] 4.1 Autopilot：在 WebView 中点击、填表、导航，执行前确认。
- [ ] 4.2 Live sources：GitHub、Notion、Linear 等来源的变更进入收件箱。
- [ ] 4.3 nsh-oauth2 连接器。
- [ ] 4.4 Daily Brief：Wiki 变化、待处理来源、Lint 问题、最近标签与 Split。
- [ ] 4.5 Routines：定时 Ingest 与定时 Lint。
- [ ] 4.6 从 Wiki 页面生成 Deck。
- [ ] 4.7 移动端与 Windows。
- [ ] 4.8 可选 nsh-biometrics 应用锁与 a2ui-nsh 实验。

退出：Autopilot 完成一个需要确认的任务，连接器把变更带入收件箱，Routine 按计划运行 Lint，从 Wiki 页面生成 Deck。

## 7. 风险

| 风险 | 影响 | 应对 |
|---|---|---|
| NSH WebView 是 WebKit，不是 Chromium | 部分站点行为不同，不能装 Chrome 扩展 | 验证原型 R4 测试了目标站点：全部无需登录即可加载。后续评估原生 Chromium 组件 |
| macOS 上 NSH 内容可能无法盖住 WebView | 菜单、对话框与命令面板被网页遮挡 | 验证原型 R2 通过：浮层画在 WebView 上方。WebView 上方的弹出层输入框在 macOS 上需要在 `onOpen` 里聚焦 |
| 正文提取不稳定 | 捕获与 Ingest 的输入质量差 | 验证原型 R3：`WebView.evaluate` 在 GitHub、MDN 与 Hacker News 上被 CSP 拦截。改用 `injectedJavaScript` 加 `postMessage`。Notion 公开页面用 canvas 渲染正文；Bluesky 是文本很少的单页应用 |
| 多 WebView 内存占用 | 多标签与多面板 Split 卡顿 | 验证原型 R1 测得 1、2、4 个 WebView 为 183、236、305 MB，4 个时保持 60 fps。每个 Split 上限为 4。后台标签挂起 |
| WebView 网站数据共享 | Space 之间无法隔离登录状态 | v1 把 Space 定义为组织、Wiki 与主题；无痕用 incognito；隔离登录等 NSH 提供数据存储 API 或自建原生组件 |
| Windows WebView2 子窗口遮挡 | 菜单与弹窗在 Windows 上被网页盖住 | macOS 优先；Windows 阶段改用原生弹层或 WebView2 合成方案 |
| NSH 0.9 仍在演进 | API 变化导致返工 | 锁定版本；实现前查 `.nsh/types` 与 release notes；保持 Rust 核心与 UI 解耦 |
| UI 库覆盖不足 | nsh-longbridge 缺少 TitleBar、DockArea、SplitView、Editor、DiffView 与 Chat 组件 | 验证原型 R5 选定 shadcn-nsh（D6）。它缺少可关闭的浏览器标签条与侧栏胶囊行，由应用自己组合 |
| Markdown 编辑器体验 | 富文本编辑成本高 | 先做 Write 与 Read 两种模式；块编辑器后置 |
| LLM 输出改动 Vault | 错误修改或路径越界 | 路径白名单；补丁预览；Git 提交；一键回滚；引用校验 |
| LLM 成本与隐私 | 长文与多次 ingest 消耗大 | 默认后端为 pi CLI（D16）；Ollama 保留可选；上下文预算；Ingest 前显示将要读取的范围 |

## 8. 决策日志

| ID | 决策 | 状态 | 备注 |
|---|---|---|---|
| D1 | 产品名使用 ArcNote | 已确认 | 2026-12-16 |
| D2 | macOS 优先。v1 使用 NSH WebView，在 macOS 上是 WebKit | 已确认 | 2026-12-16 |
| D3 | Light 主题蓝色调亮。主题调整只通过 Customize 页面 | 已完成 | 2026-12-16，在 Customize 页面验证 |
| D4 | 第一个演示版本只做浏览器外壳，LLM Wiki 放到后续 | 已确认 | 2026-12-16 |
| D5 | 不引入 caoxing9/nsh-shadcn | 已确认 | 2026-12-16，见 `docs/research/nsh-ecosystem-2026-12_zh.md` |
| D6 | UI 库：shadcn-nsh | 已确认 | 2026-12-16，由验证原型 R5 决定。shadcn-nsh 有 TitleBar、DockArea、SplitView、Command、Dialog 与 token 主题契约；nsh-longbridge 没有 TitleBar、DockArea 与 SplitView。见 `docs/ARCHITECTURE_zh.md` |
| D7 | 第一个演示版本包含 Split 网页面板与 Add 菜单的 Webpage 项 | 已确认 | 2026-12-16 |
| D8 | Note 编辑器先做 Markdown Write 与 Read | 已完成 | 2026-12-16。已在 1.8 与 2.3 交付 |
| D9 | LLM 访问默认 BYOK 加本地 Ollama | 由 D16 取代 | 2026-12-16。1.9 交付了 nsh-secure-storage 中的 API Key 与 OpenAI 兼容、Anthropic、Ollama provider。D16 把默认后端改为 pi CLI |
| D10 | 每个 Space 独立一个 Vault 文件夹 | 已完成 | 2026-12-16。`src/wiki/vaultStore.ts` 按 Space 解析 Vault 根目录。第一个 Space 沿用 `vault/`，其他 Space 使用 `vault/<spaceId>`，`vaultPath` 可覆盖两者 |
| D11 | Phase 0 以不接 LLM 的 `raw/` 捕获收尾（M6） | 已确认 | 2026-12-16，让第一个演示版本体现产品差异，不改变 D4 |
| D12 | 验证原型 R3 与 R4 的目标站点列表 | 已确认 | 2026-12-16，见 0.0 |
| D13 | Daily Brief 与 Routines 从 Phase 2 移到 Phase 4 | 已确认 | 2026-12-16，它们不在核心循环上。由 D20 更新编号 |
| D14 | Phase 0 先做 WebView 风险验证原型，再按 M1 到 M6 推进 | 已确认 | 2026-12-16 |
| D15 | R4 目标站点：用 Bluesky、W3Schools HTML Video 与阮一峰的网络日志替换 X、YouTube 与知乎 | 已确认 | 2026-12-16。被替换的站点需要登录账号；新站点无需登录即可加载 |
| D16 | 应用 LLM 后端使用本地 pi CLI；OpenAI 兼容、Anthropic 与 Ollama 保留为可选 provider | 已确认 | 2026-12-16。用户指定 pi 为后端。API Key 存放在 nsh-secure-storage |
| D17 | Vault 是普通 Markdown 文件夹并带 Git 历史；LLM 只写 wiki/、notes/、index.md 与 log.md；raw/ 只能新增 | 已确认 | 2026-12-16。由 ext/arcnote-core 的 paths.rs 与 apply_writes 强制 |
| D18 | 写入时把标题 wikilink 改写为 [[stem|Title]]，让 Obsidian 能解析 | 已确认 | 2026-12-16。用 Obsidian CLI 验证 |
| D19 | nsh-gpu-lexer、nsh-fonts 与 nsh-thinking-orbs 不加入 v1 | 已确认 | 2026-12-16。P2.6 已评估：内置 Editor 高亮、系统字体与静态思考文本已满足当前界面；为一个 git 依赖换不来可见变化，不值得 |
| D20 | 在 Phase 2 与 Agent 阶段之间插入 Phase 3，用于 UI/UX 优化；Agent 阶段顺延为 Phase 4 | 已确认 | 2026-12-17。新阶段先优化 Phase 2 核心循环，再开始连接器与自动化 |
| D21 | 侧栏标签可表示 Web 页面、Markdown Note 与 Agent 对话。Web 面板不显示自己的标签条 | 已确认 | 2026-12-17。Agent 对话使用现有 Chat 面板。选择侧栏标签时在 Split 工作区打开对应内容 |
| D22 | 指针悬浮在侧栏上时，触控板双指横向滑动切换 Space | 已确认 | 2026-12-17。与 Dia 一致。指针位于网页内容或其他面板上时，不触发 Space 切换 |
| D23 | 页面命令作用于最后点击或聚焦的面板，Captured 行打开选中的来源 | 已确认 | 2026-12-17。选择标签会把命令切回仍与活动标签匹配的面板 0。Captured 行打开或复用 Sources，并显示完整文件名 |
| D24 | Space 切换器位于侧栏顶部行、侧栏开关旁边，只显示 Space 名称。点击后打开 Space 选项框。每个 Space 有独立侧栏渐变 | 已确认 | 2026-12-17。操作者选择。Blue、Rose、Violet、Green 渐变 token 对位于 `design/THEME_zh.md` |
| D25 | 默认侧栏密度为标准：220px 宽度与 32px 行高 | 已确认 | 2026-12-17。操作者选择 |
| D26 | 默认 Home 页面显示居中的 Ask anything 输入框、Add tabs or files，以及 Chat、Note、Wiki、Sources 快捷操作 | 已确认 | 2026-12-17。操作者选择。Schedule 与 Autopilot 属于 Phase 4，不进入 Phase 3 |
| D27 | 每个 Tab 默认在 pane 0 中作为页面打开。打开页面不会创建 Split。Split 仍通过 Add > New Split、`⌘⇧S` 或 Splits 页面显式创建 | 已确认 | 2026-12-17。操作者选择。页面 Tab 使用 `page` 内容类型，不增加面板 |
| D28 | 持久侧栏内容只有简洁的 Tabs 列表。被移走的区块通过固定 Library Tab、Home 操作或命令面板作为页面 Tab 打开。Delete Split 保持为保存 Split 行上的直接操作 | 已确认 | 2026-12-17。操作者确认页面映射。快捷入口、Recents、Splits、Wiki、Notes、Chat、Captured、Downloads、外观与 Settings 不再是侧栏区块 |
| D29 | 语义颜色、字体、间距、圆角、控件高度与动效使用生成 token 和共享比例。Page 统一组合 `src/ui/controls.tsx` | 已确认 | 2026-12-18。对比度门禁通过 64 个组合。组件 gallery 可从 Settings 打开 |
| D30 | Library 默认使用目标 Grid，sections 布局保留为可测量变体 | 已确认 | 2026-12-18。在同一 720 × 480 typical fixture 中，Open Settings 单次运行 grid 为 0.350 秒，sections 为 4.244 秒 |
| D31 | 默认保留 Standard 密度。Compact 密度只是实验变体，不新增持久偏好 | 已确认 | 2026-12-18。Compact 把共享行从 32px 降到 28px、按钮从 28px 降到 24px，任务时间没有可测改善 |
| D32 | `⌘S` 保存当前 Note 或 Wiki 页面。Note 保存后打开 Read 模式，让焦点离开 Markdown 编辑器 | 已确认 | 2026-12-18。Light 与 Dark 的纯键盘核心循环均完成 9/9 步 |
| D33 | UI 回归证据在真实 macOS 窗口中使用确定性 fixture 和模拟 LLM 响应。Phase 4 行为仍不在范围内 | 已确认 | 2026-12-18。全新数据目录、离线页面、Page 矩阵、指针与键盘循环、无障碍、FPS、内存和变体驱动都可经 `scripts/ui-run.sh` 复现 |
| D34 | 命令面板提供 Ingest first inbox Source 与 Confirm ingest plan，支持纯键盘操作 | 已确认 | 2026-12-18。现有 Sources 与 Tab 路径保留。真实 provider 的 `phase3-exit` 与 `wiki-loop` 在 Light 和 Dark 下通过 |
| D35 | 保留 Space 渐变与 Source 域名、时间。Tab 的 Archive、Restore、Close 操作仅在行 hover 或键盘 focus-within 时显示 | 已确认 | 2026-12-18。用户选择。`ui-preferences.test.tsx` 通过 hover、键盘、减少动效、渐变与 Source 元数据检查 |

## 9. 维护方式

- 阶段开始或结束时更新状态表。
- 只有退出条件在运行的应用或指定命令中验证通过，才勾选任务。
- 决策记录在第 8 节。决策改变技术栈或范围时，更新 `docs/ARCHITECTURE_zh.md`。
- 保持本文件与 `docs/ROADMAP.md` 的标题逐一对应。
- 提交前运行 `scripts/check-docs.sh`。

## 10. 参考

- 产品：`docs/PRODUCT_zh.md`
- 架构：`docs/ARCHITECTURE_zh.md`
- 主题：`design/THEME_zh.md` 与 `design/dia-theme.json`
- NSH 生态扫描：`docs/research/nsh-ecosystem-2026-12_zh.md`
- NSH 目录：https://nsh.dev/directory
