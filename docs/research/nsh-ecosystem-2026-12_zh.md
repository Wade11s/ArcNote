# NSH 生态扫描，2026 年 12 月

英文版本: [nsh-ecosystem-2026-12.md](nsh-ecosystem-2026-12.md)

扫描日期: 2026-12-16。来源包括 NSH 官方目录 https://nsh.dev/directory、GitHub 仓库元数据、README、文档站，以及在 ego-lite 中打开的在线演示。Star 数与版本会变化，只能作为参考信号，不代表质量保证。

本扫描已冻结。需要更新时另写一份带日期的扫描。各阶段引入计划与 UI 库决策只写在 `docs/ROADMAP_zh.md`。

## 结论

1. 不引入 https://github.com/caoxing9/nsh-shadcn 作为依赖。它是一套完整的 shadcn 移植，但不在 NSH 官方目录中，与 nsh-longbridge 的功能几乎完全重叠，引入后会形成两套组件库和两套主题系统。
2. 在 Phase 0 脚手架之前评估用 shadcn-nsh（https://github.com/aningdev/shadcn-nsh）替换 nsh-longbridge。shadcn-nsh 是官方目录里的 shadcn 风格条目，组件更多，star 更多，并且包含 ArcNote 做 Dia 式浏览器外壳需要的 TitleBar、DockArea、SplitView、Editor、Rich Editor、DiffView、Tree、DataTable 与 Chat 系列。
3. 在确定 UI 库之前做一个短的 macOS 验证原型。用两套库分别实现同一段浏览器外壳：标题栏、侧栏、标签、Split 面板、命令面板和 Dia Light 主题。比较视觉还原、主题迁移成本、性能与 API 稳定性，然后只选一套库。不要混用两套组件库。
4. 按阶段引入这些 NSH 生态工具：开发阶段用 nshvm，Phase 0 用 nsh-directories 与 nsh-browsers，Phase 1 用 nsh-secure-storage，Phase 2 用 nsh-graph，Phase 3 用 nsh-oauth2。可选工具见下文的其他 NSH 生态工具一节。

## nsh-shadcn 评估

仓库：https://github.com/caoxing9/nsh-shadcn

结论是不引入。它是忠实的 shadcn/ui 移植，有 60 个组件，创建于 2026-11-26，版本仍是 v0.1.x。它不在 NSH 官方目录中，与 nsh-longbridge 几乎完全重叠，并且缺少 Tree、DataTable、DockArea、TitleBar、Editor、DiffView 与 SplitView。引入它会让 ArcNote 出现第二套组件库和第二套主题系统。

## shadcn-nsh 评估

仓库: https://github.com/aningdev/shadcn-nsh
文档: https://shadcn-nsh.aning.dev/

截至 2026-12-16 的事实：

| 项目 | 值 |
|---|---|
| 版本 | 文档站为 v0.20.0 |
| 许可证 | MIT |
| Star 与 Fork | 44 star，4 fork，8 个未关闭 issue |
| 创建时间 | 2026-10-31 |
| 最近推送 | 2026-12-16 |
| 组件数 | 83 个组件，分为 Base、Enhanced、Desktop、Mobile、System |
| 分发方式 | TSX nshm（`nsh add github:aningdev/shadcn-nsh`）或 copy-into-app CLI（`npx shadcn-nsh@latest add <name>`） |
| 运行时依赖 | 无。基于 nsh/base，自带 39 个 UI 图标 |
| 官方目录 | 已收录于 nsh.dev/directory |
| NSH 版本 | NSH 0.9+ |

与 ArcNote 相关的组件：

