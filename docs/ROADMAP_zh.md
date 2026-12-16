# ArcNote 路线图

英文版本: [ROADMAP.md](ROADMAP.md)

状态日期: 2026-12-16。

概念确认已经完成。应用代码尚未创建。下一步是 UI 库验证原型，它阻塞 Phase 0 脚手架。

## 1. 状态

| 阶段 | 范围 | 状态 | 进入条件 | 退出条件 |
|---|---|---|---|---|
| 概念确认 | 产品概念、技术栈、UI/UX、Dia 主题、NSH 生态扫描 | 已完成 | 无 | 文档评审完成，主题在 Customize 页面验证，范围确认 |
| Phase 0 | 浏览器外壳，第一个演示版本 | 未开始，等待 UI 库验证原型 | 概念确认完成，验证原型后选定 UI 库 | macOS 应用可运行浏览器外壳。不包含 Vault、LLM、Wiki、Chat 与 Notes |
| Phase 1 | LLM Wiki 核心 | 未开始 | Phase 0 退出 | Ingest、Wiki 页面、带引用 Chat、Lint、Git 与 Notes 验证通过 |
| Phase 2 | Dia 式工作区 | 未开始 | Phase 1 退出 | Split 中的 Chat 与 Note 面板、Daily Brief、Routines、Wiki Graph |
| Phase 3 | Agent 与连接器 | 未开始 | Phase 2 退出 | Autopilot、连接器、Deck、Windows |

## 2. Phase 0：浏览器外壳（第一个演示版本）

目标是用 macOS 应用还原 Dia 浏览器外壳的外观与交互，并通过 NSH WebView 打开真实网页。

### 0.0 UI 库验证原型（阻塞项）

- [ ] 用 nsh-longbridge 与 shadcn-nsh 分别实现同一段外壳：标题栏、侧栏、浏览器标签、Split 面板、命令面板、Dia Light 与 Dark 主题。
- [ ] 比较 Dia 视觉还原、主题迁移成本、macOS 性能、API 稳定性与未关闭 issue。
- [ ] 把选定的库记录到第 6 节决策日志，并更新 `docs/ARCHITECTURE.md`、`docs/ARCHITECTURE_zh.md`、`design/THEME.md` 与 `design/THEME_zh.md`。

退出：选定一套 UI 库。应用只使用一套库，不混用。

### 0.1 项目脚手架

- [ ] 在 ArcNote 用 `nsh init` 创建 NSH mixed 项目，保留生成的 manifest 与入口接线。
- [ ] 用 nshvm 与 `.nsh_version` 锁定 NSH 0.9.0。
- [ ] 引入 nsh-icon、nsh-icon-lucide、nsh-directories、nsh-browsers 与选定的 UI 库。
- [ ] 运行 `nsh check` 与 `nsh test`，没有错误。
- [ ] 运行 `nsh run`，看到应用窗口。

退出：应用在 macOS 上启动，检查与测试命令通过。

### 0.2 主题

- [ ] 把 `nsh.json` 的 `"theme"` 指向 `design/dia-theme.json`，文件内容来自 nsh-longbridge Customize 页面的原样输出。
- [ ] 应用外框专用 token 放在独立的 app token 模块或应用主题文件中。不要手改 `design/dia-theme.json`。
- [ ] 在运行的应用中检查 Light 与 Dark。库 token 只在 Customize 页面修改，再复制新的输出。

退出：运行的应用中 Light 与 Dark 渲染正确，主题文件与 Customize 页面输出一致。

### 0.3 窗口与外壳

- [ ] 自定义标题栏，macOS 红绿灯放在侧栏顶部。
- [ ] 侧栏全高，默认 220px，可拖到 200px 至 360px。
- [ ] 工具栏高 52px，Light 与 Dark 下都是深色，包含后退、前进、刷新、地址栏、上下文按钮与 `+ Add`。
- [ ] 侧栏顶部有 Space 切换器。
- [ ] Light 侧栏使用蓝色渐变，Dark 侧栏使用纯炭黑。

