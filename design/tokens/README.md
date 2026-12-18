# Design tokens

Chinese version: [README_zh.md](README_zh.md)

Token files for the Elyx designs. A token is a named member of an exported `tokens` group, and every layer, component, and screen references tokens instead of writing values.

- Colors follow the tables in [THEME.md](../THEME.md): library colors, application tokens, and the four Space gradient pairs. Light values are the context-free ones. Dark values go in a file that derives from the light group, with `@context(appearance=dark)` on its `file` block.
- Lengths, numbers, and strings go in separate files, such as `lengths.elyx` for the spacing, radius, control height, and layout widths in THEME.md section 6, and `type.elyx` for the sizes and line heights in section 5.
- Token files hold no layers. Components and screens import them.
