# 核心循环重跑证据

英文版本: [RETRY.md](RETRY.md)

## 结果

产品源码与 `82be1fd3de63b052faeaef98f92f62a4611140d9` 一致。后续提交只修改核心循环驱动的 pointer 焦点处理及其证据。

首次完整 after 运行并不干净。Light 指针核心循环记录了五个失败步骤：`browse-navigate`、`capture`、`ingest-plan`、`ingest-confirm` 和 `open-wiki-page`。当时生成的报告计数为 **Before 4 / After 5**。warm 重跑通过，但 `d441b17` 的独立冷检查正确地失败了：全局 `mod+l`/Enter 可能在窗口焦点稳定前到达，取消草稿并停留在 Rendering Pipeline；随后 Capture 捕获的是该页面，而不是 Example Domain。

在全新冷宿主上，pointer 路径直接定位 Address 输入并使用其 submit 动作时，A/B 探针通过。修补后的完整核心循环驱动随后首次运行全部通过：Light 12/12、Dark 12/12、键盘 Light 9/9 和键盘 Dark 9/9。键盘 Light 的 `browse-keyboard` 使用了一次内部重试（7 个按键、8105 ms），但步骤通过。

整理后的最终报告计数为 **Before 4 / After 0**。只用 focused 运行替换了核心循环指标行和 `drives.log` 中的核心循环段；矩阵、无障碍、FPS、偏好和对照实验证据与首次完整运行逐字节一致。

## 证据文件

- [首次完整 drives](after/drives.initial.log)
- [首次指标](after/metrics.initial.txt)
- [首次英文报告](after/report.initial.md)与[中文报告](after/report.initial_zh.md)
- [因工具超时截断的首次尝试](after/drives.partial-timeout.initial.log)
- [较早允许的 warm 重跑](after/core-loop-retry.log)
- [独立冷头失败](after/core-loop-cold.log)
- [冷宿主定向 submit A/B 探针](after/cold-nav-probe.log)
- [焦点修复后的首次运行](after/core-loop-focused.log)
- [整理后的最终 drives](after/drives.log)与[指标](after/metrics.txt)
- [最终英文报告](after/report.md)与[中文报告](after/report_zh.md)

## 复现

```sh
bun run scripts/ui-report.ts
bun test ./scripts/ui-report.bun-test.ts
nsh test --target macos .agents/skills/verify-arcnote/drive/ui-core-loop.test.tsx
bash scripts/check-docs.sh
```

报告命令从提交中的最终指标和 drives 重建最终报告。运行 `scripts/ui-run.sh after` 会产生新测量并覆盖所选阶段的证据；这样做之前请先保存提交中的文件。

## 限制

首次完整 after 尝试在接近最终矩阵用例时被 600 秒工具超时截断。后来完成的首次运行提供了非核心证据和 After=5 报告。因此，最终 after 证据不是一次连续不间断的全套通过。

键盘导航仍使用全局 `mod+l` 和 Enter。`navigate` 内部的重试可能不被步骤级 `retries=0` 计数器记录，因此除了步骤总数，也要检查按键数和日志。

这些 UI 指标使用确定性 fixture 页面和应用内 fake LLM。独立验证中的另一些 raw-open macOS proof 使用了外部 fake `pi`；它们不是真实 provider 通过证明，真实 provider 的恢复行为也未在线上证明。焦点修复和证据整理期间没有修改产品源码。
