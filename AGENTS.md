# Agent rules for ArcNote

ArcNote is in the concept stage. The repository holds docs and a theme. No application code exists yet.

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

## Style

Follow `.agents/skills/pstack-technical-writing/SKILL.md` and `.agents/skills/pstack-unslop/SKILL.md`.

## Checks

Run `scripts/check-docs.sh` before you commit. It checks temporary paths, hex values outside `design/THEME.md`, heading parity between languages, and relative links and paths. The `scripts/hooks/pre-commit` hook runs it. Enable the hook once per clone with `git config core.hooksPath scripts/hooks`.

The script cannot check where a fact lives or the mode of a document. Check those yourself against this file.
