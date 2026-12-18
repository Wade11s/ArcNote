# Sidebar preference evidence, December 2026

Chinese version: [ui-preferences-2026-12_zh.md](ui-preferences-2026-12_zh.md)

## Goal and decision

The user chose three preferences after the measured UI refactor: keep Space gradients, show tab actions only on hover or keyboard focus, and keep Source domain and capture time. D35 records the decision. The earlier [UI refactor research](ui-refactor-2026-12.md) is frozen. This file records the follow-up instead of editing it.

## Implementation

`Tab`, `BrowserState`, Vault data, accessibility labels, and test IDs are unchanged. `src/app/Sidebar.tsx` keeps `hoveredTab` and `focusedTab` signals keyed by `Tab.id`. Archive, Restore, and Close mount only when the row is hovered or contains keyboard focus. They unmount after both interaction paths end. The pinned Library row never mounts them.

NSH `View.onFocusIn` and `onFocusOut` cover the whole row subtree. Moving Tab from the row to Archive, Restore, or Close therefore keeps the actions mounted. No timer, global store, persisted preference, or new motion system was added. Reduced-motion behavior is the same direct reveal.

`src/wiki/SourcesPane.tsx` is unchanged. Its primary metadata row still uses `domainOf` and `humanTime`.

## Before and after evidence

The characterization test passed before the interaction edit. It proved the Work and Research gradients, Archive and Restore, Close, the pinned Library row, and Source metadata. The three target tests then failed because the actions were visible at rest. Logs: [before implementation](../../design/metrics/ui-refactor/benchmark/preferences-before-implementation.log) and [after implementation](../../design/metrics/ui-refactor/benchmark/preferences-after-implementation.log).

| Check | Result |
|---|---|
| Rest | Archive and Close absent |
| Row hover | Archive and Close present on that row only |
| Pointer leave | Archive and Close absent again |
| Keyboard | Four Tab presses reveal Home actions. Enter archives, Enter restores, Tab and Enter close |
| Reduced motion | Same direct reveal and keyboard path |
| Gradients | Work `#78b4f2ff`; Research `#f4a7b9ff`; Work restored after switching back |
| Source metadata | `fixture.local · Dec 9, 2026, 5:00 PM` |

The final preference drive passes 4 of 4 tests. Its extracted evidence is in [preferences.txt](../../design/metrics/ui-refactor/after/preferences.txt). Screenshots: [rest](../../design/screenshots/ui-refactor/after/preference-rest.jpg), [hover](../../design/screenshots/ui-refactor/after/preference-hover.jpg), [keyboard focus](../../design/screenshots/ui-refactor/after/preference-keyboard-focus.jpg), and [Source detail](../../design/screenshots/ui-refactor/after/preference-source-detail.jpg).

## Verification

- The complete after run reports zero failures: 11 matrix tests, four core-loop tests, two accessibility tests, three FPS tests, four preference tests, and four experiment tests.
- All 122 headless tests pass. `App.test.tsx` passes 20 of 20 tests on macOS. `sidebar-navigation-keyboard.test.tsx` passes 2 of 2 tests.
- `sidebar-navigation.test.tsx` passes 2 of 2 tests. The `sidebar-research.test.tsx` retry completes all 21 steps, including Archive at step 14 and Restore at step 15. Its log is [sidebar-research.log](../../design/metrics/ui-refactor/proofs/sidebar-research.log).
- The final package contains 228 before screenshots and 239 after screenshots, including seven preference images.

## Performance

The [controlled benchmark](../../design/metrics/ui-refactor/benchmark/README.md) interleaves old and new runs on an eight-core machine with background load. Five complete runs per side give a median core-loop time of 22.544s old and 22.587s final. The ranges overlap. Each side also has one navigation failure, retained in the logs and failure count.

Controlled median FPS is 38 old and 39 final in Light, 30 old and 36 final in Dark reduced motion, and 40 old and 41 final in the extreme four-pane scene. Median p95 frame times are 8.65ms and 8.83ms, 2.22ms and 2.24ms, and 19.42ms and 18.96ms respectively. These results do not support a measurable FPS regression. They do not prove zero dropped frames.

The final Light maximum memory sample is 98.3 MB, 5.5 MB above the old maximum of 92.8 MB. This difference is reported rather than hidden. The full-suite Light task took 28.422s because navigation took 7.406s. An old controlled run likewise took 29.001s with a 7.713s navigation. Single-run outliers are not used as the performance verdict.

## Tradeoffs and limits

Hidden actions give the title more width at rest but reduce discoverability. Keyboard focus reveals the same actions, and the keyboard drive proves the full Archive, Restore, and Close path. The user chose this tradeoff over the earlier always-visible recommendation.

No new independent blind review covered this interaction change. The earlier blind review does not prove the hidden-at-rest state. VoiceOver was not run. Two attach-only restart proofs remain skipped. Testing used development hosts with fresh data directories, not the packaged app against the user's real data directory. Frame outliers and memory samples remain in the linked logs.
