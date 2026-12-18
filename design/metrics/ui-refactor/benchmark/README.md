# Controlled preference performance benchmark

Chinese version: [README_zh.md](README_zh.md)

## Verdict

No measurable performance difference is supported for the final UI in these controlled runs. Median task time differs by 43 ms, and the ranges overlap. FPS medians are equal or higher in the final UI. This is not a claim of zero dropped frames or identical memory use.

## Method

- Eight CPU cores were available. Load average ranged from 5.27 to 9.68 during sampling, so old and new runs were interleaved to share background noise.
- The old side used `feat/sidebar-navigation` at commit `359a6aa` in a temporary worktree. Only the fixture, fake LLM, offline page, and diagnostic hooks were added. The new side used the final working tree.
- Both sides used NSH 0.9.0 development hosts, fresh data directories, identical typical fixtures, deterministic fake LLM responses, and offline pages. These are not packaged-app or production-network measurements.
- Each pair ran old then new. Five complete runs per side are reported for the core loop and for each FPS scene. Failed runs are counted separately.
- `nsh test` can exit zero when `MetricRun` catches a step failure. The analysis therefore reads every `METRIC` row and requires `ok=12` and a successful navigation instead of trusting the process exit code.

Commands used for each pair:

```sh
nsh test --target macos --filter 'core loop pointer Light' .agents/skills/verify-arcnote/drive/ui-core-loop.test.tsx
nsh test --target macos --fps -v --filter 'fps: transitions in Light typical' .agents/skills/verify-arcnote/drive/ui-fps.test.tsx
nsh test --target macos --fps -v --filter 'fps: transitions in Dark reduced motion' .agents/skills/verify-arcnote/drive/ui-fps.test.tsx
nsh test --target macos --fps -v --filter 'fps: extreme scenario' .agents/skills/verify-arcnote/drive/ui-fps.test.tsx
```

Logs are in `core/` and `fps/`. The complete-suite logs remain in `../before/drives.log` and `../after/drives.log`.

## Core loop

| Measure | Old UI | Final UI |
|---|---:|---:|
| Complete runs | 5 | 5 |
| Failed runs | 1 | 1 |
| Median total | 22.544s | 22.587s |
| Total range | 22.106s to 29.001s | 22.354s to 22.729s |
| Median browse navigation | 1.465s | 1.446s |
| Navigation range | 1.417s to 7.713s | 1.428s to 1.451s |

The 43 ms median difference is not measurable above the run-to-run spread. The full-suite Light run took 28.422s with a 7.406s navigation. The old controlled runs also produced a 29.001s outlier with a 7.713s navigation. These outliers are retained rather than removed.

The limiting work is elsewhere in the task. Median Note editing was 6.558s old and 6.534s final. Median Wiki page opening was 4.076s old and 4.019s final. Sidebar action mounting is not on the navigation path.

One old run (`core/before-11.log`) and one final run (`core/after-6.log`) failed navigation and the dependent Capture and Ingest steps. Both are included in the failure count. All reported medians use only complete 12-of-12-step runs.

## FPS and memory

Each cell summarizes five alternating runs. FPS and p95 values are medians of the per-run medians. Maximum over-budget share and memory are the maxima across those runs.

| Scene | Side | Median FPS | Median p95 frame | Max over-budget | Max memory |
|---|---|---:|---:|---:|---:|
| Light | Old | 38 | 8.65ms | 8% | 92.8 MB |
| Light | Final | 39 | 8.83ms | 12% | 98.3 MB |
| Dark reduced motion | Old | 30 | 2.22ms | 8% | 93.0 MB |
| Dark reduced motion | Final | 36 | 2.24ms | 7% | 91.1 MB |
| Extreme four panes | Old | 40 | 19.42ms | 38% | 150.7 MB |
| Extreme four panes | Final | 41 | 18.96ms | 29% | 148.0 MB |

The final Light maximum memory sample is 5.5 MB higher than the old maximum. Memory is reported as measured, not as unchanged. Long-frame outliers still vary between runs, so the evidence does not prove zero dropped frames.

## Relevance and limits

Every complete core-loop run completed Capture, Ingest, Ask, File, Lint, Note edit, and error recovery. Screenshots and metric rows confirm that the work ran inside the timed region. The benchmark does not measure real provider latency, production network latency, VoiceOver, or a packaged app against the user's real data directory.
