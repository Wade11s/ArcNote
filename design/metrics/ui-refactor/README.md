# ArcNote UI refactor evidence

Chinese version: [README_zh.md](README_zh.md)

## Read first

- [Before and after report](after/report.md)
- [Core-loop retry and simulation limits](RETRY.md)
- [Original refactor research](../../../docs/research/ui-refactor-2026-12.md)
- [Sidebar preference evidence](../../../docs/research/ui-preferences-2026-12.md)
- [Controlled performance benchmark](benchmark/README.md)
- [Independent blind visual review](blind-review.md)
- [Independent code review and fixes](code-review.md)
- [Existing proof results](proofs/README.md)
- [Before screenshots](../../screenshots/ui-refactor/before/)
- [After screenshots](../../screenshots/ui-refactor/after/)

The reconciled final evidence has zero recorded matrix or interaction failures. The initial complete after run recorded five Light core-loop failures. A warm rerun passed, but the independent cold check exposed a pointer focus race; the drive now targets the Address input for pointer navigation, and the focused run passes every step. Initial, cold, A/B, and focused outcomes are linked above. All 11 matrix tests, two accessibility tests, three FPS tests, four preference tests, and four experiment tests pass in the initial complete evidence. The focused core-loop evidence passes all four tests and every step. The 64-pair contrast gate passes. The earlier proof package records twenty standalone passes and two attach-only restart skips.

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

The FPS drive has three runs on each side. `after/fps-repeat1.log` and `after/fps-repeat2.log` contain earlier final-version runs, not this exact head. The old-UI repeat logs are under `before/`. The controlled old/new interleaved runs and their error counts are in [benchmark](benchmark/README.md).

## Headline results

- Earlier controlled benchmark, not this exact head: core-loop median 22.544s old and 22.587s final, five complete runs per side. The ranges overlap, so no measurable task-time difference is claimed. Each side also has one failed navigation retained in the logs.
- Focused core-loop pointer Light: 23.140s. Pointer Dark: 22.266s. Both complete 12 of 12 steps; the initial Light failure is retained in the retry evidence.
- Focused keyboard Light and Dark: 75.178s and 68.086s, 9 of 9 steps in both themes. Keyboard Light `browse-keyboard` used one internal retry; baseline keyboard steps failed, so no keyboard speedup percentage is claimed.
- Library Open Settings on this head: 4.209s with sections and 0.350s with grid in one identical-task run.
- Earlier controlled median FPS, not this exact head: Light 38 old and 39 final; Dark reduced motion 30 old and 36 final; Extreme 40 old and 41 final. See the benchmark for p95, over-budget, memory, and load details.
- Preference drive: 4 of 4 tests pass. Actions are absent at rest, shown on hover or focus-within, and usable with Tab and Enter. Gradients and Source domain/time are unchanged.
- The four-pane Split ends with four current WebViews. Its mount high-water is five in both phases because replacement and cleanup overlap.
- Evidence images: 228 before and 239 after, including seven preference images.

## Limits

Final after timings combine the initial complete non-core evidence with the focused core-loop run after the pointer focus fix. They are single-run task measurements, not statistical significance estimates or one uninterrupted full-suite pass. Keyboard navigation can still retry inside `navigate`; inspect key counts and logs as described in the retry evidence. The earlier controlled benchmark uses five complete runs per side, records failures separately, and predates the final review-fix stack. FPS evidence does not prove zero dropped frames. That earlier benchmark's final Light maximum memory sample was 5.5 MB above the old maximum. No target-user SEQ or SUS study was conducted. The blind review was performed by an AI, not a target user, and no new blind review covered the preference interaction. VoiceOver was not run. Two attach-only restart proofs were not executed. The latest raw-open independent proofs used a deterministic fake `pi` and are not real-provider validation. The development host was tested with fresh data directories, not the packaged app against the user's real data directory.
