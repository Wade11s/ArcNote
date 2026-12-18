# Components

Chinese version: [README_zh.md](README_zh.md)

Reusable Elyx components: buttons, inputs, badges, list rows, cards, notices, empty states, sidebar rows, and toolbar icon buttons.

- Build each one from the tokens in [tokens](../tokens/), never from values written into the component.
- Follow the shared controls in `src/ui/controls.tsx` and the mapping in THEME.md section 8, so a component matches what the app draws.
- Give a component variants for its states, such as hover, selected, and busy, and a contextual variant for dark, instead of a copy per state.
- Export each component so screens and blocks can instance it.
