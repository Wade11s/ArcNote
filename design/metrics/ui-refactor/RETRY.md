# Core-loop retry evidence

Chinese version: [RETRY_zh.md](RETRY_zh.md)

## Result

The product and test tree is `82be1fd3de63b052faeaef98f92f62a4611140d9`. This evidence-only change does not alter that tree.

The first complete after run was not clean. Its Light pointer core loop recorded five failed steps: `browse-navigate`, `capture`, `ingest-plan`, `ingest-confirm`, and `open-wiki-page`. The as-run report counted **Before 4 / After 5**. A zero test-process exit did not override those step markers.

One permitted fresh `ui-core-loop` run then passed Light 12/12, Dark 12/12, keyboard Light 9/9, and keyboard Dark 9/9, including `error-recover`. The reconciled final report counts **Before 4 / After 0**. Only the core-loop metric rows and the core-loop section of `drives.log` were replaced; matrix, accessibility, FPS, preference, and experiment evidence is byte-identical to the initial complete run.

## Evidence files

- [Initial complete drives](after/drives.initial.log)
- [Initial metrics](after/metrics.initial.txt)
- [Initial English report](after/report.initial.md) and [Chinese report](after/report.initial_zh.md)
- [First attempt cut by the harness tool timeout](after/drives.partial-timeout.initial.log)
- [Permitted fresh core-loop run](after/core-loop-retry.log)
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

These UI metrics use deterministic fixture pages and the in-app fake LLM. Separate raw-open macOS proofs in the independent verification used an external fake `pi`; they are not a real-provider pass, and real-provider recovery was not proven live. No product or test source was edited during evidence reconciliation.
