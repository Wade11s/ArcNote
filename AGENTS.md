# Agent rules for ArcNote

The current phase is the status table in section 1 of `docs/ROADMAP.md`. The repository holds the docs, the theme, the NSH app (`App.tsx`, `src/`), and the Rust crates in `ext/` (`arcnote-core`, `arcnote-llm`, `arcnote-native`).

## Where each fact lives

Write each fact in one file. Other files link to it.

| Fact | File |
|---|---|
| Status, phases, tasks, exit criteria, risks, decisions | `docs/ROADMAP.md` |
| What the product is, the UI, and the user flows | `docs/PRODUCT.md` |
| Stack, data shapes, boundary rules, directory layout | `docs/ARCHITECTURE.md` |
| Color values, typography, spacing, motion, component mapping | `design/THEME.md` |
| Dated research | `docs/research/<topic>-<yyyy-mm>.md` |

- A new decision gets the next `D<n>` row in the ROADMAP decision log. Do not restate decisions in other files.
- Other files name tokens such as `browser-add`. They do not write hex values.
- Research files are frozen. Write a new dated file instead of editing one.
- Change `design/dia-theme.json` only by copying new output from the nsh-longbridge Customize page.
- Store reference images in `design/reference/`. Never link a temporary path.

## One mode per document

`docs/PRODUCT.md` explains. `docs/ARCHITECTURE.md` and `design/THEME.md` are reference. `docs/ROADMAP.md` is the plan. When new content does not fit the mode of a file, put it in the file whose mode it fits.

## Languages

English is the source. Edit the English file first, then its `_zh.md` file. Both files keep the same headings at the same levels.

## Toolchain

| Language | Tool | Rule |
|---|---|---|
| Python | uv | Run scripts with `uv run <script>`. The virtual environment is `.venv/` in this repository, created by `uv sync`. Add packages with `uv add`. Do not call `python3`, `pip`, or any global interpreter |
| TS and JS in the app | nsh | Add modules with `nsh add`. They are pinned in `nsh.lock`. `nsh check` fetches TypeScript itself and needs no Node |
| TS and JS tooling | bun | Run standalone scripts with `bun run` and tools with `bunx`. Add packages with `bun add`. Do not use npm, npx, yarn, or pnpm |
| Rust | cargo, huacnlee/cargo fork | `cargo -V` must show `huacnlee/cargo`. rustc comes from rustup stable |
| Checks and hooks | bash | Keep them dependency-free |

pstack reads its model roles from this repository's `.pi/pstack-models.json`, which is local and gitignored. Do not use `~/.pi/agent/pstack-models.json` here. Create or change roles with `/skill:setup-pstack`.

## Style

Follow `.agents/skills/pstack-technical-writing/SKILL.md` and `.agents/skills/pstack-unslop/SKILL.md`.

## Checks

Run `scripts/check-docs.sh` and `scripts/check-toolchain.sh` before you commit. `scripts/check-toolchain.sh` checks that uv, bun, the cargo fork, and `.venv/` are present, and that no file under `scripts/` calls a banned tool. `scripts/check-docs.sh` checks temporary paths, hex values outside `design/THEME.md`, heading parity between languages, and relative links and paths. The `scripts/hooks/pre-commit` hook runs both. Enable the hook once per clone with `git config core.hooksPath scripts/hooks`.

The script cannot check where a fact lives or the mode of a document. Check those yourself against this file.
