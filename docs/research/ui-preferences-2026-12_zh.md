# 侧栏偏好证据，2026 年 12 月

英文版本: [ui-preferences-2026-12.md](ui-preferences-2026-12.md)

## 目标与决策

用户在测量驱动的 UI 重构后选择了三项偏好：保留 Space 渐变、仅在 hover 或键盘焦点时显示标签操作、保留 Source 域名与捕获时间。D35 记录该决策。早前的 [UI 重构研究](ui-refactor-2026-12_zh.md) 保持冻结，本文件记录后续变更，不修改旧研究。

## 实现

`Tab`、`BrowserState`、Vault 数据、无障碍标签与 test ID 均不变。`src/app/Sidebar.tsx` 使用以 `Tab.id` 索引的 `hoveredTab` 和 `focusedTab` 信号。Archive、Restore 和 Close 仅在行 hover 或包含键盘焦点时挂载，两种交互路径都结束后卸载。固定的 Library 行永远不挂载这些操作。

NSH 的 `View.onFocusIn` 与 `onFocusOut` 覆盖整个行子树。Tab 从行移动到 Archive、Restore 或 Close 时，操作保持挂载。没有增加计时器、全局存储、持久化偏好或新的动效系统。减少动效时同样直接显示。

`src/wiki/SourcesPane.tsx` 未改变。主要元数据行继续使用 `domainOf` 和 `humanTime`。

## 修改前与修改后证据

交互修改前，特征测试通过，证明 Work 与 Research 渐变、Archive 与 Restore、Close、固定 Library 行及 Source 元数据。随后三个目标测试因操作在静止时可见而失败，符合预期。日志：[修改前](../../design/metrics/ui-refactor/benchmark/preferences-before-implementation.log) 与 [修改后](../../design/metrics/ui-refactor/benchmark/preferences-after-implementation.log)。

| 检查 | 结果 |
|---|---|
| 静止 | Archive 与 Close 不存在 |
| 行 hover | 仅当前行显示 Archive 与 Close |
| 指针离开 | Archive 与 Close 再次消失 |
| 键盘 | 四次 Tab 显示 Home 操作。Enter 归档，Enter 恢复，Tab 后 Enter 关闭 |
| 减少动效 | 相同的直接显示与键盘路径 |
| 渐变 | Work `#78b4f2ff`；Research `#f4a7b9ff`；切回后恢复 Work |
| Source 元数据 | `fixture.local · Dec 9, 2026, 5:00 PM` |

最终偏好驱动通过 4/4 测试。提取的证据见 [preferences.txt](../../design/metrics/ui-refactor/after/preferences.txt)。截图：[静止](../../design/screenshots/ui-refactor/after/preference-rest.jpg)、[hover](../../design/screenshots/ui-refactor/after/preference-hover.jpg)、[键盘焦点](../../design/screenshots/ui-refactor/after/preference-keyboard-focus.jpg) 与 [Source 详情](../../design/screenshots/ui-refactor/after/preference-source-detail.jpg)。

## 验证

- 完整 after 运行零失败：11 个矩阵测试、4 个核心循环测试、2 个无障碍测试、3 个 FPS 测试、4 个偏好测试和 4 个对照实验。
- 122 个 headless 测试全部通过。`App.test.tsx` 在 macOS 通过 20/20 测试。`sidebar-navigation-keyboard.test.tsx` 通过 2/2 测试。
- `sidebar-navigation.test.tsx` 通过 2/2 测试。`sidebar-research.test.tsx` 重试完成全部 21 步，包括第 14 步 Archive 和第 15 步 Restore。日志见 [sidebar-research.log](../../design/metrics/ui-refactor/proofs/sidebar-research.log)。
- 最终包包含 228 张 before 截图和 239 张 after 截图，其中七张是偏好图片。

## 性能

[受控基准](../../design/metrics/ui-refactor/benchmark/README_zh.md) 在八核心且存在后台负载的机器上交替运行旧版本与新版本。每侧五次完整运行的核心循环中位数为旧版本 22.544 秒、最终版本 22.587 秒，范围重叠。每侧还各有一次导航失败，保留在日志和失败计数中。

受控 FPS 中位数在 Light 为旧版本 38、最终版本 39，在 Dark reduced motion 为 30 和 36，在 Extreme 四窗格为 40 和 41。p95 帧时间中位数分别为 8.65ms 和 8.83ms、2.22ms 和 2.24ms、19.42ms 和 18.96ms。这些结果不支持可测量的 FPS 退化，但不证明零掉帧。

最终 Light 的最大内存样本为 98.3MB，比旧版本最大值 92.8MB 高 5.5MB。该差异如实记录。完整套件的 Light 任务因导航耗时 7.406 秒而总计 28.422 秒。旧版本受控运行同样出现 29.001 秒、导航 7.713 秒的离群值。性能结论不采用单次离群值。

## 取舍与限制

隐藏操作让标题在静止时获得更多宽度，但降低操作的可见性。键盘焦点会显示相同操作，键盘驱动证明了完整的 Archive、Restore 和 Close 路径。用户选择接受这一取舍，而不是沿用早前的始终显示建议。

本次交互变更没有新的独立盲评。早前盲评不能证明静止隐藏状态。未运行 VoiceOver。两个附着式 restart proof 仍跳过。测试使用全新数据目录中的开发宿主，不是使用用户真实数据目录的打包应用。帧率离群值与内存样本保留在链接日志中。
