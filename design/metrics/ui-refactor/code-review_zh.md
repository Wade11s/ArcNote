# 独立代码评审与修复

英文版本: [code-review.md](code-review.md)

## 覆盖范围

本次 delegation 模式评审先使用 OCR 的文件预览与规则分组，再执行仓库要求的 comment-sicko 评审。40 个入选文件中评审了 39 个。`.pi/pstack-models.json` 因不属于本任务改动而跳过，覆盖率为 97.5%。读取结果后，评审句柄 `ca7b11` 已停止并删除。

## 已接受的问题与修复

- Source 关系：`src/fixture/build.ts` 先捕获 Source，再写 Wiki 页面，并保存 `Vault.capture` 返回的真实 ID。缺失 slug 会中止 fixture 构造。这是数据纠错，不宣称应用改善。
- 窄窗 Wiki 详情：Backlinks 与 Sources 可在 116px 检查区内滚动。标签条和页面操作显示横向滚动条。Light 与 Dark 四窗格 proof 中 Rollback 保持可见。
- 键盘保存：`⌘S` 按命令面板的 Note 或 Wiki 目标加载并保存，不再只依赖全局活动页面。
- Markdown 与输入：wikilink 中的字面百分号不再抛错。离线搜索解码有保护。重复的 H1 和模拟摘要标题已删除。
- 布局与文案：Notes 和 Chat 标题正确占用剩余宽度，Chat 上下文提示指向上方，Library Settings 不再重复或留下空标题。
- 内容与失败处理：Lint 证据不再截断。无法识别的模拟 LLM 提示会报错，不再返回错误 JSON 形状。Vault 写入失败会中止 fixture 构造。
- 证据：`scripts/ui-report.ts` 对重复失败行去重。

评审的 High 与 Medium 问题已全部修复。主代理自查发现的多窗格保存问题也已修复。

## 删除与约束

共删除 11 处无用导出、未使用参数、未使用导入，以及不必要的类型断言或重导出，包括 `diagResetFocus`、`diagWebViewCount`、`resetFixtureApplied`、`fixtureTheme`、辅助 `RAW`、`PageTitle.actions`、`Card.selected`、`activeWebUrl`、`firstSpaceId`、两个 `as never` 和 motion 重导出。

注释删除数量为零。两条不准确的 retry 注释已改成实际重试行为。公共 API 契约、`inViewport` 契约、fixture 字段说明，以及 NSH 特有的动效和焦点约束均保留。规范中的比例条目即使未被当前 Page 全部读取也继续保留。

这些修复不改变数据形状或模块边界，因此不需要 architect sketch。没有提出约束编码方案，也没有未执行的约束。

## 修复后验证

- `nsh check` 通过。
- 122 个 headless 测试全部通过。
- 完整 after 运行通过：11 个矩阵测试、4 个核心循环、2 个无障碍测试、3 个 FPS 测试和 4 个对照实验。
- 最终版本另外两次 FPS 运行通过，before 与 after 的范围重叠。
- `phase3-panes-core` 在 Light、Dark 和减少动效下通过。Rollback 位于 `y=741`、高 28，未裁切。
- `sidebar-navigation` 在 Light 和 Dark 减少动效下通过。
- `check-docs`、`check-toolchain`、64 组对比度、`git diff --check` 和验证 doctor 均通过。

## 剩余工作

没有 High 或 Medium 问题未解决。有意保留的低风险项包括测试辅助中的动态无障碍树类型、规范比例目录，以及现有 `complete()` provider API。性能离群值、两个附着式 restart proof、VoiceOver 和目标用户研究仍是限制，不宣称已经验证。