- TitleBar：窗口拖拽栏、无边框窗口的窗口按钮、缩放手柄。
- DockArea：可停靠的工作区框架，支持标签、Split 与边缘停靠。
- SplitView：两列或三列导航栈。
- Resizable、Tabs、Command、Context Menu、Dropdown Menu、Menubar、Tooltip、Toast。
- Tree 与 DataTable，供后续 Wiki 使用。
- Editor、Rich Editor、DiffView、CodeBlock、TextView，供后续 Markdown 与差异审阅使用。
- Chat 系列：Attachment、Bubble、Marker、Message、Message Scroller、Trace。Trace 逐行展示 agent 的步骤。
- ColorPicker、DatePicker、Time Field、Emoji Picker 等输入组件。

主题系统：

- 两层结构。`theme.json` 保存 Light 与 Dark 的颜色、圆角、字体与 scrim。ThemeSpec 保存表面、控件、尺寸、阴影、反馈与动效。
- 内置主题包括 nsh-gallery、shadcn、apple、material、winui，以及按平台选择的 nativeTheme()。
- `defineTheme()` 从已有 spec 派生主题，`selectTheme()` 在运行时切换。
- 导出 W3C DTCG token 文件与 DESIGN.md。
- copy-in CLI 会写入 theme.json 与组件源码，文件归应用所有，`diff` 显示与 registry 的差异。

优点：

- 对 Dia 式浏览器外壳的组件覆盖最强。nsh-longbridge 缺少的标题栏、DockArea、SplitView、编辑器、差异视图、Tree、DataTable 与 Chat 组件它都有。
- MIT 许可证，官方目录收录，持续活跃，star 与 fork 都高于 nsh-longbridge。
- copy-in CLI 允许 ArcNote 拥有并修改组件源码，便于还原 Dia 的视觉细节。
- 内置主题与 `defineTheme` 为 Dia Light 与 Dark 配色提供了清晰路径。

风险：

- 只支持 TSX，没有 Rust 组件 API。ArcNote 的 UI 是 TSX，因此可以使用，但 Rust UI 代码无法共享组件。
- 项目年轻：创建于 2026-10-31，版本 v0.20.0，8 个未关闭 issue，API 可能变化。
- 主题系统分两层。迁移 Dia 配色需要 `theme.json`，可能还需要 ThemeSpec 处理表面与控件。
- 文档站的在线预览运行在 NSH web runtime 上，用 ego-lite 打开时可能需要几秒加载。macOS 原生渲染与性能需要在真实应用中验证。
- 组件面比 nsh-longbridge 大，共 83 个。只使用应用需要的部分。

结论：目前最适合替换 nsh-longbridge 成为 ArcNote 主 UI 库的候选。先在 Phase 0 做验证原型再决定。

## nsh-longbridge 评估

仓库: https://github.com/longbridge/nsh-longbridge
Customize 页面: https://longbridge.github.io/nsh-longbridge/customize

截至 2026-12-16 的事实：

| 项目 | 值 |
|---|---|
| 许可证 | Apache-2.0 |
| Star 与 Fork | 11 star，4 fork，3 个未关闭 issue |
| 创建时间 | 2026-11-26 |
| 最近推送 | 2026-12-15 |
| 组件数 | 54 个组件 |
| 分发方式 | 一个 Rust nshm，同时服务 TSX 与 Rust |
| 官方目录 | 已收录于 nsh.dev/directory |

优点：

- 三层 token 系统：种子、语义角色、组件 token。种子覆盖圆角、间距、控件高度、文字大小与动效时长。
- Customize 页面提供实时预览与生成的 JSON 主题。ArcNote 当前的 Dia 主题就是在这里生成并验证的。
- 一个 crate 同时提供 Rust 与 TSX API。
- 组件包含 Tree、DataTable、ResizablePanelGroup、Command、Tabs、Dialog、Sheet、Toast、SelectionBar、Shimmer，共 54 个。

对 ArcNote 的缺口：

- 没有 TitleBar、DockArea、SplitView、Editor、Rich Editor、DiffView、Chat 系列与 Sidebar。浏览器外壳需要基于 nsh/base 与 nsh/desktop 自行实现这些组件。

结论：在 shadcn-nsh 验证原型完成前，保留 nsh-longbridge 作为基线。无论最终选哪套库，Dia 主题的颜色角色都可以迁移。

