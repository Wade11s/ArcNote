# Existing proof-drive results

Chinese version: [README_zh.md](README_zh.md)

The existing proof drives were run with `nsh test --target macos <drive>`. Each log in this directory is named after the drive.

| Result | Count | Drives |
|---|---:|---|
| Passed | 20 | `capture-page`, `chat-capture`, `lint-fix`, `phase3-audit`, `phase3-exit`, `phase3-panes-core`, `phase3-shell`, `phase3-sidebar-main`, `sidebar-navigation`, `sidebar-navigation-keyboard`, `sidebar-navigation-states`, `sidebar-prototype`, `sidebar-preferences`, `sidebar-repeat-capture`, `sidebar-research`, `sidebar-space-vault`, `sidebar-split-theme`, `sidebar-tabs`, `wiki-loop`, `sidebar-navigation-restart-seed` |
| Skipped as attach-only | 2 | `sidebar-restart`, `sidebar-navigation-restart-check` |

The two attach-only files require a manually seeded dev session. They are marked `test.skip` with that precondition in the source. They were not counted as restart verification in this run.

Several drives were updated to the current product model. Webpage opens a Page Tab, New Split creates an explicit pane, Sources opens a Page Tab, and Settings opens a Page before the LLM dialog. These changes preserve the user behavior being checked rather than restoring removed UI.

Preference verification also passes: `ui-preferences.test.tsx` passes 4 of 4 tests, `App.test.tsx` passes 20 of 20 tests on macOS, and `sidebar-navigation-keyboard.test.tsx` passes 2 of 2 tests. The `sidebar-research.test.tsx` retry completed all 21 steps, including Archive at step 14 and Restore at step 15. Its log is `sidebar-research.log`.

A real provider returned invalid JSON during one `phase3-exit` run and an invalid Ingest patch during one `sidebar-research` run. The drives logged the errors and verified retry and recovery. The deterministic UI metrics do not depend on these external responses.
