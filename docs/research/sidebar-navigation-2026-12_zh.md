# Sidebar 导航研究，2026 年 12 月

英文版：[sidebar-navigation-2026-12.md](sidebar-navigation-2026-12.md)

本文件记录 Phase 4 之前的 Phase 3 Sidebar 深化工作。它记录当前 macOS App 的真实行为、Sidebar 入口清单、Tab、Space、Split 与 Pane 的语义、实验计划、真实 NSH 原型、设计者走查，以及等待操作者决定的产品选择。本文不增加 Phase 4 功能，也不修改产品代码。研究文件冻结。最终实现等待操作者的选择。

## 方法

当前 App 通过 `nsh test --target macos` 驱动，使用全新的隔离数据目录、真实网络页面（`https://example.com/` 与 `https://en.wikipedia.org/wiki/WebKit`），以及由 Capture、Ingest、Chat 归档和 Note 编辑生成的真实 Vault。驱动文件是 `.agents/skills/verify-arcnote/drive/sidebar-research.test.tsx`。它在 `design/screenshots/sidebar-research/` 生成 21 张截图、`browser-state.json`、Vault 副本和 `run.log`。

重启恢复使用一个以隔离 home 目录启动的开发会话，数据来自保存的 `browser-state.json` 和 Vault。附加驱动是 `.agents/skills/verify-arcnote/drive/sidebar-restart.test.tsx`。它生成 `22-restart-restore.png` 和 `23-restart-research.png`。这是开发宿主，不是打包后的 `.app`，也不是用户的真实数据目录。

原型是 `design/prototypes/sidebar/Prototype.tsx` 中的真实 NSH App。它在相同内容上有四个变体：Current（堆叠 Sidebar）、A Pages 菜单、B Library Tab、C 命令优先。它还有 Space 切换器、品牌和密度的原型控制。原型驱动是 `.agents/skills/verify-arcnote/drive/sidebar-prototype.test.tsx`。偏好测量驱动是 `.agents/skills/verify-arcnote/drive/sidebar-preferences.test.tsx`。截图在 `design/screenshots/sidebar-prototype/`。

没有可用的独立目标用户。走查是脚本化的设计者走查，不是用户测试。任务脚本是 `design/prototypes/sidebar/task-script.txt`。观察记录模板是 `design/prototypes/sidebar/observation-template.tsv`。没有编造参与者记录。

## 当前行为

### 场景与操作

研究场景有两个 Space，Work 中有四个 Tab（两个 Web 页面、一个 Chat 线程、一个 Note），一个由 Ingest 生成页面的 Wiki，一个已保存 Split，Lint 问题、Graph 和一个已 Capture 的 Source。驱动记录了以下操作。

| 操作 | 观察到的行为 | 证据 |
|---|---|---|
| 浏览 | 两个 Web Tab 加载真实页面。第二个 Tab 标题变为 `WebKit - Wikipedia`，两个页面进入 Recents。 | `01-start.png`、`02-second-web.png` |
| Capture | 工具栏 Capture 写入 raw Markdown 源文件，并显示带文件名的 `CAPTURED` 行。 | `03-captured.png`、`vault/raw/` |
| Ingest | Sources 面板规划 Ingest，确认后写入 Wiki 页面，Sidebar 的 Wiki 列表增长。 | `04-ingest-plan.png`、`05-ingested.png` |
| Chat 归档 | 新建 Chat Tab 提出带引用的问题。File to Wiki 创建新的 Wiki 页面。Chat 没有归档或删除操作。 | `07-chat-answer.png`、`08-chat-filed.png` |
| Note 编辑 | New Note 打开 Note Tab。标题和正文保存，Read 模式显示正文。Tab 标题保持 `New note`，Notes 列表显示 `Field notes`。 | `09-note.png`、`browser-state.json` |
| Wiki 检索 | 不存在 Wiki 检索界面。命令面板查询 `wiki` 只显示匹配的打开 Tab 和历史。`runSearch` 与 `searchHits` 没有 UI 调用方。 | `16-palette-wiki.png`、`src/wiki/vaultStore.ts` |
| Lint | Sidebar 的 Lint 运行 `runLint()` 并打开含三个问题的 Lint 面板。数量来自 `lintItems`。 | `12-lint.png` |
| Graph | Sidebar 的 Graph 打开 Graph 面板。 | `13-graph.png` |
| Split 保存与恢复 | Save Split 保存当前 Split。增加面板后当前 Split 变为三个面板。打开已保存 Split 恢复两个面板，并把三面板 Split 放入保存槽位。 | `10-split-three-panes.png`、`11-split-restored.png`、`browser-state.json` |
| Tab 归档与恢复 | Archive 设置 `archivedAt`，行显示 `archived`。Restore 清除它。归档的 Tab 仍留在列表中且仍可选中。 | `14-archived.png`、`15-restored-tab.png` |
| Space 切换 | 新 Space `Research` 切换为活跃 Space。Vault 树仍停在 Work。在 Research 创建 Note 会把 `notes/new-note.md` 写入 Work 的 Vault，并覆盖 Work 的笔记内容。 | `17-space-research.png`、`18-back-work.png`、重启证据 |
| 设置与主题 | Settings 打开 LLM 与 Vault 对话框。Theme 的 System、Light、Dark 位于 Sidebar 页脚。 | `19-settings.png`、`20-dark.png` |
| 重启恢复 | Work 恢复四个 Tab、已保存 Split 和面板布局。Research 恢复两个 Tab。活跃 Space 保持。主题通过 App 存储保持。Downloads、Captured 行和 Sidebar 宽度不保持。 | `22-restart-restore.png`、`23-restart-research.png` |
| 最小窗口 | 720 × 480 窗口保持 Sidebar 和工作区可见。 | `21-min-window.png` |

