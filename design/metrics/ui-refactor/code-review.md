# Independent code review and fixes

Chinese version: [code-review_zh.md](code-review_zh.md)

## Coverage

Delegation-mode review used OCR's preview and rule groups, followed by the required comment-sicko review. The reviewer covered 39 of 40 selected files. `.pi/pstack-models.json` was the only skipped file because it was not changed by this task. Coverage was 97.5%. The review handle `ca7b11` was stopped and removed after the result was read.

## Accepted findings and fixes

- Source relationships: `src/fixture/build.ts` now captures Sources before writing Wiki pages and stores the actual IDs returned by `Vault.capture`. Missing slugs abort fixture construction. This is a fixture correction, not an application improvement claim.
- Narrow Wiki details: Backlinks and Sources scroll inside the 116px inspector. The tab strip and page actions expose horizontal scrollbars. Rollback stays visible in four-pane Light and Dark proofs.
- Keyboard save: `⌘S` resolves the command pane's Note or Wiki target and loads it before saving. It no longer relies only on the global active page.
- Markdown and input: literal percent signs no longer throw during wikilink navigation. Offline search decoding is guarded. Duplicate leading H1 and fake excerpt headings are removed.
- Layout and copy: Notes and Chat titles grow correctly, the Chat context hint points above, and the Library Settings section no longer repeats or leaves an empty heading.
- Content and failure handling: Lint evidence is no longer clamped. Unknown fake-LLM prompts fail instead of returning the wrong JSON shape. A Vault write failure aborts fixture construction.
- Evidence: repeated failure lines are deduplicated in `scripts/ui-report.ts`.

The review's High and Medium findings are fixed. The multi-pane save issue found during the parent's self-review is also fixed.

## Deletions and constraints

Eleven dead exports, unused parameters, unused imports, and unnecessary casts or re-exports were removed. These include `diagResetFocus`, `diagWebViewCount`, `resetFixtureApplied`, `fixtureTheme`, the helper `RAW`, `PageTitle.actions`, `Card.selected`, `activeWebUrl`, `firstSpaceId`, two `as never` casts, and the motion re-export.

Comment deletions: zero. Two inaccurate retry comments were rewritten to name the actual retry behavior. Public API contracts, the `inViewport` contract, fixture field docs, and NSH-specific motion and focus constraints were retained. Normative scale entries remain even when a current Page does not read every value.

No architect sketch was needed because the fixes keep the existing data shapes and module boundaries. No constraint-encoding offer was made and no constraint was left unenforced.

## Verification after fixes

- `nsh check` passes.
- All 122 headless tests pass.
- The complete after run passes: 11 matrix tests, four core loops, two accessibility tests, three FPS tests, and four experiments.
- Two additional final-version FPS runs pass on each side. Baseline and final FPS ranges overlap.
- `phase3-panes-core` passes in Light, Dark, and reduced motion. Rollback is unclipped at `y=741`, height 28.
- `sidebar-navigation` passes in Light and Dark with reduced motion.
- `check-docs`, `check-toolchain`, the 64-pair contrast gate, `git diff --check`, and the verification doctor pass.

## Residual work

No High or Medium finding remains open. Low-risk items intentionally retained are the dynamic accessibility-tree types in test helpers, the normative scale catalog, and the existing `complete()` provider API. Performance outliers, two attach-only restart proofs, VoiceOver, and target-user research remain limitations rather than unreported passes.