退出：窗口在 Light 与 Dark 下符合 `design/THEME.md`，侧栏与工具栏可拖拽窗口。

### 0.4 WebView 标签

- [ ] 标签模型包含 id、url、title、favicon、loading、canGoBack、canGoForward、groupId、pinned。
- [ ] 每个活动面板挂载一个 NSH WebView。后台标签保留 URL、标题、favicon 与历史。
- [ ] 新建标签、关闭标签、重排标签、切换标签。
- [ ] `onNavigationStateChange` 更新标题、URL、加载状态与前进后退状态。
- [ ] 后退、前进、刷新、停止加载与错误页。
- [ ] 通过 `onDownload` 管理下载。
- [ ] 历史记录保存在本地，显示在侧栏或历史页面。

退出：打开至少三个站点，切换标签，前进后退，刷新，下载文件，重启后恢复历史。

### 0.5 地址栏

- [ ] 未聚焦时显示域名与页面标题的面包屑。
- [ ] 聚焦时可输入网址、搜索词或 `wiki:` 占位查询。
- [ ] 输入网址直接导航。普通文本走配置的搜索引擎。
- [ ] 从历史与打开的标签中给出建议。
- [ ] `⌘L` 聚焦地址栏，Escape 回到页面。

退出：网址、搜索与建议流程都能用键盘完成。

### 0.6 Space

- [ ] 创建、重命名、删除与切换 Space。
- [ ] 每个 Space 保留自己的标签、Split 布局与强调色。
- [ ] 强调色与强度通过应用 token 改变侧栏与 `+ Add`。
- [ ] `⌘1` 到 `⌘9` 切换 Space。
- [ ] 记录 WebView 数据共享限制：v1 的 Space 不隔离登录状态。

退出：两个 Space 保留各自的标签与主题，切换不丢失标签状态。

### 0.7 Split 网页面板

- [ ] Split 工作区支持网页面板。
- [ ] Add 菜单第一项是 Webpage。
- [ ] 拖拽面板边缘调整大小，最小化面板，关闭面板。
- [ ] Split 布局保存在本地，重启后恢复。
- [ ] 限制每个 Split 的 WebView 数量，挂起后台 WebView。

退出：创建两栏 Split，调整大小，重启应用后看到相同布局。

### 0.8 命令面板与快捷键

