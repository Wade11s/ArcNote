# ArcNote 视觉与主题规范

英文版本: [THEME.md](THEME.md)

本文件是 UI 参考。颜色、字号、动效数值来自 Dia 截图采样、Dia 官网样式和 nsh-longbridge Customize 页面。UI 库自验证原型 R5 起是 shadcn-nsh（D6）。

## 1. 来源

Light 外观取自用户提供的 Dia 截图（`Work` space）。第一次评审后，蓝色整体调亮：

- 默认 Blue Space 侧栏是蓝色竖向渐变，顶部 `#78B4F2`，底部 `#A6E4F7`。每个 Space 可使用第 4 节中的一组渐变：Blue、Rose、Violet 或 Green。
- 工具栏是深色 `#181A1B`，地址栏与工具栏同色，次要文字 `#9EA0A1`。
- `+ Add` 按钮是蓝色 `#0977C0`，文字白色。
- 侧栏文字是 `#181A1B`，分组标题与次要文字 `#283B46`。
- 选中行是浅蓝白色胶囊 `#E6F7FE`，文字 `#181A1B`。
- 截图中的网页内容是 Dia 官网的深色页面。ArcNote 的 Light 内容区使用浅色表面，主背景 `#F4FAFF`，卡片与 Wiki 纸面 `#FFFFFF`，保证长文阅读对比度。

Dark 外观取自本机 Dia 应用窗口截图：

- 工具栏 `#1D1F20`，地址栏 `#090A0A`，页面背景 `#121415`。
- 卡片 `#181A1B`，弹出层 `#1D1F20`。侧栏使用第 4 节中的四组带色调炭黑 Space 渐变；默认 Blue 从 `#1B2632` 到 `#111820`。
- 正文 `#F2F1EE`，次要文字 `#9C9A95`。
- 截图中的 `+ Add` 按钮是莓红色 `#872D4B`。它作为 Dark 默认 Space 强调色写入应用 token。

概念阶段的主题文件 `design/dia-theme.json` 由 nsh-longbridge Customize 页面生成并在页面预览中验证，作为 Dia 调色板的设计记录保留。应用主题是仓库根目录的 `theme.json`，由 `scripts/gen-theme.ts` 用同一组 Dia 颜色编译成 shadcn-nsh 的 `cssVars` 契约。主题调整修改 `scripts/gen-theme.ts` 里的色值，再运行 `bun run scripts/gen-theme.ts` 重写 `theme.json` 与 `src/theme/palette.ts`。`src/theme/dia.ts` 把这些 token 与 Light 侧栏渐变补进 `shadcn` 主题 spec。截图在 `design/screenshots/phase0-light.png`、`design/screenshots/phase0-dark.png` 与 `design/screenshots/phase0-split.png`。Customize 页面只覆盖 nsh-longbridge 的库组件，浏览器外框的 token 见第 4 节，放在应用 token 模块 `src/ui/tokens.ts`，同时编译进 `theme.json` 供库组件使用。

## 2. 种子

| Token | 值 | 影响 |
|---|---|---|
| `radius` | `8px` | `radius-sm` 6，`radius-md` 8，`radius-lg` 12，`radius-xl` 16 |
| `spacing` | `4px` | 所有间距按 4 的倍数 |
| `control-height` | `32px` | 桌面控件默认高度 32，`xs` 24，`sm` 28，`lg` 36 |
| `text-control` | `14px` | 控件文字 14，`xs` 12，`lg` 16 |
| `duration` | `160` | 出现过渡 160ms，按下 100ms，布局 180ms，表面切换 200ms，慢速 260ms |
| `font-sans` | 系统字体 | macOS 使用 SF Pro |
| `font-mono` | 系统等宽 | macOS 使用 SF Mono |

## 3. 库颜色 token

下表列出设计源色。主题文件保存的是 Customize 页面换算后的 OKLCH 值。

### Light

