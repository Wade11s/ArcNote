# Core-loop retry evidence

Chinese version: [RETRY_zh.md](RETRY_zh.md)

## Result

Product source is unchanged from `82be1fd3de63b052faeaef98f92f62a4611140d9`. The follow-up changes only the core-loop drive's pointer focus handling and its evidence.

The initial complete after run was not clean. Its Light pointer core loop recorded five failed steps: `browse-navigate`, `capture`, `ingest-plan`, `ingest-confirm`, and `open-wiki-page`. The as-run report counted **Before 4 / After 5**. A warm rerun passed, but the independent cold check of `d441b17` correctly failed: global `mod+l`/Enter could arrive before window focus settled, cancel the draft, and leave the page on Rendering Pipeline. Capture then captured that page instead of Example Domain.

A fresh cold-host A/B probe passed when the pointer path targeted the Address input and used its own submit action. The patched full core-loop drive then passed its first run: Light 12/12, Dark 12/12, keyboard Light 9/9, and keyboard Dark 9/9. Keyboard Light `browse-keyboard` used one internal retry (7 keys, 8105 ms), but the step passed.

The reconciled final report counts **Before 4 / After 0**. Only the core-loop metric rows and the core-loop section of `drives.log` were replaced with the focused run; matrix, accessibility, FPS, preference, and experiment evidence is byte-identical to the initial complete run.

## Evidence files

- [Initial complete drives](after/drives.initial.log)
- [Initial metrics](after/metrics.initial.txt)
- [Initial English report](after/report.initial.md) and [Chinese report](after/report.initial_zh.md)
- [First attempt cut by the harness tool timeout](after/drives.partial-timeout.initial.log)
- [Earlier permitted warm rerun](after/core-loop-retry.log)
- [Independent cold-head failure](after/core-loop-cold.log)
- [Cold-host targeted-submit A/B probe](after/cold-nav-probe.log)
- [First run after the focus fix](after/core-loop-focused.log)
- [Reconciled final drives](after/drives.log) and [metrics](after/metrics.txt)
- [Final English report](after/report.md) and [Chinese report](after/report_zh.md)

## Reproduce

```sh
bun run scripts/ui-report.ts
bun test ./scripts/ui-report.bun-test.ts
nsh test --target macos .agents/skills/verify-arcnote/drive/ui-core-loop.test.tsx
bash scripts/check-docs.sh
```

The report command rebuilds the final reports from the committed final metrics and drives. Running `scripts/ui-run.sh after` creates new measurements and overwrites the selected phase evidence; preserve the committed files before doing that.

## Limits

The first full-after attempt was cut by a 600 s harness tool timeout near the final matrix cases. The later complete initial run supplied the non-core evidence and the After=5 report. The final after evidence is therefore not one uninterrupted full-suite pass.

Keyboard navigation still uses global `mod+l` and Enter. A retry inside `navigate` can be hidden by the step-level `retries=0` counter, so inspect key counts and logs as well as step totals.

These UI metrics use deterministic fixture pages and the in-app fake LLM. Separate raw-open macOS proofs in the independent verification used an external fake `pi`; they are not a real-provider pass, and real-provider recovery was not proven live. No product source was edited during the focus fix or evidence reconciliation.
