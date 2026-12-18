# UI refactor evidence

The shared component layer and every existing Page keep the core loop measurable in Light, Dark, narrow windows, reduced motion, and keyboard-only operation.

## Sub-features

- UI-01: Empty, typical, and extreme fixtures build reproducible browser and Vault state.
- UI-02: The Page matrix covers every Page and overlay at the required window and sidebar sizes.
- UI-03: Pointer and keyboard core loops record step time, presses, keys, and failures.
- UI-04: Contrast, focus, FPS, memory, and WebView counts have repeatable checks.
- UI-05: Density and Library layout variants run the same tasks for comparison.
- UI-06: Tab actions stay hidden at rest and appear on row hover or keyboard focus-within. Space gradients and Source domain/time remain unchanged.

## How to get to it (user POV)

- Open Library to use the destination grid. The sections variant is available only to measurement drives.
- Open Settings > Component gallery to inspect shared control states in either appearance.
- Edit a Note or Wiki page and press `⌘S` to save. Note save opens Read mode.
- Use Tab through shared buttons. Empty-state actions include `from empty state` in their accessibility labels so they do not duplicate Page-header actions.
- Hover a sidebar Tab to reveal Archive, Restore, and Close. Keyboard focus within the row reveals the same actions, and Tab moves into them. The pinned Library row has no actions.

## Driving it with verify-arcnote

Preconditions: run from the repository root. `bash .agents/skills/verify-arcnote/scripts/doctor.sh` exits `0`. Never target the real app data directory.

- Full evidence: `bash scripts/ui-run.sh after` runs the real-macOS matrix, core loops, accessibility, FPS, and experiment drives. Output goes to `design/metrics/ui-refactor/after/`.
- Comparison: `bun run scripts/ui-report.ts` compares before and after metrics and exits nonzero for any incomplete after step or matrix failure.
- Contrast: `bun run scripts/check-contrast.ts` checks 64 text, focus-ring, and boundary pairs.
- Static and headless checks: `nsh check` and `nsh test` verify types and behavior without replacing real-window proof.
- Evidence images: `.pstack/ui-refactor/raw/current/` holds raw PNGs during a run. `design/screenshots/ui-refactor/<phase>/` holds the selected JPEG evidence.

## Gotchas

- Every `open()` uses a fresh data directory. Do not reuse state between scenarios.
- `STEP FAIL` and `ok=false` rows in a baseline describe old product defects. The after report rejects them.
- A passing test file is not enough when it records step failures. Run `scripts/ui-report.ts` after `scripts/ui-run.sh`.
- Keyboard focus on shared buttons comes from the `View.onFocusIn` wrapper. shadcn-nsh `Pressable` does not expose that prop in its typed API.
- Sidebar actions are conditionally mounted. Hover the row before a pointer press on Archive, Restore, or Close. Do not search the accessibility tree for those actions while the row is at rest.
- The simulated LLM and offline fixture pages are for deterministic UI verification. They do not prove provider or network behavior.
- Target-user SEQ/SUS scores are not collected by these drives. Independent AI blind review is not a substitute for target-user research.