| Token | 源色 | 用途 |
|---|---|---|
| `background` | `#F4FAFF` | 应用主背景 |
| `foreground` | `#181A1B` | 正文与图标 |
| `card` | `#FFFFFF` | 卡片，使用默认值 |
| `card-foreground` | `#181A1B` | 卡片文字 |
| `popover` | `#FFFFFF` | 弹出层，使用默认值 |
| `popover-foreground` | `#181A1B` | 弹出层文字 |
| `primary` | `#0977C0` | 主按钮、选中、链接、焦点 |
| `primary-foreground` | `#FFFFFF` | 主色上的文字 |
| `secondary` | `#E6F5FD` | 次级按钮与填充 |
| `secondary-foreground` | `#181A1B` | 次级填充上的文字 |
| `muted` | `#EEF9FF` | 弱化表面、标签栏底色 |
| `muted-foreground` | `#4F6573` | 说明、时间、次要信息 |
| `accent` | `#E0F4FD` | 悬停、选中、菜单焦点 |
| `accent-foreground` | `#181A1B` | 强调表面上的文字 |
| `destructive` | `#C62828` | 危险操作、错误 |
| `destructive-foreground` | `#FFFFFF` | 危险按钮文字，使用默认值 |
| `success` | `#1F7A4C` | 成功状态 |
| `success-foreground` | `#FFFFFF` | 成功状态文字 |
| `warning` | `#8A5A00` | 警告状态 |
| `warning-foreground` | `#FFFFFF` | 警告状态文字 |
| `info` | `#0977C0` | 信息状态 |
| `info-foreground` | `#FFFFFF` | 信息状态文字 |
| `border` | `#6B8FA8` | 有意义的控件与卡片边界 |
| `input` | `#6B8FA8` | 输入框边框 |
| `ring` | `#0977C0` | 焦点环 |
| `chart-1` | `#0977C0` | 图表蓝 |
| `chart-2` | `#FA3D1D` | 图表红 |
| `chart-3` | `#FFB005` | 图表黄 |
| `chart-4` | `#C679C4` | 图表紫 |
| `chart-5` | `#7FB8F5` | 图表浅蓝 |
| `sidebar` | `#8FC9F5` | 侧栏底色，渐变中段 |
| `sidebar-foreground` | `#181A1B` | 侧栏文字 |
| `sidebar-primary` | `#0977C0` | 侧栏主操作 |
| `sidebar-primary-foreground` | `#FFFFFF` | 侧栏主操作文字 |
| `sidebar-accent` | `#E6F7FE` | 侧栏选中行 |
| `sidebar-accent-foreground` | `#181A1B` | 侧栏选中行文字 |
| `sidebar-border` | `#73B0E6` | 侧栏分隔线 |
| `sidebar-ring` | `#0B3B5C` | 侧栏焦点环 |

### Dark

| Token | 源色 | 用途 |
|---|---|---|
| `background` | `#121415` | 应用主背景 |
| `foreground` | `#F2F1EE` | 正文与图标 |
| `card` | `#181A1B` | 卡片 |
| `card-foreground` | `#F2F1EE` | 卡片文字 |
| `popover` | `#1D1F20` | 弹出层 |
| `popover-foreground` | `#F2F1EE` | 弹出层文字 |
| `primary` | `#EDEBE6` | 主按钮、选中 |
| `primary-foreground` | `#131516` | 主色上的文字 |
| `secondary` | `#242728` | 次级按钮与填充 |
| `secondary-foreground` | `#EDEBE6` | 次级填充上的文字 |
| `muted` | `#1B1D1E` | 弱化表面 |
| `muted-foreground` | `#9C9A95` | 说明、时间、次要信息 |
| `accent` | `#26292A` | 悬停、选中、菜单焦点 |
| `accent-foreground` | `#F2F1EE` | 强调表面上的文字 |
| `destructive` | `#FF5A3D` | 危险操作、错误 |
| `destructive-foreground` | `#1A0A06` | 危险按钮文字 |
| `success` | `#5CC98A` | 成功状态 |
| `success-foreground` | `#0E1F14` | 成功状态文字 |
| `warning` | `#FFB005` | 警告状态 |
| `warning-foreground` | `#2A1C00` | 警告状态文字 |
| `info` | `#6BA0FF` | 信息状态 |
| `info-foreground` | `#0A1428` | 信息状态文字 |
| `border` | `#646A6D` | 有意义的控件与卡片边界 |
| `input` | `#646A6D` | 输入框边框 |
| `ring` | `#7FA9FF` | 焦点环 |
| `chart-1` | `#7FA9FF` | 图表蓝 |
| `chart-2` | `#FF7A63` | 图表红 |
| `chart-3` | `#FFC94D` | 图表黄 |
| `chart-4` | `#F58BEF` | 图表紫 |
| `chart-5` | `#C9A79F` | 图表灰粉 |
| `sidebar` | `#17191A` | 侧栏底色 |
| `sidebar-foreground` | `#EDEBE6` | 侧栏文字 |
| `sidebar-primary` | `#EDEBE6` | 侧栏主操作 |
| `sidebar-primary-foreground` | `#131516` | 侧栏主操作文字 |
| `sidebar-accent` | `#242728` | 侧栏选中行 |
| `sidebar-accent-foreground` | `#F2F1EE` | 侧栏选中行文字 |
| `sidebar-border` | `#242728` | 侧栏分隔线 |
| `sidebar-ring` | `#7FA9FF` | 侧栏焦点环 |

