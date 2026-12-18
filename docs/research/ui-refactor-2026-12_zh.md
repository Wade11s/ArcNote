# ArcNote Phase 4 前 UI 重构证据，2026 年 12 月

英文版本: [ui-refactor-2026-12.md](ui-refactor-2026-12.md)

## 范围与一手来源

本次覆盖所有现有 Page、浮层，以及 browse、Capture、Ingest、Ask、File、Lint 和 Note 编辑循环。没有增加 Phase 4 功能，NSH 保持 0.9.0。只有确定性 UI 驱动使用模拟后端与 LLM 行为。

一手输入包括完整 NSH Design Guides、shadcn-nsh 0.20 源码与生成声明，以及本机 Dia 和 Obsidian 应用的直接检查。Dia 展示了 Pinned 与 Recents 分组、单选式标签，以及独立的 Recent tabs 和 Profile 控件。Obsidian 把文件操作集中在侧栏，把导航、标题、读写切换和更多操作放在同一页头。既有 ArcNote 审计只作为线索，不作为测量结论。

## 可复现方法

`src/fixture/` 通过现有 Rust Vault API 创建全新的 empty、typical、extreme 浏览器与 Vault 状态。extreme 包含中英混合长标题、大量标签、37 个 Work Wiki 页面、长 Chat 历史、大量浏览历史和四窗格。`src/llm/fake.ts` 提供确定性的 ingest、query、归档、lint 和 Note 编辑响应。离线 HTML 页面用于 Capture 与错误恢复，不依赖网络。

每次 `open()` 都使用全新数据目录。驱动通过 `nsh test --target macos` 在真实 macOS 宿主中运行。baseline 与最终包分别包含 228 和 232 张 JPEG 截图，以及原始日志、焦点轨迹、分步耗时、点击与按键数、布局探针、当前与挂载高水位 WebView 数量。

命令：

```sh
bash scripts/ui-run.sh before
bash scripts/ui-run.sh after
bun run scripts/ui-report.ts
bun run scripts/check-contrast.ts
nsh check
nsh test
bash scripts/check-docs.sh
bash scripts/check-toolchain.sh
```

`ui-report.ts` 会拒绝不完整的 after 步骤和矩阵失败。计时包含测试驱动和 NSH 静默等待，是任务时间，不是独立渲染基准。

## Baseline 缺陷

旧 UI 有七条矩阵或交互失败记录。extreme Dark、1024 × 768、200px 侧栏和长 Space 名下，Space 菜单无法打开。Note 编辑器消费 Tab，使两种主题都无法到达 Save。随后 Light 键盘路径无法重新打开命令面板。对比度门禁失败六组：Light destructive、success、warning、文档中的侧栏焦点环，以及两种主题的卡片边界。其他证据还显示 Wiki 操作拥挤、Library 过长、选中态不明显、原始 wikilink 语法和 Note 元数据重复行。

## 最终结果

11 个矩阵测试、4 个核心循环测试、2 个无障碍测试、3 个 FPS 测试和 4 个变体测试全部通过。`scripts/ui-report.ts` 报告 after 失败为零。64 组对比度检查在 Light 和 Dark 下全部通过。共享按钮暴露 selected、loading、disabled、hover、pressed 和键盘状态。空状态操作有独立无障碍标签。

在点击与按键数相同的情况下，两种主题的指针任务时间都缩短。这些是单次任务测量，不是显著性估计。

| 指标 | Baseline | 最终 | 变化 |
|---|---:|---:|---:|
| Light 指针核心循环，12 步 | 24.786 秒 | 22.353 秒 | 时间减少 9.8% |
| Dark 指针核心循环，12 步 | 25.272 秒 | 21.973 秒 | 时间减少 13.1% |
| Light 键盘核心循环 | 99.151 秒，7/9 步 | 67.583 秒，9/9 步 | baseline 不完整，不计算百分比 |
| Dark 键盘核心循环 | 95.914 秒，8/9 步 | 67.328 秒，9/9 步 | baseline 不完整，不计算百分比 |
| Library sections，Open Settings | 4.333 秒 | Grid 0.336 秒 | 单次少等待 3.997 秒 |
| Standard 或 Compact，Open Sources | 3.611 秒 | 3.744 秒 | 不根据时间差做决策 |

