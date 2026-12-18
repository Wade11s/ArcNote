# 既有 proof 驱动结果

英文版本: [README.md](README.md)

既有 proof 驱动均通过 `nsh test --target macos <drive>` 运行。本目录按驱动名保存日志。

| 结果 | 数量 | 驱动 |
|---|---:|---|
| 通过 | 20 | `capture-page`、`chat-capture`、`lint-fix`、`phase3-audit`、`phase3-exit`、`phase3-panes-core`、`phase3-shell`、`phase3-sidebar-main`、`sidebar-navigation`、`sidebar-navigation-keyboard`、`sidebar-navigation-states`、`sidebar-prototype`、`sidebar-preferences`、`sidebar-repeat-capture`、`sidebar-research`、`sidebar-space-vault`、`sidebar-split-theme`、`sidebar-tabs`、`wiki-loop`、`sidebar-navigation-restart-seed` |
| 作为附着式用例跳过 | 2 | `sidebar-restart`、`sidebar-navigation-restart-check` |

两个附着式文件要求手动预置 dev session，源码中已用 `test.skip` 标明该前提。本轮不把它们计为 restart 验证。

部分驱动已更新到当前产品模型。Webpage 打开 Page Tab，New Split 创建显式窗格，Sources 打开 Page Tab，Settings 先打开设置页再进入 LLM 对话框。这些调整保留被检查的用户行为，没有恢复已删除的旧 UI。

偏好验证也已通过：`ui-preferences.test.tsx` 通过 4/4 测试，`App.test.tsx` 在 macOS 通过 20/20 测试，`sidebar-navigation-keyboard.test.tsx` 通过 2/2 测试。`sidebar-research.test.tsx` 的重试完整执行了 21 步，包括第 14 步 Archive 和第 15 步 Restore，日志见 `sidebar-research.log`。

一次 `phase3-exit` 运行中，真实 provider 返回了无效 JSON；一次 `sidebar-research` 运行中返回了无效 Ingest 补丁。驱动记录了错误并验证重试与恢复。确定性的 UI 指标不依赖这些外部响应。
