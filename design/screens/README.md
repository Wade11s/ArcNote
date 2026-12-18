# Screens

Chinese version: [README_zh.md](README_zh.md)

One file per top-level screen of the ArcNote window, named after the page or state it shows, such as `home.elyx`, `library.elyx`, `wiki-page.elyx`, `sources.elyx`, `chat.elyx`, `note.elyx`, and `settings.elyx`.

- Give a screen the window size from `nsh.json`, 1280 by 820 by default and 720 by 480 at minimum, with the 220 wide sidebar and 52 high toolbar from THEME.md section 6.
- Compose it from [blocks](../blocks/) and [components](../components/) on the tokens in [tokens](../tokens/).
- Show dark with `@with-context(appearance=dark)` on a top-level layer, and other states with a component's variant, instead of a second file.
- Check the result against the screenshots in [screenshots](../screenshots/) and the page descriptions in [PRODUCT.md](../../docs/PRODUCT.md).