- [ ] `⌘K` 命令面板包含打开标签、切换 Space、新建标签、新建 Split、切换侧栏。
- [ ] 快捷键包括 `⌘T`、`⌘W`、`⌘L`、`⌘K`、`⌘\`、`⌘1` 到 `⌘9`、`⌘[`、`⌘]`。
- [ ] 每个纯图标控件都有 `accessibilityLabel`。

退出：所有快捷键可用，命令面板可用键盘打开与关闭。

### 0.9 打包与验证

- [ ] `nsh package --target macos` 生成应用包。
- [ ] 打开打包后的应用，执行 Phase 0 检查清单。
- [ ] 截取运行中应用的 Light 与 Dark 截图。
- [ ] 按 NSH Design Guides 的 Finishing checklist 检查 Light 与 Dark。

退出：打包后的 macOS 应用可运行 Phase 0 外壳，检查清单通过或列出缺口。

### Phase 0 不做

- Vault、Markdown 解析、Git、LLM、Wiki、Chat、Notes、Graph、Sources、Brief、Routines、Autopilot。
- Chrome 扩展、Chromium 引擎、云端同步、Windows、移动端。
- Notion 式块编辑器。

## 3. Phase 1：LLM Wiki 核心

目标：浏览与对话持续编译成一份由 LLM 维护的持久 Markdown Wiki。

- [ ] 1.1 Vault 结构：`AGENTS.md`、`index.md`、`log.md`、`raw/`、`wiki/`、`notes/`、`assets/`。
- [ ] 1.2 Rust 核心：Markdown 与 frontmatter 解析、wikilink、反向链接、链接图、全文搜索、Git 提交与回滚。
- [ ] 1.3 采集：当前页面与选区写入 `raw/`，带 Source 元数据。`raw/` 只追加。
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

目标：Split 工作区达到 Dia 的日常使用水平，Wiki 增加图谱视图。

- [ ] 2.1 Split 中加入 Chat 与 Note 面板。
- [ ] 2.2 命名 Split、Split 主题、布局记忆、上下文自动收集与上下文 chip。
- [ ] 2.3 Note 与 Chat 互读互写，带补丁预览与撤销。
- [ ] 2.4 嵌套标签组、自动归档、Peek 预览。
- [ ] 2.5 Daily Brief：Wiki 变化、待处理来源、Lint 问题、最近标签与 Split。
- [ ] 2.6 Routines：定时 Ingest 与定时 Lint。
- [ ] 2.7 用 nsh-graph 实现 Wiki Graph。
- [ ] 2.8 可选 nsh-gpu-lexer、nsh-fonts 与 nsh-thinking-orbs。

退出：日常流程可以在 Split 中完成，包含 Wiki 上下文、笔记、Brief、Routines 与图谱视图。

## 5. Phase 3：Agent 与连接器

目标：ArcNote 可以操作网页并连接外部来源。

- [ ] 3.1 Autopilot：在 WebView 中点击、填表、导航，执行前确认。
- [ ] 3.2 Live sources：GitHub、Notion、Linear 等来源的变更进入收件箱。
- [ ] 3.3 nsh-oauth2 连接器。
- [ ] 3.4 从 Wiki 页面生成 Deck。
- [ ] 3.5 移动端与 Windows。
- [ ] 3.6 可选 nsh-biometrics 应用锁与 a2ui-nsh 实验。

退出：Autopilot 完成一个需要确认的任务，连接器把变更带入收件箱，从 Wiki 页面生成 Deck。

## 风险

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

## 6. 决策日志

| ID | 决策 | 状态 | 备注 |
|---|---|---|---|
| D1 | 产品名使用 ArcNote | 已确认 | 2026-12-16 |
| D2 | macOS 优先。v1 使用 NSH WebView，在 macOS 上是 WebKit | 已确认 | 2026-12-16 |
| D3 | Light 主题蓝色调亮。主题调整只通过 Customize 页面 | 已完成 | 2026-12-16，在 Customize 页面验证 |
| D4 | 第一个演示版本只做浏览器外壳，LLM Wiki 放到后续 | 已确认 | 2026-12-16 |
| D5 | 不引入 caoxing9/nsh-shadcn | 提议 | 见 `docs/research/nsh-ecosystem-2026-12.md` |
| D6 | UI 库：nsh-longbridge 或 shadcn-nsh | 待验证原型 | 阻塞 Phase 0.0 |
| D7 | 第一个演示版本包含 Split 网页面板与 Add 菜单的 Webpage 项 | 待确认 | Phase 0.7 前确认 |
| D8 | Note 编辑器先做 Markdown Write 与 Read | 待定 | Phase 1 |
| D9 | LLM 访问默认 BYOK 加本地 Ollama | 待定 | Phase 1 |
| D10 | 每个 Space 独立一个 Vault 文件夹 | 待定 | Phase 1 |

## 7. 维护方式

- 阶段开始或结束时更新状态表。
- 只有退出条件在运行的应用或指定命令中验证通过，才勾选任务。
- 保持 `docs/ROADMAP.md` 与本文件同步。
- 阶段决策改变技术栈或范围时，记录到第 6 节与 `docs/ARCHITECTURE_zh.md`。
- 主题调整通过 Customize 页面完成，把生成的 JSON 复制到 `design/dia-theme.json`，不要手改。

## 8. 参考

- 概念: `docs/PRODUCT_zh.md` 与 `docs/ARCHITECTURE_zh.md`
- 主题: `design/THEME.md` 与 `design/THEME_zh.md`
- NSH 生态: `docs/research/nsh-ecosystem-2026-12.md` 与 `docs/research/nsh-ecosystem-2026-12_zh.md`
- 主题文件: `design/dia-theme.json`
- NSH 目录: https://nsh.dev/directory
