# ArcNote 路线图

英文版本: [ROADMAP.md](ROADMAP.md)

状态日期: 2026-12-16。

概念确认已经完成。应用代码尚未创建。下一步是 0.0 的技术风险验证原型，它阻塞 Phase 0 的所有里程碑。

## 1. 状态

| 阶段 | 范围 | 状态 | 进入条件 | 退出条件 |
|---|---|---|---|---|
| 概念确认 | 产品概念、技术栈、UI/UX、Dia 主题、NSH 生态扫描 | 已完成 | 无 | 文档评审完成，主题在 Customize 页面验证，范围确认 |
| Phase 0 | 浏览器外壳，第一个演示版本 | 未开始，等待风险验证原型 | 概念确认完成，验证原型的每个门槛都有记录结果 | 打包后的 macOS 应用可运行浏览器外壳。不包含 LLM、Wiki、Chat 与 Notes |
| Phase 1 | LLM Wiki 核心 | 未开始 | Phase 0 退出 | Ingest、Wiki 页面、带引用 Chat、Lint、Git 与 Notes 验证通过 |
| Phase 2 | Dia 式工作区 | 未开始 | Phase 1 退出 | Split 中的 Chat 与 Note 面板、Wiki Graph |
| Phase 3 | Agent、连接器与自动化 | 未开始 | Phase 2 退出 | Autopilot、连接器、Daily Brief、Routines、Deck、Windows |

## 2. Phase 0：浏览器外壳（第一个演示版本）

目标是用 macOS 应用还原 Dia 浏览器外壳的外观与交互，并通过 NSH WebView 打开真实网页。

Phase 0 先做风险验证原型，再按里程碑推进。每个里程碑结束时都要有可运行的应用和 Light 与 Dark 截图。上一个里程碑的退出条件通过之前，不开始下一个。

### 0.0 技术风险验证原型（阻塞项）

Phase 0 最大的风险在 WebView，不在组件库。每一项都有通过门槛。门槛失败会改变计划，所以在 M1 之前把每个结果记录到决策日志。

- [x] R3 与 R4 的目标站点（D12）：GitHub、Wikipedia、MDN、arXiv、Hacker News、一篇 Substack 文章、一个公开 Notion 页面、X、YouTube 与知乎。它们覆盖静态文档、长文、单页应用、登录墙与视频页。
- [ ] R1 多 WebView。在一个 macOS 窗口里分别挂载 1、2、4 个 WebView，记录每种数量下的常驻内存。门槛：4 个 WebView 时滚动仍然流畅。测得的数字决定每个 Split 的 WebView 上限。
- [ ] R2 浮层。在 macOS 的 WebView 上方打开 NSH 弹出层、对话框与命令面板。门槛：三者都显示在网页内容上方，并能获得键盘焦点。
- [ ] R3 正文提取。对每个目标站点运行 `WebView.evaluate`，提取标题、URL 与正文。门槛：10 个站点中至少 8 个的正文可用。记录每个失败项。
- [ ] R4 站点兼容。在 WebKit 中登录并使用每个目标站点。门槛：失败的站点列入风险表。
- [ ] R5 UI 库。分别用 nsh-longbridge 与 shadcn-nsh 实现标题栏、侧栏、标签、Split 面板与命令面板，覆盖 Dia Light 与 Dark。比较视觉还原、主题迁移成本、API 稳定性与未关闭 issue。门槛：选定一套库，记录为 D6。
- [ ] R5 改变 UI 库时，更新 `docs/ARCHITECTURE_zh.md` 与 `design/THEME_zh.md`。

退出：每个门槛都有记录结果。R1、R2 或 R3 失败时，先修订 Phase 0 范围，再开始 M1。

### M1. 一个窗口，一个页面

