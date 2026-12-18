# 独立盲视评审

英文版本: [blind-review.md](blind-review.md)

## 方法

独立 Pi 子代理 `c014a8` 比较了六组匿名 A/B 图片。它使用角色配置中的 `zhipu/glm-5.4`，只能读取图片，看不到分支、实现或映射文件。读取结果后，Rex 标签页已停止并删除。

图片覆盖 typical Light、720 × 480 场景中的 Home、Library、Wiki 页面、Sources、Note 和 Settings。A 组是 baseline，B 组是重构结果。映射在评审前隐藏，报告完成后解盲。

## 结果

评审在六个页面都偏好 B。主要依据是清晰的选中边框、Library 目标入口、可读的 Wiki 链接、更紧凑的 Sources 卡片，以及 Note 的 Title 与 Tags 同行。整体置信度高，Home 和 Settings 为中等。

| 页面 | 偏好 | 主要可见依据 |
|---|---|---|
| Home | B | Home 图标独立，输入卡更宽 |
| Library | B | 11 个目标入口，包括 Settings |
| Wiki 页面 | B | 选中标签清晰，链接已渲染，详情标签条只有一组 |
| Sources | B | 三张卡片完整显示，筛选选中清晰，状态位于标题行 |
| Note | B | Title 与 Tags 同行，编辑器更大，显示 `⌘S` 提示 |
| Settings | 略偏 B | 主题选中清晰，Vault 卡片分组 |

## 问题与处理

- 含空格的 Wiki 链接仍显示原始 Markdown。该问题已确认，并改用尖括号目标修复。正文首个 H1 与页面标题重复时，阅读视图不再重复显示。
- Auto-archive 看起来像开关，但实际是立即执行的动作，现改名为 **Archive tabs older than 14 days**。
- Note Save 看起来不可用，这是未修改草稿的正确禁用状态，不是缺陷。现有测试会检查编辑后 Save 启用。
- 图标重复影响扫描。Sources 改用 Inbox，Notes 改用 FileText，Home 改用 House，Save Split 改用 Save 图标。
- 后续四窗格 proof 发现 Wiki rollback 被裁切。详情检查区现在固定为 116px，历史消息单行省略，Rollback 保持可见。

评审也指出 B 的 Library 在首屏显示更少 Wiki 行，Sources 不再显示原始路径。这些取舍被接受，因为域名、捕获时间和 Ingest 操作仍可见。

## 限制

评审称图片不是窄窗，但输入图像是 720 × 480 逻辑像素、2 倍缩放的截图，因此其另一套窄窗推断不被采纳。实际矩阵另外检查了 720 × 480 和四窗格。

这是一次针对 Light 静态图片的独立 AI 视觉评审，不是目标用户研究。本轮没有采集 SEQ 或 SUS 分数，也不能替代 VoiceOver、目标用户测试或独立人工设计评审。