## 4. 应用 token

这些 token 不属于 nsh-longbridge，属于 ArcNote 的浏览器外框、聊天与 Wiki 表面。它们不在 Customize 页面中，因此不要手工写入 `design/dia-theme.json`。把它们放在应用自己的独立 token 模块或独立应用主题文件中，通过 `ThemeScope` 或组件样式应用。NSH 的 token 只能是颜色、数字或字体，渐变由组件样式读取两个端点 token 后组合。

| Token | Light | Dark | 用途 |
|---|---|---|---|
| `browser-chrome` | `#181A1B` | `#1D1F20` | 工具栏背景 |
| `browser-chrome-foreground` | `#E8E9EA` | `#EDEBE6` | 工具栏主要图标与文字 |
| `browser-chrome-muted` | `#9EA0A1` | `#9C9A95` | 页面标题、次要文字 |
| `browser-chrome-border` | `#2B2D2F` | `#2A2D2E` | 工具栏下边线 |
| `browser-address` | `#181A1B` | `#090A0A` | 地址栏背景 |
| `browser-address-foreground` | `#E8E9EA` | `#EDEBE6` | 地址栏文字 |
| `browser-add` | `#0977C0` | `#872D4B` | `+ Add` 胶囊按钮，Space 强调色 |
| `browser-add-foreground` | `#FFFFFF` | `#FFFFFF` | `+ Add` 文字 |
| `browser-sidebar-top` | `#78B4F2` | `#17191A` | 基础侧栏顶部回退 |
| `browser-sidebar-bottom` | `#A6E4F7` | `#17191A` | 基础侧栏底部回退 |
| `space-blue-top` | `#78B4F2` | `#1B2632` | Blue Space 侧栏渐变顶部 |
| `space-blue-bottom` | `#A6E4F7` | `#111820` | Blue Space 侧栏渐变底部 |
| `space-rose-top` | `#F4A7B9` | `#2C1B22` | Rose Space 侧栏渐变顶部 |
| `space-rose-bottom` | `#F8D3DE` | `#1A1014` | Rose Space 侧栏渐变底部 |
| `space-violet-top` | `#C7A6F2` | `#231B2E` | Violet Space 侧栏渐变顶部 |
| `space-violet-bottom` | `#E4D3F8` | `#15101A` | Violet Space 侧栏渐变底部 |
| `space-green-top` | `#8FD3B0` | `#18261F` | Green Space 侧栏渐变顶部 |
| `space-green-bottom` | `#C7EBD7` | `#101814` | Green Space 侧栏渐变底部 |
| `browser-sidebar-foreground` | `#181A1B` | `#EDEBE6` | 侧栏文字 |
| `browser-sidebar-muted` | `#283B46` | `#9C9A95` | 侧栏分组标题与次要文字 |
| `browser-sidebar-hover` | `#D3ECFD` | `#1F2223` | 侧栏行悬停底色 |
| `browser-sidebar-selected` | `#E6F7FE` | `#242728` | 侧栏选中行 |
| `browser-sidebar-selected-foreground` | `#181A1B` | `#F2F1EE` | 侧栏选中行文字 |
| `browser-sidebar-ring` | `#0B3B5C` | `#7FA9FF` | 侧栏键盘焦点环 |
| `browser-divider` | `#2B2D2F` | `#2A2D2E` | 侧栏与内容之间、工具栏分隔 |
| `split-divider` | `#CDE6F7` | `#2A2D2E` | Split 面板分隔线 |
| `wiki-paper` | `#FFFFFF` | `#181A1B` | Wiki 页面纸面 |
| `wiki-link` | `#0977C0` | `#7FA9FF` | Wikilink 与引用 |
| `wiki-tag` | `#E6F7FE` | `#242728` | 标签与属性胶囊 |
| `chat-user` | `#E0F4FD` | `#242728` | 用户消息气泡 |
| `chat-assistant` | `#FFFFFF` | `#181A1B` | 助手回答表面 |
| `chat-assistant-border` | `#CDE6F7` | `#646A6D` | 助手回答边界 |
| `graph-node` | `#0977C0` | `#7FA9FF` | 图谱节点 |
| `graph-edge` | `#A9CCE6` | `#3A4A55` | 图谱连线 |

