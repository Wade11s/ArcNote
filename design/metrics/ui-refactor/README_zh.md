# ArcNote UI 重构证据

英文版本: [README.md](README.md)

## 先读

- [before/after 对比报告](after/report_zh.md)
- [核心循环重跑与模拟限制](RETRY_zh.md)
- [原始重构研究](../../../docs/research/ui-refactor-2026-12_zh.md)
- [侧栏偏好证据](../../../docs/research/ui-preferences-2026-12_zh.md)
- [受控性能基准](benchmark/README_zh.md)
- [独立盲视评审](blind-review_zh.md)
- [独立代码评审与修复](code-review_zh.md)
- [既有 proof 结果](proofs/README_zh.md)
- [before 截图](../../screenshots/ui-refactor/before/)
- [after 截图](../../screenshots/ui-refactor/after/)

整理后的最终证据没有矩阵或交互失败记录。首次完整 after 运行记录了五个 Light 核心循环失败。warm 重跑通过，但独立冷检查暴露了 pointer 焦点竞态；驱动现在为 pointer 导航定位 Address 输入，focused 运行通过全部步骤。上方链接保留了初始、冷失败、A/B 和 focused 结果。首次完整证据中的 11 个矩阵测试、2 个无障碍测试、3 个 FPS 测试、4 个偏好测试和 4 个对照实验全部通过。focused 核心循环证据中的 4 个测试及全部步骤通过。64 组对比度检查通过。较早的 proof 包记录 20 个可独立运行的通过项和两个附着式 restart 跳过项。

## 复现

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

修改应用后重新运行 `scripts/ui-run.sh`。它会覆盖所选阶段的 `drives.log` 和提取的文本文件。`ui-report.ts` 生成 `report.md` 与 `report_zh.md`，并在任何 after 步骤不完整或矩阵失败时以非零状态退出。

双方各有三次 FPS 运行。`after/fps-repeat1.log` 与 `after/fps-repeat2.log` 是较早最终版本的补充运行，并非本精确 head；旧 UI 的补充日志位于 `before/`。旧/new 交替运行及错误计数见[受控基准](benchmark/README_zh.md)。

## 主要结果

- 较早的受控基准，并非本精确 head：核心循环中位数为旧版本 22.544 秒、最终版本 22.587 秒，每侧五次完整运行。范围重叠，不宣称存在可测量的任务时间差异。每侧另有一次导航失败，保留在日志中。
- focused 核心循环指针 Light：23.140 秒。指针 Dark：22.266 秒。双方均完成 12/12 步；首次 Light 失败保留在重跑证据中。
- focused 键盘 Light 和 Dark：75.178 秒与 68.086 秒，两种主题均完成 9/9 步。键盘 Light 的 `browse-keyboard` 使用了一次内部重试；baseline 的键盘步骤存在失败，因此不计算键盘提速百分比。
- Library Open Settings：本头同一任务 sections 为 4.209 秒，grid 为 0.350 秒。
- 较早的受控 FPS 中位数，并非本精确 head：Light 旧版本 38、最终版本 39；Dark reduced motion 为 30 和 36；Extreme 为 40 和 41。p95、超预算、内存与负载详情见基准报告。
- 偏好驱动：4/4 测试通过。操作在静止时隐藏，在 hover 或 focus-within 时显示，并可用 Tab 和 Enter 操作。渐变与 Source 域名、时间不变。
- 四窗格 Split 最终有四个当前 WebView。双方挂载高水位均为五，因为替换与清理重叠。
- 证据图片：before 228 张，after 239 张，其中七张是偏好图片。

## 限制

最终 after 耗时结合首次完整运行的非核心证据与 pointer 焦点修复后的 focused 核心循环运行。它们是单次任务测量，不是统计显著性估计，也不是一次连续不间断的全套通过。键盘导航仍可能在 `navigate` 内部重试，请按重跑证据检查按键数和日志。较早的受控基准每侧使用五次完整运行、单独记录失败，且早于最终 review-fix 栈。FPS 证据不证明零掉帧。该较早基准的最终 Light 最大内存样本比旧版本高 5.5MB。本轮没有目标用户 SEQ 或 SUS 研究，盲评由 AI 完成而非目标用户，且没有新的盲评覆盖偏好交互。未运行 VoiceOver。两个附着式 restart proof 未执行。最新的 raw-open 独立 proof 使用确定性 fake `pi`，不是真实 provider 验证。测试使用全新数据目录中的开发宿主，不是使用用户真实数据目录的打包应用。
