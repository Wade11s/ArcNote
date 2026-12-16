# ArcNote

Chinese version: [README_zh.md](README_zh.md)

ArcNote is a macOS browser built with NSH. It looks and behaves like Dia, and it compiles what you browse and ask into a local Markdown Wiki that an LLM maintains.

The Phase 0 browser shell is in this repository: `App.tsx`, `src/`, `ext/arcnote-native/`, and the shadcn-nsh theme in `theme.json`. The current stage and the next step are in [docs/ROADMAP.md](docs/ROADMAP.md).

## Documents

| File | Mode | Read it to learn |
|---|---|---|
| [docs/ROADMAP.md](docs/ROADMAP.md) | Plan | Status, phases, tasks, exit criteria, risks, and every decision |
| [docs/PRODUCT.md](docs/PRODUCT.md) | Explanation | What ArcNote is, the LLM Wiki model, the UI, and the core flows |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Reference | Stack, data shapes, boundary rules, directory layout, and the browser and Vault layers |
| [design/THEME.md](design/THEME.md) | Reference | Color tokens, typography, spacing, motion, and component mapping |
| [docs/research/](docs/research/) | Frozen snapshots | Dated Dia and NSH ecosystem research |

## Rules for these docs

Agents and people follow the same rules. They are in [AGENTS.md](AGENTS.md). Run `scripts/check-docs.sh` before you commit a doc change.
