# ArcNote

Chinese version: [README_zh.md](README_zh.md)

ArcNote is a macOS browser built with NSH. It looks and behaves like Dia, and it compiles what you browse and ask into a local Markdown Wiki that an LLM maintains.

No application code exists yet. The current stage and the next step are in [docs/ROADMAP.md](docs/ROADMAP.md).

## Documents

| File | Mode | Read it to learn |
|---|---|---|
| [docs/ROADMAP.md](docs/ROADMAP.md) | Plan | Status, phases, tasks, exit criteria, risks, and every decision |
| [docs/PRODUCT.md](docs/PRODUCT.md) | Explanation | What ArcNote is, the LLM Wiki model, the UI, and the core flows |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Reference | Stack, data shapes, boundary rules, directory layout, and the browser and Vault layers |
| [design/THEME.md](design/THEME.md) | Reference | Color tokens, typography, spacing, motion, and component mapping |
| [docs/research/](docs/research/) | Frozen snapshots | Dated Dia and NSH ecosystem research |

## Rules for these docs

- Phases and decisions live only in `docs/ROADMAP.md`. Other files link to it.
- Color values live only in `design/THEME.md`. Other files name tokens.
- Research files are frozen. Write a new dated file instead of editing one.
- English is the source. Each `_zh.md` file mirrors its English file heading for heading.
- Run `scripts/check-docs.sh` before you commit a doc change.