## 5. 字体与排版

| 角色 | 字体 | 字号与行高 | 用途 |
|---|---|---|---|
| 说明文字 | 系统无衬线 | 12 / 16 | 按钮、徽标、时间、计数、提示 |
| 小字 | 系统无衬线 | 13 / 18 | 列表行与次要信息 |
| UI 正文 | 系统无衬线，SF Pro | 14 / 20 | 表单与页面内容 |
| 区块标题 | 系统无衬线 | 20 / 28 | 页面标题 |
| 页面标题 | 系统衬线，New York 或 Georgia | 24 / 32 | Wiki 页面标题与大空状态 |
| 展示标题 | 系统衬线 | 30 / 36 | 仅作展示，不用于 Phase 4 功能 |
| 长文正文 | 系统无衬线 | 16 / 28 | Wiki 与 Note 阅读视图 |
| 代码与 Markdown 源 | 系统等宽，SF Mono | 14 / 22 | 代码块、Write 模式、属性 |

阅读文字不小于 12px。`src/ui/scales.ts` 是字号与行高的唯一来源。

衬线字体只用于展示与页面标题。工具栏、侧栏和控件不使用衬线字体。Dia 官网使用的 ABC Oracle 与 Exposure VAR 是商业字体，不随应用分发。

## 6. 间距、圆角与布局

| 项目 | 值 |
|---|---|
| 侧栏宽度 | 默认 220px，可拖到 200 至 360px |
| 工具栏高度 | 52px |
| 侧栏行高 | 标准 32px，Compact 实验 28px。默认使用 Standard（D31） |
| 共享列表行高 | 标准 32px，Compact 实验 28px |
| 共享按钮高度 | 标准 28px，Compact 或密集底部操作 24px |
| 侧栏左右内边距 | 12px |
| 内容区左右内边距 | 32px，窄窗口 20px |
| Wiki 阅读栏宽 | 最大 760px，居中 |
| Chat 面板宽度 | 360px，可拖到 320 至 480px |
| 控件圆角 | 8px，小型密集操作用 6px |
| 卡片圆角 | 12px |
| 胶囊圆角 | 9999px，用于 `+ Add`、标签、上下文 chip |
| 分隔线 | 1px。装饰线用 `line`，有意义的卡片与输入框边界用 `border` 或 `input` |
| 焦点环 | 3px 实线 `ring`，向外偏移 1px 或 2px。侧栏控件使用 `browser-sidebar-ring` |

## 7. 动效清单

这份清单是 NSH Design Guides 要求的动效参考。时长来自 `src/ui/scales.ts`。所有计时路径都经过 `motionDuration`，减少动效时移除时长。

| 元素 | 状态变化 | 工具 | 时长与曲线 | 减少动效 |
|---|---|---|---|---|
| 侧栏 | 展开与收起 | transition + LayoutAnimation | 180ms ease-out | 直接切换 |
| 侧栏行 | 悬停、focus-within、按下 | transition | 悬停 120ms。操作在 hover 或 focus-within 时直接挂载。按下 scale 0.97，100ms | 只变颜色，操作直接显示 |
| 浏览器标签 | 悬停、激活、新建、关闭 | transition + LayoutAnimation | 背景 120ms，新建淡入并上移 6px，160ms | 只淡入 |
| 地址栏 | 聚焦、下拉建议 | transition | 焦点环 120ms，建议列表 160ms | 直接显示 |
| Add 菜单 | 打开、关闭 | transition | 从触发点 scale 0.96 到 1，淡入 160ms | 直接显示 |
| Split 面板 | 新建、关闭、拖拽调整 | LayoutAnimation | 新建淡入并平移 8px，180ms；拖拽不设动画 | 直接切换 |
| Chat 消息 | 新消息、流式输出、引用悬停 | transition | 新消息淡入上移 6px，160ms；引用预览 150ms | 只淡入 |
| Ingest 流程 | 来源入箱、进度、页面变更卡片 | spring + transition | 来源 chip 用 spring，刚度 320，阻尼 28；变更卡片展开 200ms | 只淡入 |
| Wiki 页面 | 打开、切换、返回 | transition | 交叉淡入 160ms；反向链接面板滑入 180ms | 直接切换 |
| 命令面板 | 打开、关闭 | transition | scale 0.98 到 1，淡入 160ms | 直接显示 |
| 主题切换 | Light 与 Dark | transition | 表面交叉淡入 200ms | 直接切换 |
| Space 切换 | 侧栏与内容 | transition | 侧栏渐变 200ms，内容交叉淡入 160ms | 直接切换 |
| Toast | 出现、堆叠重排 | transition + LayoutAnimation | 滑入 8px 并淡入 160ms，重排 180ms | 只淡入 |