- [ ] 在 `docs/ARCHITECTURE_zh.md` 写出 Phase 0 的 Tab、Space、Split 与 Pane 状态形状和持久化格式。Phase 0 中 Pane 的 `kind` 只有 `web`，并为后续类型留出位置。
- [ ] 用 `nsh init` 创建 NSH mixed 项目，保留生成的 manifest 与入口接线。
- [ ] 用 nshvm 与 `.nsh_version` 锁定 NSH 0.9.0。
- [ ] 引入 nsh-icon、nsh-icon-lucide、nsh-directories、nsh-browsers 与 R5 选定的 UI 库。
- [ ] 把 `nsh.json` 的 `"theme"` 指向 `design/dia-theme.json`。应用外框 token 放在独立的 app token 模块中。
- [ ] 自定义标题栏，macOS 红绿灯放在侧栏顶部。
- [ ] 侧栏全高，默认 220px，可拖到 200px 至 360px。Light 下是渐变，Dark 下是纯炭黑。
- [ ] 工具栏高 52px，Light 与 Dark 下都是深色，包含后退、前进、刷新、地址栏与 `+ Add`。
- [ ] 一个 WebView 打开输入的网址。

退出：`nsh check` 与 `nsh test` 通过。应用能打开网址。Light 与 Dark 符合 `design/THEME_zh.md`，侧栏与工具栏可拖拽窗口。

### M2. 标签、地址栏与历史

- [ ] 使用 M1 的标签模型。每个活动面板挂载一个 WebView。后台标签保留 URL、标题、favicon 与历史。
- [ ] 新建标签、关闭标签、重排标签、切换标签。
- [ ] `onNavigationStateChange` 更新标题、URL、加载状态与前进后退状态。
- [ ] 后退、前进、刷新、停止加载与错误页。
- [ ] 通过 `onDownload` 管理下载。
- [ ] 地址栏。未聚焦时显示域名与标题，聚焦时可输入网址或搜索词。建议来自历史与打开的标签。
- [ ] 历史记录保存在本地。

退出：打开三个站点，切换标签，前进后退，刷新，下载文件，用键盘从地址栏搜索，重启后恢复历史。

### M3. Space

- [ ] 创建、重命名、删除与切换 Space。
- [ ] 每个 Space 保留自己的标签、Split 布局与强调色。
- [ ] 强调色与强度通过应用 token 改变侧栏与 `+ Add`。
- [ ] `⌘1` 到 `⌘9` 切换 Space。
- [ ] v1 的 Space 不隔离登录状态。在 Space 设置中说明这一点。

退出：两个 Space 保留各自的标签与主题，切换不丢失标签状态。

### M4. Split 网页面板

- [ ] Split 工作区支持网页面板。
- [ ] Add 菜单第一项是 Webpage。
- [ ] 拖拽面板边缘调整大小，最小化面板，关闭面板。
- [ ] Split 布局保存在本地，重启后恢复。
- [ ] 执行 R1 得出的 WebView 上限，挂起后台 WebView。

退出：创建两栏 Split，调整大小，重启应用后看到相同布局。

### M5. 命令面板、快捷键与打包