有一个会话内异常没有被隔离。按下 Lint 行显示三个问题后，后面的命令面板步骤显示 Sidebar Lint 计数为 0。重启后 Lint 面板显示 0 个问题。Lint 条目在刷新时重算，不存储在 `browser-state.json` 中。会话内下降的触发原因没有追查。

运行日志、`browser-state.json`、重启状态和 Vault 副本与截图一起保存在 `design/screenshots/sidebar-research/`，使证据在克隆后仍存在。

### Tab、Space、Split 与 Pane 模型

`BrowserState` 保存 `activeSpaceId`、`spaces` 和 `history`。`Space` 保存 `tabs`、`activeTabId`、一个当前 `split`、`savedSplits`、`contextChips`、`chatThreads`、`chat`、`activeChatId`、`tabGroups` 和可选的 `vaultPath`。`Split` 保存 `id`、`name`、`theme`、`layout` 和一至四个 `Pane`。`Pane` 有 `kind`、`target` 和 `state`。`Tab` 有 `content`（`web`、`note` 或 `chat`）、`groupId`、`pinned`、`splitId`、`paneId` 和可选的 `archivedAt`。

从代码和保存状态观察到的关系如下：

- Pane 0 是活跃面板（`activePane(space)`）。它显示活跃 Tab 的内容。选中 Tab 会把 Pane 0 同步到该 Tab 的 kind 和 target。
- 其他面板相互独立。它们可以是 Web、Chat、Note、Wiki、Sources、Lint 或 Graph。它们没有 Tab 条目。`addKindPane` 追加面板而不创建 Tab。
- `commandPane` 只存在于会话中。它跟随最后点击或聚焦的面板，供工具栏命令使用。选中 Sidebar Tab 会把它重置为 Pane 0。
- `Tab.paneId` 和 `Tab.splitId` 在 Tab 激活时重写。后台 Tab 保留内容元数据，不保留实时面板。
- 一个 Space 有一个当前 Split 和一个已保存 Split 列表。`saveSplit` 复制当前 Split 到 `savedSplits`，同名时覆盖。`openSplit` 交换当前 Split 与保存条目。`deleteSplit` 删除保存条目。`renameSplit` 只重命名当前 Split。
- 一个 Split 最多挂载四个面板。关闭 Pane 0 会激活下一个 Tab 并在新的 Pane 0 显示。关闭其他面板只移除该面板。
- Space 切换只改 `activeSpaceId`。它不调用 `openVault()`。Vault 根和树因此停在之前的 Space，直到另一个 Vault 操作刷新它们。

### Sidebar 入口清单

分类使用页面、命令、历史、状态或设置。最后一列说明固定方向下的入口：持久 Sidebar 只显示简洁 Tab，内容通过 Tab 打开为页面，操作放在所属页面内。标记为产品偏好的行等待操作者决定。