## 8. 组件映射

| 界面元素 | 使用组件 | 说明 |
|---|---|---|
| 共享页面控件 | `src/ui/controls.tsx`，基于 shadcn-nsh | 按钮、列表行、区块标题、卡片、通知、空状态、页面标题与滚动容器各有一套实现。`src/ui/scales.ts` 管理字体、间距、圆角、控件高度与动效 |
| 设计系统 gallery | `src/ui/GalleryDialog.tsx` | 从 Settings > Component gallery 打开，在 Light 与 Dark 下检查共享控件状态，不增加产品 Page |
| 窗口与标题栏 | `nsh/desktop` 的 `Window` 与自定义标题栏 | 红绿灯放在侧栏顶部，侧栏与工具栏可拖拽窗口 |
| 侧栏 | `ResizablePanel`、`ScrollArea`、`Button`、`Tree` | 顶部行包含侧栏开关与 Space 名称。内容区只有简洁的 Tabs 列表；Space 选项框包含切换与 Space 操作 |
| 工具栏 | `Button`、`Input`、`Badge`、`Avatar` | 图标按钮用 `iconOnly` 与 `accessibilityLabel` |
| 地址栏 | `Input` 或自定义组合 | 显示域名与页面标题的面包屑，聚焦时变成输入框 |
| 侧栏标签 | `SidebarRow`，带类型图标与选中状态 | 侧栏是唯一的标签条。固定的 Library Tab 没有关闭或归档操作。Home、Web、Note、Chat 与页面 Tab 共用一个列表。关闭与归档操作仅在行 hover 或键盘 focus-within 时挂载，归档使用 Archive 图标 |
| Split | `ResizablePanelGroup`、`ResizablePanel` | 面板头部是自定义组合，包含面板类型图标与菜单。Split 主题 token 为面板头部标题与分隔线着色 |
| Chat | `ScrollArea`、`Item`、`Textarea`、`Button`、`Badge`、`HoverCard` | 上下文 chip 用 `Badge`，引用预览用 `HoverCard` |
| Wiki | `Tree`、`Breadcrumb`、`Tabs`、`ScrollArea`、`Badge`、`Table`、`Empty` | 页面、反向链接、来源、Lint 用 `Tabs` 切换 |
| Note | 自定义 Markdown 编辑器 | Write 模式用等宽文本编辑器，Read 模式渲染 Markdown |
| 命令面板 | `CommandDialog` | `⌘K` 打开 |
| 对话框与菜单 | `Dialog`、`AlertDialog`、`Sheet`、`Popover`、`DropdownMenu`、`ContextMenu`、`Toast`、`Tooltip` | 删除等不可撤销操作前用 `AlertDialog` |
| 图标 | `nsh-icon` 与 `nsh-icon-lucide` | 默认 16px，工具栏 18px，品牌图形用自定义 SVG |

## 9. 应用方式

`nsh.json` 设置 `"theme": "./theme.json"`，`src/theme/dia.ts` 在导入时调用 `selectTheme(dia)`。Space 强调色通过 `setSpaceAccent` 选择 token，应用到 `+ Add`，并通过 `spaceSidebarFill` 应用到侧栏渐变。展示代码只读 token（`src/ui/tokens.ts` 的 `tokens()` 或库的 `colors` / `surface`），不写十六进制颜色。调整主题时修改 `scripts/gen-theme.ts` 的色值，再运行 `bun run scripts/gen-theme.ts` 重写 `theme.json` 与 `src/theme/palette.ts`，不要手改 `theme.json`。

## 10. 页面状态矩阵