- [ ] `⌘K` 命令面板包含打开标签、切换 Space、新建标签、新建 Split、切换侧栏。
- [ ] 快捷键包括 `⌘T`、`⌘W`、`⌘L`、`⌘K`、`⌘\`、`⌘1` 到 `⌘9`、`⌘[`、`⌘]`。
- [ ] 每个纯图标控件都有 `accessibilityLabel`。
- [ ] `nsh package --target macos` 生成应用包。
- [ ] 在打包后的应用中按 NSH Design Guides 的 Finishing checklist 检查 Light 与 Dark。

退出：打包后的应用可运行 M1 到 M4，所有快捷键可用，检查清单通过或列出缺口。

### M6. 不接 LLM 的页面捕获

- [ ] 把当前页面以 Markdown 写入 `raw/` 文件夹，frontmatter 包含 URL、标题与捕获时间。使用 R3 的提取方式。
- [ ] 不接 LLM，不建索引，不生成 Wiki 页面。

退出：捕获三个页面，并用 Obsidian 打开这些文件。

### Phase 0 不做

- LLM、Wiki、Chat、Notes、Graph、Sources、Git，以及 M6 的 `raw/` 之外的所有 Vault 文件夹。
- Chrome 扩展、Chromium 引擎、云端同步、Windows、移动端。
- Notion 式块编辑器。

## 3. Phase 1：LLM Wiki 核心

目标：浏览与对话持续编译成一份由 LLM 维护的持久 Markdown Wiki。

- [ ] 1.1 Vault 结构：`AGENTS.md`、`index.md`、`log.md`、`raw/`、`wiki/`、`notes/`、`assets/`。
- [ ] 1.2 Rust 核心：Markdown 与 frontmatter 解析、wikilink、反向链接、链接图、全文搜索、Git 提交与回滚。
- [ ] 1.3 采集：在 M6 捕获的基础上增加选区与 Source 元数据。`raw/` 只追加。
- [ ] 1.4 Ingest：LLM 读取 Schema、索引与相关页面，写摘要页与实体页，更新索引与日志，创建 Git 提交。
- [ ] 1.5 Wiki 视图：页面、属性、反向链接、来源列表、`index.md`、`log.md`、变更历史。
- [ ] 1.6 Chat 面板：上下文 chip、带引用的回答、引用预览、File to Wiki。
- [ ] 1.7 Lint 视图：矛盾、过期声明、孤立页面、缺失页面、缺失链接、资料缺口。一键修复。
- [ ] 1.8 Note 编辑器：Write 与 Read 模式、wikilink 补全、frontmatter 属性。
- [ ] 1.9 nsh-secure-storage 保存 LLM API Key。Provider 接口支持 OpenAI 兼容 API、Anthropic 与 Ollama。
- [ ] 1.10 用 Obsidian 打开 Vault，验证 Markdown、wikilink、frontmatter 与资源。
- [ ] 1.11 边界测试：路径白名单、raw 不可修改、引用校验、回滚。

退出：Ingest 一个页面，看到 Wiki 页面与 Git 提交；提出带引用的问题；把回答写成 Wiki 页面；运行 Lint；编辑 Note；用 Obsidian 打开 Vault。

## 4. Phase 2：Dia 式工作区

目标：Split 工作区承载浏览、Ingest、提问这条核心循环，Wiki 增加图谱视图。

- [ ] 2.1 Split 中加入 Chat 与 Note 面板。
- [ ] 2.2 命名 Split、Split 主题、布局记忆、上下文自动收集与上下文 chip。
- [ ] 2.3 Note 与 Chat 互读互写，带补丁预览与撤销。
- [ ] 2.4 嵌套标签组、自动归档、Peek 预览。
- [ ] 2.5 用 nsh-graph 实现 Wiki Graph。
- [ ] 2.6 可选 nsh-gpu-lexer、nsh-fonts 与 nsh-thinking-orbs。

退出：在一个 Split 中完成浏览、Ingest、提问与编辑 Note，然后在 Wiki Graph 中找到结果。

## 5. Phase 3：Agent、连接器与自动化

目标：ArcNote 可以操作网页、连接外部来源，并按计划执行任务。

- [ ] 3.1 Autopilot：在 WebView 中点击、填表、导航，执行前确认。
- [ ] 3.2 Live sources：GitHub、Notion、Linear 等来源的变更进入收件箱。
- [ ] 3.3 nsh-oauth2 连接器。
- [ ] 3.4 Daily Brief：Wiki 变化、待处理来源、Lint 问题、最近标签与 Split。
- [ ] 3.5 Routines：定时 Ingest 与定时 Lint。
- [ ] 3.6 从 Wiki 页面生成 Deck。
- [ ] 3.7 移动端与 Windows。
- [ ] 3.8 可选 nsh-biometrics 应用锁与 a2ui-nsh 实验。

退出：Autopilot 完成一个需要确认的任务，连接器把变更带入收件箱，Routine 按计划运行 Lint，从 Wiki 页面生成 Deck。

## 6. 风险

| 风险 | 影响 | 应对 |
|---|---|---|
| NSH WebView 是 WebKit，不是 Chromium | 部分站点行为不同，不能装 Chrome 扩展 | 验证原型 R4 测试目标站点。后续评估原生 Chromium 组件 |
| macOS 上 NSH 内容可能无法盖住 WebView | 菜单、对话框与命令面板被网页遮挡 | 验证原型 R2 在任何界面工作之前测试 |
| 正文提取不稳定 | 捕获与 Ingest 的输入质量差 | 验证原型 R3 在目标站点上测量 |
| 多 WebView 内存占用 | 多标签与多面板 Split 卡顿 | 验证原型 R1 测量并确定每个 Split 的上限。后台标签挂起 |
| WebView 网站数据共享 | Space 之间无法隔离登录状态 | v1 把 Space 定义为组织、Wiki 与主题；无痕用 incognito；隔离登录等 NSH 提供数据存储 API 或自建原生组件 |
| Windows WebView2 子窗口遮挡 | 菜单与弹窗在 Windows 上被网页盖住 | macOS 优先；Windows 阶段改用原生弹层或 WebView2 合成方案 |
| NSH 0.9 仍在演进 | API 变化导致返工 | 锁定版本；实现前查 `.nsh/types` 与 release notes；保持 Rust 核心与 UI 解耦 |
| UI 库覆盖不足 | nsh-longbridge 缺少 TitleBar、DockArea、SplitView、Editor、DiffView 与 Chat 组件 | 验证原型 R5 对比 nsh-longbridge 与 shadcn-nsh，只选一套库 |
| Markdown 编辑器体验 | 富文本编辑成本高 | 先做 Write 与 Read 两种模式；块编辑器后置 |
| LLM 输出改动 Vault | 错误修改或路径越界 | 路径白名单；补丁预览；Git 提交；一键回滚；引用校验 |
| LLM 成本与隐私 | 长文与多次 ingest 消耗大 | 默认 BYOK 或 Ollama；上下文预算；Ingest 前显示将要读取的范围 |

## 7. 决策日志

| ID | 决策 | 状态 | 备注 |
|---|---|---|---|
| D1 | 产品名使用 ArcNote | 已确认 | 2026-12-16 |
| D2 | macOS 优先。v1 使用 NSH WebView，在 macOS 上是 WebKit | 已确认 | 2026-12-16 |
| D3 | Light 主题蓝色调亮。主题调整只通过 Customize 页面 | 已完成 | 2026-12-16，在 Customize 页面验证 |
| D4 | 第一个演示版本只做浏览器外壳，LLM Wiki 放到后续 | 已确认 | 2026-12-16 |
| D5 | 不引入 caoxing9/nsh-shadcn | 已确认 | 2026-12-16，见 `docs/research/nsh-ecosystem-2026-12_zh.md` |
| D6 | UI 库：nsh-longbridge 或 shadcn-nsh | 待确认 | 由验证原型 R5 决定 |
| D7 | 第一个演示版本包含 Split 网页面板与 Add 菜单的 Webpage 项 | 已确认 | 2026-12-16 |
| D8 | Note 编辑器先做 Markdown Write 与 Read | 待定 | Phase 1 |
| D9 | LLM 访问默认 BYOK 加本地 Ollama | 待定 | Phase 1 |
| D10 | 每个 Space 独立一个 Vault 文件夹 | 待定 | Phase 1 |
| D11 | Phase 0 以不接 LLM 的 `raw/` 捕获收尾（M6） | 已确认 | 2026-12-16，让第一个演示版本体现产品差异，不改变 D4 |
| D12 | 验证原型 R3 与 R4 的目标站点列表 | 已确认 | 2026-12-16，见 0.0 |
| D13 | Daily Brief 与 Routines 从 Phase 2 移到 Phase 3 | 已确认 | 2026-12-16，它们不在核心循环上 |
| D14 | Phase 0 先做 WebView 风险验证原型，再按 M1 到 M6 推进 | 已确认 | 2026-12-16 |

## 8. 维护方式

- 阶段开始或结束时更新状态表。
- 只有退出条件在运行的应用或指定命令中验证通过，才勾选任务。
- 决策记录在第 7 节。决策改变技术栈或范围时，更新 `docs/ARCHITECTURE_zh.md`。
- 保持本文件与 `docs/ROADMAP.md` 的标题逐一对应。
- 提交前运行 `scripts/check-docs.sh`。

## 9. 参考

- 产品：`docs/PRODUCT_zh.md`
- 架构：`docs/ARCHITECTURE_zh.md`
- 主题：`design/THEME_zh.md` 与 `design/dia-theme.json`
- NSH 生态扫描：`docs/research/nsh-ecosystem-2026-12_zh.md`
- NSH 目录：https://nsh.dev/directory