## 其他 NSH 生态工具

Star 与许可证截至 2026-12-16。

| 工具 | 仓库 | Star 与许可证 | 作用 | 建议 |
|---|---|---|---|---|
| nsh-icon | https://github.com/native-shell/nsh-icon | 15 star，Apache-2.0 | Lucide、Heroicons、Tabler、Phosphor、Remix、Wonder 图标集，按 nshm 引入，只打包用到的图标 | 已采用 |
| nsh-directories | https://github.com/AkaraChen/nsh-directories | 3 star，Apache-2.0 | Rust 与 TSX 的平台标准配置、缓存、数据、运行时与用户目录 | Phase 0 引入，用于应用数据与默认 Vault 路径 |
| nsh-browsers | https://github.com/AkaraChen/nsh-browsers | 2 star，Apache-2.0 | 枚举已安装浏览器，并用指定浏览器打开 URL | Phase 0 引入，用于“在外部浏览器打开”与导入提示 |
| nsh-secure-storage | https://github.com/SuperNSH/secure-storage | 0 star，许可证未核对 | 基于 Keychain、AndroidKeyStore、Credential Manager、Secret Service 的安全键值存储 | Phase 1 引入，用于 LLM API Key 与 OAuth token |
| nsh-graph | https://github.com/JetSquirrel/nsh-graph | 16 star，Apache-2.0 | 基于 Canvas 的交互网络图：力导向、层次、环形、网格布局，平移、缩放、选择、社区折叠、PNG 导出，可选 Rust 后端 | Phase 2 引入，用于 Wiki Graph |
| nsh-flow | https://github.com/brilliantnz/nsh-flow | 1 star，MIT | 流程与图画布：节点、边、handle、缩略图、视口数学、Controller | Phase 2+ 可选，用于可编辑画布或白板。Wiki Graph 更适合 nsh-graph |
| nsh-gpu-lexer | https://github.com/AkaraChen/nsh-gpu-lexer | 0 star，MIT | 学习式语法高亮，提供 Editor 与 TextView hook，支持 CPU 与 GPU 后端 | Phase 1 可选，用于代码块与 Markdown 源高亮 |
| nsh-fonts | https://github.com/AkaraChen/nsh-fonts | 5 star，MIT 或 Apache-2.0 | 枚举系统字体家族 | Phase 1 可选，用于主题字体选择器 |
| nshvm | https://github.com/AkaraChen/nshvm | 1 star，无许可证文件 | NSH 版本管理器，支持 `.nsh_version`、semver、别名与校验和 | 开发阶段使用，锁定 NSH 0.9.0 |
| nsh-ui-sdk | https://github.com/realmorrisliu/nsh-ui-sdk | 27 star，许可证未核对 | 无样式 UI 原语与行为、契约测试、语义 agent bridge、可选 MCP server | Phase 2 可选，用于测试与 agent 检查。不要作为视觉 UI 层 |
| nsh-thinking-orbs | https://github.com/brookqin/nsh-thinking-orbs | 1 star，MIT | Shader 驱动的点状状态指示与思考光球 | Phase 1 可选，用于 Chat 思考状态 |
| nsh-oauth2 | https://github.com/longbridge/nsh-oauth2 | 5 star，许可证未核对 | NSH 应用的 OAuth 2 登录会话 | Phase 3 引入，用于 Notion、GitHub、Linear 连接器 |
| supernsh-icons | https://github.com/SuperNSH/icons | 2 star，MIT | 全部 Iconify 图标集，约 465,000 个图标，260 套，一个 Icon 组件 | 暂时不需要。nsh-icon 已覆盖 Lucide 等 UI 图标集，需要品牌图标时再评估 |
| nsh-system-controls | https://github.com/longbridge/nsh-system-controls | 0 star，许可证未核对 | iOS 与 Android 的原生分段控件、开关、日期时间选择器 | 不适用于 macOS。跳过 |
| nsh-miuix | https://github.com/ShintoKosei/nsh-miuix | 28 star，许可证未核对 | 小米 HyperOS 4 与 Miuix 组件、Liquid Glass、Monet 配色、580 个图标、MiSans | 视觉语言不同。跳过 |
| hero-nsh | https://github.com/c-w-xiaohei/hero-nsh | 4 star，Apache-2.0 | HeroUI v3 的 TSX 组件，60+ 组件 | 视觉语言不同。跳过 |
| nsh-neobrutalism | nsh.dev/directory | 0 star | 新粗野主义组件，53 个 TSX 组件，30 套配色 | 视觉语言不同。跳过 |
| Open Intelligent NSH | nsh.dev/directory | 0 star | 55 个 TSX 组件，solid-glass 视觉语言 | 视觉语言不同。跳过 |
| nsh-skia | https://github.com/SuperNSH/skia | 0 star | NSH 的 Skia 画布 | 不需要。Wiki Graph 由 nsh-graph 覆盖 |
| nsh-webgpu | https://github.com/SuperNSH/webgpu | 0 star | NSH 的 WebGPU | 暂时不需要 |
| nsh-ghostty | https://github.com/richerfu/nsh-ghostty | 2 star | Ghostty 终端引擎 | 不需要。ArcNote 不是终端 |
| nsh-o11y | https://github.com/JetSquirrel/nsh-o11y | 26 star，Apache-2.0 | 原生 Canvas 上的可观测性图表 | v1 不需要 |
| nsh-omarchy | https://github.com/huacnlee/nsh-omarchy | 12 star | Omarchy 主题组件 | 不需要。ArcNote 有自己的主题 |
| nsh-perform | https://github.com/brynnjustherenow/nsh-perform | 1 star | iOS Dynamic Island 与 Live Activities | 仅 iOS。跳过 |
| a2ui-nsh | https://github.com/yerlytech/a2ui-nsh | 1 star | 渲染 agent 描述的 A2UI 界面 | Phase 3+ 可选，用于 LLM 生成 UI 实验 |
| nsh-biometrics | nsh.dev/directory | 0 star | Face ID、Touch ID、Windows Hello、polkit | Phase 3 可选，用于应用锁 |
| nsh-firebase | nsh.dev/directory | 0 star | Firebase 服务 | 不需要。ArcNote 是本地优先 |
| nsh-platform-miniprogram | https://github.com/huacnlee/nsh-platform-miniprogram | 45 star | 微信小程序平台 | 不需要 |
| nsh-platform-harmonyos | https://github.com/huacnlee/nsh-platform-harmonyos | 33 star | HarmonyOS 平台 | 不需要 |
| native-shell-with-ns | https://github.com/nstudio/native-shell-with-ns | 23 star | NativeScript 集成 | 不需要 |
| nsh-vue | https://github.com/Snoozyman/nsh-vue | 1 star | NSH 的 Vue 单文件组件 | 不需要。ArcNote 使用 TSX |
| nsh-website-translates | https://github.com/native-shell/nsh-website-translates | 无 | 官网翻译数据 | 不需要 |

## 参考来源

- NSH 目录: https://nsh.dev/directory
- NSH 模块: https://nsh.dev/modules
- nsh-shadcn: https://github.com/caoxing9/nsh-shadcn 与 https://caoxing9.github.io/nsh-shadcn/
- nsh-shadcn DESIGN.md: https://github.com/caoxing9/nsh-shadcn/blob/main/DESIGN.md
- shadcn-nsh: https://github.com/aningdev/shadcn-nsh 与 https://shadcn-nsh.aning.dev/
- shadcn-nsh 架构: https://shadcn-nsh.aning.dev/docs/architecture
- shadcn-nsh 定制: https://shadcn-nsh.aning.dev/docs/customizing
- nsh-longbridge: https://github.com/longbridge/nsh-longbridge
- nsh-longbridge 组件: https://longbridge.github.io/nsh-longbridge/components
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
