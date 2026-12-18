# ArcNote UI refactor evidence

Chinese version: [README_zh.md](README_zh.md)

## Read first

- [Before and after report](after/report.md)
- [Original refactor research](../../../docs/research/ui-refactor-2026-12.md)
- [Sidebar preference evidence](../../../docs/research/ui-preferences-2026-12.md)
- [Controlled performance benchmark](benchmark/README.md)
- [Independent blind visual review](blind-review.md)
- [Independent code review and fixes](code-review.md)
- [Existing proof results](proofs/README.md)
- [Before screenshots](../../screenshots/ui-refactor/before/)
- [After screenshots](../../screenshots/ui-refactor/after/)

The final run has zero recorded matrix or interaction failures. All 11 matrix tests, four core-loop tests, two accessibility tests, three FPS tests, four preference tests, and four experiment tests pass. The 64-pair contrast gate passes. Twenty standalone existing proof files pass, and two attach-only restart files are explicitly skipped.

## Reproduce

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

Run `scripts/ui-run.sh` again after changing the app. It overwrites `drives.log` and the extracted text files in the selected phase directory. `ui-report.ts` writes `report.md` and `report_zh.md` and exits nonzero for any incomplete after step or matrix failure.

The FPS drive has three runs on each side. `after/fps-repeat1.log` and `after/fps-repeat2.log` contain the additional final-version runs. The old-UI repeat logs are under `before/`. The controlled old/new interleaved runs and their error counts are in [benchmark](benchmark/README.md).

## Headline results

- Controlled core-loop median: 22.544s old and 22.587s final, five complete runs per side. The ranges overlap, so no measurable task-time difference is claimed. Each side also has one failed navigation retained in the logs.
- Full-suite pointer Light: 28.422s with a 7.406s navigation outlier. Pointer Dark: 22.649s. Both complete 12 of 12 steps.
- Keyboard Light and Dark: 67.662s and 67.811s, 9 of 9 steps in both themes. The baseline failed the Note step, so no keyboard speedup percentage is claimed.
- Library Open Settings: 4.315s with sections and 0.351s with grid in one identical-task run.
- Controlled median FPS: Light 38 old and 39 final; Dark reduced motion 30 old and 36 final; Extreme 40 old and 41 final. See the benchmark for p95, over-budget, memory, and load details.
- Preference drive: 4 of 4 tests pass. Actions are absent at rest, shown on hover or focus-within, and usable with Tab and Enter. Gradients and Source domain/time are unchanged.
- The four-pane Split ends with four current WebViews. Its mount high-water is five in both phases because replacement and cleanup overlap.
- Evidence images: 228 before and 239 after, including seven preference images.

## Limits

Full-suite timings are single-run task measurements, not statistical significance estimates. The controlled benchmark uses five complete runs per side and records failures separately. FPS evidence does not prove zero dropped frames. The final Light maximum memory sample is 5.5 MB above the old maximum. No target-user SEQ or SUS study was conducted. The blind review was performed by an AI, not a target user, and no new blind review covered the preference interaction. VoiceOver was not run. Two attach-only restart proofs were not executed. The development host was tested with fresh data directories, not the packaged app against the user's real data directory.
