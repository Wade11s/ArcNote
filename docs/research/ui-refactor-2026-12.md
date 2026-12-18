# ArcNote pre-Phase 4 UI refactor evidence, December 2026

Chinese version: [ui-refactor-2026-12_zh.md](ui-refactor-2026-12_zh.md)

## Scope and primary sources

The work covers every existing Page, overlay, and the browse, Capture, Ingest, Ask, File, Lint, and Note-edit loop. It adds no Phase 4 feature and keeps NSH 0.9.0. Backend and LLM behavior is simulated only for the deterministic UI drives.

Primary inputs were the complete NSH Design Guides, shadcn-nsh 0.20 source and generated declarations, and direct inspection of the installed Dia and Obsidian applications. Dia exposed Pinned and Recents groups, radio-style tabs, and separate Recent tabs and Profile controls. Obsidian kept file actions in the sidebar and navigation, title, read or edit mode, and more actions in one page header. Existing ArcNote audits were treated as leads, not authoritative measurements.

## Reproducible method

`src/fixture/` creates fresh empty, typical, and extreme browser and Vault states through the existing Rust Vault API. Extreme data includes mixed Chinese and English titles, many tabs, 37 Work Wiki pages, long Chat history, extensive browsing history, and four panes. `src/llm/fake.ts` provides deterministic ingest, query, filing, lint, and Note-edit responses. Offline HTML pages exercise Capture and error recovery without a network dependency.

Every `open()` uses a fresh data directory. Drives run on the real macOS host through `nsh test --target macos`. The baseline and final package include 228 and 232 JPEG screenshots respectively, raw logs, focus traces, per-step timings, click and key counts, layout probes, and current and high-water WebView counts.

Commands:

```sh
bash scripts/ui-run.sh before
bash scripts/ui-run.sh after
bun run scripts/ui-report.ts
bun run scripts/check-contrast.ts
nsh check
nsh test
bash scripts/check-docs.sh
bash scripts/check-toolchain.sh
```

`ui-report.ts` rejects incomplete after steps and matrix failures. Timings include the test driver and NSH quiet-time waits. They are task timings, not isolated render benchmarks.

## Baseline defects

The old UI produced seven recorded matrix or interaction failures. The extreme Dark 1024 × 768 Space menu did not open with a 200px sidebar and a long Space name. The Note editor trapped Tab, blocking Save in both themes. The Light keyboard path then failed to reopen the palette. The contrast gate failed six pairs: Light destructive, success, warning, the documented sidebar ring, and card boundaries in both themes. Other captured evidence showed crowded Wiki actions, long Library sections, weak selected states, raw wikilink syntax, and duplicated Note metadata rows.

## Final result

All 11 matrix tests, four core-loop tests, two accessibility tests, three FPS tests, and four variant tests passed. `scripts/ui-report.ts` reports zero after failures. The 64-pair contrast gate passes in Light and Dark. Shared buttons expose selected, loading, disabled, hover, pressed, and keyboard states. Empty-state actions have distinct accessibility labels.

Pointer task time improved in both themes with identical presses and keys. These are single-run task measurements, not significance estimates.

| Metric | Baseline | Final | Change |
|---|---:|---:|---:|
| Light pointer core loop, 12 steps | 24.786s | 22.353s | 9.8% less time |
| Dark pointer core loop, 12 steps | 25.272s | 21.973s | 13.1% less time |
| Light keyboard core loop | 99.151s, 7 of 9 steps | 67.583s, 9 of 9 steps | Incomplete baseline, no percentage claimed |
| Dark keyboard core loop | 95.914s, 8 of 9 steps | 67.328s, 9 of 9 steps | Incomplete baseline, no percentage claimed |
| Library sections, Open Settings | 4.333s | 0.336s with grid | 3.997s less waiting in one run |
| Standard or compact, Open Sources | 3.611s | 3.744s | No decision based on timing |