Library grid 作为默认，因为它让窄窗口顶部能到达所有目标。Standard 密度保持默认，因为 Compact 只降低行高，没有带来有用的耗时改善。`⌘S` 保存当前 Note 或 Wiki 页面，Note 保存后打开 Read 模式，让焦点离开消费 Tab 的编辑器。Ingest 计划与确认也有直接命令面板入口。

## 帧率、内存与 WebView 证据

双方各有三次 FPS 运行，范围重叠，因此没有可重复的退化证据，也不能证明零掉帧。

| 场景 | Baseline 中位 FPS | 最终中位 FPS |
|---|---|---|
| Light | 37、38、36 | 37、40、36 |
| Dark reduced motion | 33、37、19 | 23、20、26 |
| Extreme 四窗格 | 36、38、42 | 40、38、39 |

内存峰值仍在 baseline 范围内，after 为 92.6 至 149.4 MB，before 为 91.9 至 153.6 MB。四窗格 Split 最终有四个当前 WebView。双方挂载高水位都是五，因为替换的新 WebView 在旧实例清理前挂载。这是瞬时值，不表示最终保留五个面板。指针核心循环最终有一个当前 WebView，高水位为二。

## 独立盲评

独立 AI 评审在不知道实现和映射的情况下比较六组匿名 A/B 页面，六个页面都偏好重构结果。主要依据是选中边框、Library 入口、可读的 Wiki 链接、紧凑的 Sources 卡片和 Note 元数据同行。评审还发现含空格链接和 Auto-archive 文案问题，均已修复。其 Save 禁用观察符合未修改草稿的正确行为。

评审误认为 2 倍图片不是窄窗，实际图像是 720 × 480 逻辑像素。该推断不被采纳，结论使用真实的窄窗和四窗格驱动。

## 既有 proof

20 个可独立运行的既有 proof 文件通过。两个附着式 restart 文件因需要手动预置 dev session 而跳过，源码中已说明，不宣称完成 restart 验证。`phase3-exit` 与 `sidebar-research` 中记录了真实 provider 错误并完成恢复，确定性 UI 指标不依赖这些响应。

## 取舍与偏好

可测量的选择已经确定：Library grid、Standard 密度、共享语义 token、单一组件层、底部 Wiki 详情区和直接键盘命令。剩余偏好属于视觉或产品策略，不是测量得出的优劣。

1. 品牌处理：保留 Dia Space 渐变，或改用更平静的纯色侧栏。建议保留渐变，它保留 Space 身份，也没有一致的 FPS 损失。
2. 标签行操作：始终显示 Archive 与 Close，或仅在 hover 和 focus 时显示。建议目前保持可见，便于发现和键盘操作。只有在提供上下文菜单替代方案并获得目标用户证据后，再考虑 hover 显示。
3. Source 元数据：显示域名和时间，或在主行恢复完整 raw 路径。建议保留域名和时间。当前行更易读，Source 与 Ingest 操作仍可访问完整来源。

## 独立代码评审与 fixture 修正

独立代码评审覆盖了 40 个入选文件中的 39 个，仅跳过任务范围外的模型角色配置。评审确认的 Source ID 问题已修复：fixture Wiki 页面此前引用 slug，而不是 `Vault.capture` 返回的 ID。现在先捕获 Source，再写入真实 ID，因此 Sources 正确显示 ingested，也不再出现 `Unavailable source`。这是测量数据纠错，不宣称应用改善。

评审还推动了可滚动的 Wiki 详情、可见的横向滚动条、多窗格 `⌘S` 保存目标、百分号安全解码、完整 Lint 文本、更清楚的空状态文案、列表操作右对齐，以及 fixture 写入失败即中止。报告失败计数已去重。公共 API 注释与规范中的比例 token 被有意保留。无用导出、类型断言、重复变体和未使用参数已删除。

## 限制

本轮没有目标用户 SEQ 或 SUS 研究。独立盲评由 AI 完成，不是目标用户或独立人工设计师。未运行 VoiceOver。长帧离群值随运行变化，不能支持零掉帧结论。两个附着式 restart proof 未执行。五 WebView 的瞬时高水位已如实记录。测试使用全新数据目录中的开发宿主，不是使用用户真实数据目录的打包应用。