| Sidebar 入口 | 分类 | 去向与作用 | 所需状态 | 返回路径 | 简化后的入口 |
|---|---|---|---|---|---|
| `ArcNote` 字标 | 状态 | 页眉品牌标签。无操作。 | 无 | 无 | 产品偏好：保留或移除。 |
| Toggle sidebar | 命令 | 隐藏或显示 Sidebar。 | `sidebarVisible` 会话信号 | 同按钮或 `⌘\` | 保留一个窗口控制。 |
| Space 切换行与菜单 | 状态、导航 | 显示当前 Space、强调色点和 Tab 数。菜单切换、重命名、删除或新增 Space。 | `spaces`、`activeSpaceId` | Space 菜单或 `⌘1` 到 `⌘9` | 产品偏好：持久行、页眉菜单或隐藏。 |
| Quick link Search | 命令 | 打开命令面板。 | `paletteOpen` | Escape 或 `⌘K` | 工具栏 Omnibox 或命令面板。不再是 Sidebar 区块。 |
| Quick link Open new tab | 命令 | 新增并激活 Web Tab。 | Tabs | Tab 列表、`⌘T`、工具栏 Add | Tabs 页操作、工具栏 Add 和 `⌘T`。 |
| Quick link New Split | 命令 | 向当前 Split 增加 Web 面板。 | Split 面板数 | 面板标题或 Split 页 | Splits 页操作、工具栏 Add 和 `⌘⇧S`。 |
| Quick link Capture | 命令 | 捕获活跃 Web 面板到 `raw/`。 | 活跃 Web 面板、Vault 根 | Capture 结果和 Sources | 工具栏 Capture 和 Sources 页。 |
| Auto-archive | 命令 | 归档旧的未活跃 Web Tab。 | Tabs、历史、`pinned`、`archivedAt` | Tab 列表 | Settings 页的 Tabs 区。 |
| Tab 行 | 页面 | 在 Pane 0 激活 Web、Note、Chat 或页面 Tab。 | `tabs`、`activeTabId`、Pane 0 | Tab 列表 | Tab 列表。 |
| Archive 或 Restore Tab | 状态命令 | 设置或清除 `archivedAt`。 | `Tab.archivedAt` | 同一行 | Tabs 行的直接操作。保持一步。 |
| Close tab | 命令 | 在多于一个 Tab 时移除 Tab。 | `tabs`、`activeTabId` | Tab 列表 | Tabs 行的直接操作。 |
| Recents 行 | 历史 | 让命令面板导航到历史 URL，或从非 Web 面板打开 Web Tab。 | `history`、`commandPane` | 之前的 Tab | Recents 页作为 Tab 打开。行打开 Web Tab。 |
| 当前 Split 显示 | 状态 | 显示当前 Split 名称。 | `sp.split.name` | 无 | Splits 页或工作区页眉。 |
| Save Split | 命令 | 按名称保存当前 Split。 | `split`、`savedSplits` | Splits 页 | Splits 页操作。 |
| Gather context | 命令 | 把活跃 Tab 页面加入 Split 上下文标签。 | `activeTab`、`contextChips` | Chat 上下文栏 | Splits 页操作。 |
| Saved Split 行 | 状态、导航 | 交换当前 Split 与已保存 Split。 | `savedSplits`、`split` | Splits 页 | Splits 页或 Library 保存行打开 Split。 |
| Delete Split | 命令 | 删除已保存 Split。 | `savedSplits` | Splits 页 | 保存 Split 行上的直接删除。无子菜单。 |
| Rename Split | 命令 | 打开对话框并重命名当前 Split。 | `split.name` | 对话框取消或保存 | Splits 页操作。 |
| Split 主题色点 | 设置 | 设置 `split.theme`。 | `split.theme` | Splits 页 | Splits 页设置。 |
| Wiki Index | 页面 | 在 Index 视图打开 Wiki 面板。 | Vault Wiki 页面 | Wiki 面板标签 | Wiki 页面 Tab。 |
| Wiki Sources | 页面 | 打开或复用 Sources 面板。显示 Source 数。 | `sources` | Sources 面板 | Sources 页 Tab。Captured 合并到这里。 |
| Wiki Lint | 页面、命令 | 运行 `runLint()` 并打开 Lint 面板。显示问题数。 | `lintItems` | Lint 面板 | Lint 页 Tab。 |
| Wiki Graph | 页面 | 打开 Graph 面板。 | `wikiGraph` | Graph 面板 | Graph 页 Tab。 |
| Wiki 页面行 | 页面 | 加载 Wiki 页面并打开 Wiki 面板。显示前六页。 | `wikiPages`、活跃 Wiki 页面 | Wiki 面板或反链 | Wiki 页面 Tab。完整列表位于 Wiki 页。 |
| New note | 命令、页面 | 创建 Note 文件并打开 Note Tab。 | Vault notes、Tabs | Note Tab | Notes 页操作和工具栏 Add。 |
| Note 行 | 页面 | 加载 Note 并打开或复用其 Note Tab。 | `notes`、Tabs | Tab 列表 | Notes 页行打开 Note Tab。 |
| New chat | 命令、页面 | 新建线程并打开 Chat Tab。 | `chatThreads`、Tabs | Chat Tab | Chat 页操作和工具栏 Add。 |
| Chat 线程行 | 页面 | 打开或复用 Chat Tab。显示最近五个线程。 | `chatThreads`、Tabs | Tab 列表 | Chat 页行打开 Chat Tab。 |
| Captured 行 | 历史、状态 | 打开或复用选中最后捕获文件的 Sources 面板。 | `lastCapture`、`sources` | Sources 面板 | Sources 页行和 Capture 结果。不再是持久 Captured 区块。 |
| Capture 错误文本 | 状态 | 显示 `Capture failed: ...`。 | `captureError` | 下一次成功捕获 | Sources 页和工具栏中的捕获反馈。 |
| Downloads 行 | 状态 | 显示最近三个下载。按下处理为空。下载只存在内存。 | `downloads` | 无 | Downloads 页 Tab。行打开或选中下载。 |
| Space 强调色点 | 设置 | 设置 Space 强调色 token 和强度。 | `space.accent`、`space.intensity` | Space 菜单或 Settings | Settings 页或 Space 菜单。 |
| 面板计数文本 | 状态 | 显示 `N of 4 panes`。 | `split.panes` | 无 | 工具栏或工作区页眉，不再是 Sidebar 区块。 |
| Theme 切换 | 设置 | 设置 System、Light 或 Dark 并存储 `theme`。 | `themeMode` | Settings 或命令面板 | Settings 页外观。位置属于产品偏好。 |
| Settings 行 | 页面、命令 | 打开 LLM 与 Vault 设置对话框。 | LLM 设置、`vaultPath` | 对话框取消或保存 | Settings 页 Tab。 |
| Sidebar 拖动手柄 | 命令、状态 | 在 200 到 360 之间拖动 Sidebar 宽度。只存在会话。 | `sidebarWidth` | 拖动手柄 | 保留拖动手柄。 |

### 语义检查

打开不是同一套规则。Web Tab 来自 `addTab`、`addPane` 或 `navigate`。Note 和 Chat 行调用 `addContentTab`，按 kind 和 target 去重并创建 Tab。Wiki、Sources、Lint 和 Graph 调用 `addKindPane`，只增加面板，不创建 Tab。因此用户可能在 Workspace 看到 Wiki 页面，而 Sidebar Tab 列表仍选中一个无关 Tab。

切换对 Tab 内容是同一套规则。`activateTab` 把 Pane 0 设为 Tab 的 kind 和 target。对 Note 和 Chat，如果索引大于零的面板匹配，则连同布局条目移到索引零。否则 Pane 0 改变 kind 和 target。选择 Web Tab 会替换 Pane 0 内容，而 Note 或 Chat Tab 留在列表中。Note 标题编辑或 Chat 首条消息之后，活跃 Tab 标题可能仍是旧值。

关闭、归档和恢复不是同一套规则。Close 移除 Tab，并拒绝关闭最后一个 Tab。Archive 只设置 `archivedAt`。归档 Tab 仍可选中并保持活跃。Auto-archive 只处理旧的未活跃 Web Tab。模型中有 Pinned 且 auto-archive 会读取它，但没有 UI 设置它。模型和 store 中有 Tab groups，但没有 UI 渲染它们。Close 没有撤销。Restore 只清除 `archivedAt`。

保存 Split 不是保存模板。`saveSplit` 复制当前 Split 到 `savedSplits`。它的注释说会开始新的 Split，但代码保留当前 Split。`openSplit` 交换当前 Split 与保存条目，所以保存行接收上一个当前 Split 的名称、面板和布局。`renameSplit` 只改当前 Split 名称。

Space 切换和 Vault 不一致。`switchSpace` 只更新 `activeSpaceId`。`openVault` 在启动时和 Settings 保存后运行。研究运行中，切换到 Research 后仍显示 Work 的 Wiki 页面和 Notes 列表。在 Research 新建 Note 写入 Work 的 Vault 的 `notes/new-note.md`，覆盖了 Work 的笔记。`src/wiki/vaultStore.ts` 中的 `vaultRootFor` 定义了独立根，但没有 Space 切换调用它。

重启恢复通过 `parseState` 读取 `browser-state.json`，它丢弃未知字段、提升旧版 Web Tab，并让 Pane 0 对齐活跃 Tab。主题通过 App 存储保持。Sidebar 宽度、Downloads 和 `lastCapture` 不保持。Lint 条目在 Vault 刷新时重算，不存储在 `browser-state.json` 中。

两个 Sidebar 入口没有去向。Downloads 行调用空的 `onPress`。Captured 行依赖只存在于会话的 `lastCapture` 信号，所以重启后即使 raw 文件存在也会消失。

当前 UI 中不存在 Wiki 检索和 Chat 归档。`src/wiki/vaultStore.ts` 定义了 `runSearch` 和 `searchHits`，但从未调用。命令面板搜索命令、打开 Tab、Space 和历史。Omnibox 对纯文本运行 DuckDuckGo 搜索。Chat 线程没有归档或删除操作。File to Wiki 是唯一的归档路径。

## 实验

### 可测试方案与产品偏好

三个方案在相同内容集上构建为真实 NSH 可交互变体：

- **A. Pages 菜单。** Sidebar 页眉中的一个 Pages 控件打开一个扁平页面菜单。选择页面会把它作为 Tab 打开。没有 Library Tab。操作位于页面内。
- **B. Library Tab。** Tab 列表保留一个固定的 Library Tab。Library 页面列出 Wiki、Notes、Chat、Splits、Recents、Captured、Downloads 和 Settings 区块。行打开页面 Tab。Delete Split 直接位于保存 Split 行上。
- **C. 命令优先。** Sidebar 保留 Tabs 加一个打开命令面板的 Search 控件。`⌘K` 也会打开它。页面名称、Wiki 页面、Note、Chat、Space、主题和操作都是命令。没有 Pages 菜单和 Library Tab。

原型还有一个相同内容上的 Current 变体，保留堆叠 Sidebar。产品偏好通过原型控制单独测量，包括 Space 切换器行或页眉菜单、品牌开或关，以及标准或紧凑密度。

### 假设、任务、指标与失败条件

计划在原型运行前写成。假设：

- **H1。** 对指针用户，A 完成页面打开任务的首次点击错误更少、时间更短，并且直接打开页面比 B 点击更少。失败条件：多数参与者无法完成任务，或 A、B 中删除 Split 需要超过两次点击。
- **H2。** B 因 Library 命名所有区块和页面而提供最高的状态感知，代价是直接打开页面多一次点击。失败条件：参与者在 B 中完成任务后不能说出当前 Tab 或 Pane。
- **H3。** C 的可发现性最低。失败条件：五名参与者中没有差异，则 H3 未被证明。
- **H4。** 在 Current、A 和 B 中，Delete Split 距离保存 Split 行保持一次点击。失败条件：任何方案在 Delete Split 前增加子菜单。

任务 T1 到 T9：

1. 打开 Wiki 页面 `Reserved Documentation Domains`。
2. 打开 Sources 并找到已捕获的 Source `Example Domain`。
3. 打开 Splits 并删除已保存 Split `Reading`。
4. 打开 Note `Field notes`，加一行并保存。
5. 开始新 Chat 并发送一条消息。
6. 把外观切换到 Dark。当外观位于 Settings 时使用 Settings。
7. 打开 Recents 并前往 `WebKit - Wikipedia`。
8. 打开 Downloads 并找到 `webkit-notes.pdf`。
9. 切换到 `Research` Space，打开它的 Wiki 页面列表，再返回 `Work`。

每个任务的指标：首次点击正确、完成、误点、回退、完成时间、Space、Tab 与 Pane 状态感知、点击数和备注。失败条件：任务需要观察者帮助、打开错误页面、删除错误 Split、Delete Split 被埋藏、参与者连续两次说错 Space、Tab 或 Pane，或在 720 × 480 不滚动时显示少于两个 Tab。完整流程和模板在任务脚本与观察记录模板中。

### 设计者走查结果

所有原型变体都完成了所有任务。下表列出驱动在每个 `app.press` 调用周围计数的指针按压。键盘键入和清除不计入。运行日志保留自动化毫秒数，它包含固定等待和截图采集。它不是人的时间，也没有用于推荐。

原型在本次走查通过前经历了四次失败的驱动运行。Capture 结果卡片起初覆盖右上角页面按钮，现在启动时隐藏，只在 Capture 后显示。命令面板起初渲染为绝对定位浮层，在 NSH 测试树中收不到按压，现在渲染在工作区上方的内联面板。命令列表起初只显示 16 行，现在移除了上限。驱动在 C 的命令列表中键入查询来过滤。测量的 C 是这个内联过滤面板，不是带固定短列表的浮层。

| 任务 | Current | A Pages | B Library | C Command |
|---|---|---|---|---|
| T1 Wiki 页面 | 1 | 3 | 2 | 2 |
| T2 Sources | 1 | 2 | 2 | 2 |
| T3 Delete Split | 1 | 3 | 2 | 3 |
| T4 Note 编辑并保存 | 2 | 4 | 3 | 3 |
| T5 新建 Chat 并发送 | 2 | 4 | 3 | 3 |
| T6 外观 Dark | 1 | 3 | 3 | 2 |
| T7 Recents 到 WebKit | 1 | 3 | 2 | 3 |
| T8 Downloads | 1 | 2 | 2 | 2 |
| T9 Space 切换与 Wiki | 5 | 6 | 6 | 6 |
| 合计 | 15 | 30 | 25 | 26 |

Current T8 只因为 `webkit-notes.pdf` 在 Sidebar Downloads 区块可见而标记完成。该区块没有页面，行按压是空操作，计为一次点击。Current T6 用页脚 Theme Dark 控件一次点击完成。Current 的总点击低于所有候选，因为堆叠 Sidebar 提供直接的一键行。B 在三个候选中总点击最低。B 在每个任务上都等于或低于 A，并在 T1、T3、T4、T5 和 T7 更低。B 在 T3 和 T7 低于 C，在 T1、T2、T4、T5、T8 和 T9 与 C 持平，在 T6 高于 C。A 在 T6 不比 B 快，两者都需要三次按压。H1 的点击预测未获支持：A 没有在点击上胜过 B。H4 成立：在 Current、A 和 B 中，Delete Split 距离保存 Split 行都是一次按压。

设计者走查没有像用户那样测量首次点击错误、误点、回退或状态感知。这些单元格留空，直到任务脚本与独立参与者运行。

### 偏好测量

| 原型设置 | Sidebar 宽度 | 页眉高度 | 行高 | 首个 Tab 的 y | Sidebar 滚动高度 |
|---|---|---|---|---|---|
| 标准、品牌开、Space 行 | 220 | 36 | 32 | 141 | 746 |
| 紧凑、品牌开、Space 行 | 200 | 36 | 28 | 141 | 746 |
| 紧凑、品牌关、Space 行 | 200 | 36 | 28 | 141 | 746 |
| 紧凑、品牌关、Space 页眉菜单 | 200 | 36 | 28 | 101 | 746 |
| 紧凑、品牌关、Space 页眉菜单，720 × 480 | 200 | 36 | 28 | 101 | 406 |

隐藏品牌移除字标，但在 36px 页眉保留时不节省垂直空间。紧凑密度把 Sidebar 从 220 降到 200，行从 32 降到 28。把 Space 切换器从行移到页眉菜单，在 Tab 列表上方节省 40px。Space 名称仍显示在页眉按钮上，但 Tab 数和独立行消失。

### 推荐

推荐以 **B Library Tab** 作为入口模型，等待用户验证。推荐来自走查记录：B 完成全部九个任务，候选总点击最低（25），在每个任务上等于或少于 A，在 T1、T3、T4、T5 和 T7 低于 A，在 T3 和 T7 低于 C，并且保存 Split 行上有直接 Delete Split 操作。A 与 B 在 T6 都是三次按压。C 在 T6 少一次按压，并在六个任务上与 B 持平，但它依赖命令记忆或键入，而且命令列表不显示页面结构。B 让持久 Sidebar 只保留 Tabs，因为 Library 本身是固定 Tab，所有被移走的区块都打开页面 Tab，操作位于该页面内。

这个推荐是临时的。独立目标用户尚未测试，所以首次点击正确率、误点率、回退、人的完成时间和状态感知仍未验证。如果操作者比本任务组合更看重外观修改或 Settings，C 在外观上更快。如果受众是键盘优先，C 仍然可行。B 对 A 的领先也取决于原型的 Library 布局，它把页面列在两层下，而 A 的 Pages 菜单只列一层区块。

### 需要决定的产品选择

1. **Space 切换器作为常驻例外。** 选项：保留当前行（始终显示 Space 名称、强调色点和 Tab 数，花费 36px 加边距）；移到页眉菜单（测量到在 Tabs 上方节省 40px，名称仍在按钮上，去掉 Tab 数和独立行）；藏在菜单或命令后（常驻内容最少，增加一步并隐藏当前 Space）。问题：最终 Sidebar 应使用哪个选项？
2. **品牌与默认密度。** 选项：保留 ArcNote 字标；移除它（更少噪音，在 36px 页眉保留时不节省垂直空间，除非页眉并入标题栏）；默认标准密度（220px Sidebar、32px 行）或紧凑密度（200px、28px 行）。问题：保留还是移除字标，默认使用哪种密度？
3. **多一次点击的取舍。** 当前堆叠 Sidebar 在 T1 到 T9 使用 15 次脚本点击。推荐的 B 使用 25 次。选项：接受多出的点击换取更小的持久 Sidebar；或保留一个紧凑的常驻工具入口，例如 Library 行或短工具条，以减少点击。问题：多一次点击可以接受吗，还是应保留一个常驻工具入口？
4. **页面映射确认。** 固定方向把 Captured 合并到 Sources，把外观合并到 Settings，把 Recents、Downloads、Splits、Wiki、Notes 和 Chat 变成通过 Tab 打开的页面。Delete Split 保持直接。问题：确认此映射，或指出任何应保持独立入口的区块。

## 仍未验证

- 没有运行约五名参与者的独立目标用户测试。首次点击正确率、误点、回退、人的完成时间以及 Space、Tab 和 Pane 状态感知未验证。原型、任务脚本和观察记录模板已准备好重复测试。
- 最终导航模型未实现。由于操作者的选择优先，`docs/ROADMAP.md`、`docs/PRODUCT.md`、`docs/ARCHITECTURE.md` 和 `design/THEME.md` 尚未按选定模型更新。
- 研究场景通过 `nsh test --target macos` 在开发宿主上运行，不是打包后的 `.app`，也不是真实数据目录。重启恢复在隔离 home 目录的开发会话上运行。
- 本轮没有检查 VoiceOver、最终模型的焦点顺序、真实触控板 Space 滑动和真实文件下载。
- 原型使用预置内容和模拟页面，而不是实时 WebView 与 LLM。它只测量导航结构。

## 参考资料

- 当前研究场景：`.agents/skills/verify-arcnote/drive/sidebar-research.test.tsx`
- 重启附加驱动：`.agents/skills/verify-arcnote/drive/sidebar-restart.test.tsx`
- 原型：`design/prototypes/sidebar/Prototype.tsx`
- 原型驱动：`.agents/skills/verify-arcnote/drive/sidebar-prototype.test.tsx`
- 偏好驱动：`.agents/skills/verify-arcnote/drive/sidebar-preferences.test.tsx`
- 任务脚本：`design/prototypes/sidebar/task-script.txt`
- 观察记录模板：`design/prototypes/sidebar/observation-template.tsv`
- 研究截图：`design/screenshots/sidebar-research/`
- 原型截图：`design/screenshots/sidebar-prototype/`
- 研究证据：`design/screenshots/sidebar-research/run.log`、`design/screenshots/sidebar-research/browser-state.json`、`design/screenshots/sidebar-research/restart/`、`design/screenshots/sidebar-research/vault.tar.gz`
- 原型证据：`design/screenshots/sidebar-prototype/run.log`、`design/screenshots/sidebar-prototype/designer-walkthrough.tsv`、`design/screenshots/sidebar-prototype/preference-run.log`
- 产品：`docs/PRODUCT.md`
- 架构：`docs/ARCHITECTURE.md`
- 路线图：`docs/ROADMAP.md`
- 主题：`design/THEME.md`