Library grid is the default because it exposes all destinations near the top of narrow windows. Standard density remains the default because Compact reduced row height without a useful timing difference. `⌘S` saves the active Note or Wiki page. Note save opens Read mode and releases the editor's Tab-consuming focus. Ingest planning and confirmation also have direct command-palette entries.

## Frame, memory, and WebView evidence

Each side has three FPS runs. Ranges overlap, so the data does not support a repeatable regression claim. It also does not prove zero dropped frames.

| Scene | Baseline median FPS | Final median FPS |
|---|---|---|
| Light | 37, 38, 36 | 37, 40, 36 |
| Dark reduced motion | 33, 37, 19 | 23, 20, 26 |
| Extreme four-pane scenario | 36, 38, 42 | 40, 38, 39 |

Memory maxima stayed within the baseline range, 92.6 to 149.4 MB after versus 91.9 to 153.6 MB before. The four-pane Split ends with four current WebViews. Its mount high-water is five in both baseline and final measurements because a replacement mounts before the previous cleanup. This is recorded as a transient count, not proof that five panes remain mounted. The pointer core loop ends with one current WebView and a high-water count of two.

## Independent blind review

An independent AI reviewer compared six anonymous A/B page pairs without seeing the implementation or mapping. It preferred the refactor on all six pages. The clearest reasons were selected-state outlines, Library destinations, readable Wiki links, compact Sources cards, and the Note metadata row. The reviewer also identified raw links with spaces and unclear Auto-archive wording, which were fixed. Its disabled Save observation was correct behavior for a clean draft.

The reviewer incorrectly inferred that the 2x images were not narrow. They were 720 × 480 logical pixels. That inference was rejected and the real narrow and four-pane drives were used instead.

## Existing proofs

Twenty standalone existing proof files pass. Two attach-only restart files are skipped because they require a manually seeded dev session. Their skip reason is explicit in source and no restart result is claimed. Real-provider errors were logged and recovered during `phase3-exit` and `sidebar-research`; deterministic UI metrics do not depend on them.

## Tradeoffs and preferences

The measurable choices are settled: Library grid, Standard density, shared semantic tokens, one component layer, bottom Wiki details, and direct keyboard commands. The remaining preferences are aesthetic or product-policy choices rather than measured wins.

1. Brand treatment: keep the Dia Space gradients, or move to a quieter flat sidebar. Recommendation: keep the gradients. They preserve Space identity and show no consistent FPS penalty.
2. Tab-row actions: keep Archive and Close visible, or reveal them only on hover and focus. Recommendation: keep them visible now for discoverability and keyboard access. Revisit reveal-on-hover only with a context-menu alternative and target-user evidence.
3. Source metadata: show domain and time, or restore the full raw path in the primary row. Recommendation: keep domain and time. The current row is more readable, and the full source remains available through the Source and Ingest operations.

## Independent code review and fixture correction

A separate code reviewer covered 39 of 40 selected files and skipped only the out-of-scope model-role config. Its Source-id finding was accepted: seeded Wiki pages had referenced slugs instead of the IDs returned by `Vault.capture`. The fixture now captures Sources first and writes the real IDs. This makes Sources show ingested correctly and removes `Unavailable source`. It is a measurement-data correction, not an application improvement claim.

The review also led to scrollable Wiki details, a visible horizontal scrollbar, correct multi-pane `⌘S` targets, safe percent decoding, full Lint text, clearer empty-state copy, right-aligned list actions, and an abort on fixture write failure. Report failure counts are deduplicated. Public API comments and normative scale tokens were retained intentionally. Dead exports, casts, duplicate variants, and unused parameters were removed.

## Limits

No target-user SEQ or SUS study was conducted. The independent blind review was performed by an AI, not a target user or an independent human designer. VoiceOver was not run. Long-frame outliers vary between runs and cannot support a zero-drop claim. Two attach-only restart proofs were not executed. The transient five-WebView high-water is reported rather than hidden. The development host was tested with fresh data directories, not the packaged app against the user's real data directory.
