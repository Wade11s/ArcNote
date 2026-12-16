# ArcNote

英文版本: [README.md](README.md)

ArcNote 是用 NSH 构建的 macOS 浏览器。它的外观与交互接近 Dia，并把浏览和提问的内容编译进一个由 LLM 维护的本地 Markdown Wiki。

应用代码尚未创建。当前阶段与下一步见 [docs/ROADMAP_zh.md](docs/ROADMAP_zh.md)。

## 文档

| 文件 | 类型 | 用途 |
|---|---|---|
| [docs/ROADMAP_zh.md](docs/ROADMAP_zh.md) | 计划 | 状态、阶段、任务、验收标准、风险与全部决策 |
| [docs/PRODUCT_zh.md](docs/PRODUCT_zh.md) | 说明 | ArcNote 是什么、LLM Wiki 模型、界面与核心流程 |
| [docs/ARCHITECTURE_zh.md](docs/ARCHITECTURE_zh.md) | 参考 | 技术栈、数据形状、边界规则、目录结构、浏览器层与 Vault 层 |
| [design/THEME_zh.md](design/THEME_zh.md) | 参考 | 颜色 token、字体、间距、动效与组件映射 |
| [docs/research/](docs/research/) | 冻结快照 | 带日期的 Dia 与 NSH 生态调研 |

## 文档规则

- 阶段与决策只写在 `docs/ROADMAP_zh.md`，其他文件只放链接。
- 色值只写在 `design/THEME_zh.md`，其他文件只写 token 名。
- 调研文件已冻结。需要更新时另写一份带日期的文件。
- 英文是源语言。每个 `_zh.md` 文件与对应英文文件的标题逐一对应。
- 提交文档改动前运行 `scripts/check-docs.sh`。
