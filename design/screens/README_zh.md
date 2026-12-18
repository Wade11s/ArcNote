# 屏幕

英文版本: [README.md](README.md)

ArcNote 窗口的每个顶层屏幕一个文件，以它展示的页面或状态命名，例如 `home.elyx`、`library.elyx`、`wiki-page.elyx`、`sources.elyx`、`chat.elyx`、`note.elyx` 和 `settings.elyx`。

- 屏幕尺寸取自 `nsh.json`，默认 1280 × 820，最小 720 × 480；侧栏宽 220 和工具栏高 52 取自 THEME.md 第 6 节。
- 用 [blocks](../blocks/) 和 [components](../components/) 基于 [tokens](../tokens/) 中的令牌组合而成。
- 在顶层图层上用 `@with-context(appearance=dark)` 显示深色，用组件的变体显示其他状态，不另建文件。
- 对照 [screenshots](../screenshots/) 中的截图和 [PRODUCT.md](../../docs/PRODUCT.md) 中的页面描述检查结果。