每个 Page 使用共享控件表达这些状态。只读取本地状态的视图不伪造加载状态。LLM 与 Capture 操作显示真实的等待状态。

| Page 或浮层 | 空状态 | 等待状态 | 错误状态 | 成功与长内容 |
|---|---|---|---|---|
| Home | 输入框与四个快捷操作 | Chat 操作时禁用发送 | 操作通知 | 上下文 chip 换行，窄面板中的快捷操作横向滚动 |
| Library | 区块计数为零，操作仍可用 | 本地数据无加载状态 | 适用时显示 Vault 通知 | Grid 让目标入口靠近顶部。每个区块最多五行，完整列表留在各自 Page |
| Wiki 索引 | 带 Open Sources 的空状态 | 本地数据无加载状态 | Vault 通知 | 页面行省略，列表滚动 |
| Wiki 页面 | 带 Open Sources 的空状态 | 保存与 LLM 操作显示等待状态 | Vault 通知 | 两行标题、横向操作条、760px 阅读栏、底部 Backlinks、Sources 与 History 检查区 |
| Sources | 带 Capture 的空状态 | Capture 与计划按钮显示 spinner 和 busy | 内联错误通知 | 标题两行、域名与时间一行、状态徽标、选中边框、Ingest 计划卡 |
| Lint | 带 Run LLM lint 的空状态 | Run 按钮显示 busy | 内联错误通知 | 证据与修复最多三行。禁用操作说明没有自动修复 |
| Graph | 带 Open Sources 的空状态 | 原生图布局 | 空图没有独立错误路径 | 标题保留节点与连线计数，Fit 与图例可用 |
| Notes 与 Chat 列表 | 带 New note 或 New chat 的空状态 | 本地数据无加载状态 | 适用时显示 Vault 通知 | 标题省略、元数据、滚动列表 |
| Chat | 空回答状态 | 发送与归档显示 busy | 内联操作通知 | 消息滚动。上下文与回答操作使用横向条，引用换行 |
| Note | 未打开 Note 时显示空状态 | 无修改时禁用保存，Note 编辑显示等待状态 | Vault 通知 | 宽度允许时 Title 与 Tags 同行。Write 与 Read 模式。`⌘S` 保存并打开 Read 模式 |
| Splits | 无保存 Split 的状态 | 本地数据无加载状态 | 无独立错误路径 | 保留四窗格上限。保存行保留直接 Delete |
| Recents | 解释浏览历史的空状态 | 本地数据无加载状态 | 无独立错误路径 | 标题省略，显示域名 |
| Downloads | 空状态 | 行上保留下载状态 | 行上保留失败状态 | 选中文件详情换行，文件名省略 |
| Settings | 不适用 | 保存使用现有设置状态 | 内联错误通知 | Appearance、Space color、Tabs、Vault 与 LLM 分组。组件 gallery 在对话框中打开 |
| 菜单、命令面板、对话框 | shadcn-nsh 提供无结果状态 | 等待操作使用控件状态 | 操作拥有错误时内联显示 | 焦点留在浮层，Escape 关闭，长名称省略，200px 侧栏中的 Space 名仍可使用 |

## 11. 应用更新后的组件层

`src/ui/controls.tsx` 组合 shadcn-nsh 控件。Page 不再定义第二套按钮、列表行、空状态、通知或区块标题。`src/ui/variant.ts` 通过 `host.params.fixture.variant` 提供 `compact`、`sections`、`grid` 实验变体，默认是 Standard 密度加 Library grid。变体决策记录在 `docs/ROADMAP_zh.md`。

Customize 页面的验证步骤：

1. 打开 `https://longbridge.github.io/nsh-longbridge/customize`。
2. 在 Light 与 Dark 下分别设置第 3 节的种子与颜色。
3. 读取页面生成的 `my-theme.json`，确认 `light` 与 `dark` 段。
4. 用顶部外观按钮切换预览，检查 Light 与 Dark 截图。

验证原型 R5 与里程碑 M1 在运行的应用中渲染了主题。Light、Dark 与 Split 截图在 `design/screenshots/phase0-light.png`、`phase0-dark.png` 与 `phase0-split.png`。已按收尾清单检查，缺口列在 `docs/ROADMAP.md` 的 M5。Phase 3 已在真实应用中验证 Chat 与 Wiki token，收尾时的 Light 与 Dark 截图位于 `design/screenshots/phase3/exit/`。
