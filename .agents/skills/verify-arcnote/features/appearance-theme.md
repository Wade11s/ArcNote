# Appearance and theme

The appearance controls switch ArcNote between the system appearance, Light, and Dark. Light uses Dia's blue sidebar gradient; Dark uses the charcoal sidebar. The sidebar row hover wash, focus rings on the Space accent dots and the `+ Add` pill, and the sidebar resize clamp are part of the same appearance layer.

## Sub-features

- `theme-switch` the `THEME` row offers `System`, `Light`, and `Dark`; pressing one sets the mode and the appearance.
- `theme-persist` the chosen mode is stored in app storage under `theme` and restored on launch.
- `sidebar-gradient` Light sidebar background is a blue gradient; Dark sidebar background is charcoal.
- `sidebar-hover` a sidebar row paints a hover wash when hovered or pressed.
- `sidebar-focus` keyboard focus draws a focus ring on the Space accent dots and the `+ Add` pill.
- `sidebar-resize` the drag handle on the sidebar's right edge clamps its width to 200–360 points.
- `sidebar-toggle` the `Toggle sidebar` button or `⌘\` hides and shows the sidebar.

## How to get to it (user POV)

- Press `Theme System`, `Theme Light`, or `Theme Dark` in the `THEME` row at the bottom of the sidebar.
- Press the `Toggle sidebar` button in the sidebar header, or press `⌘\`.
- Drag the sidebar's right edge handle (label `Resize sidebar`, `id:sidebar-resizer`).
- Hover a sidebar row with the pointer, or Tab to the Space accent dots and the `+ Add` pill.

## Driving it with verify-arcnote

Preconditions:

- `doctor.sh` exits `0`.
- Start from a fresh `open()` in the default Light appearance: `app.viewStyle("id:sidebar")?.backgroundColor` is the Light sidebar token.

- **Switch to Dark.** Press `label:Theme Dark`. The sidebar background becomes the Dark charcoal value and the sidebar text switches to the Dark ink. Assert `app.viewStyle("id:sidebar")?.backgroundColor` equals the Dark sidebar token from `design/THEME.md` (read it from `src/theme/palette.ts`, not copied here).
- **Switch to Light.** Press `label:Theme Light`. The sidebar background returns to the Light token and the sidebar shows its gradient fill.
- **Switch to System.** Press `label:Theme System`. The selected state moves to `Theme System`, and the appearance follows the system scheme; `app.setColorScheme("dark")` and `app.setColorScheme("light")` flip the sidebar background while System is selected.
- **Persist across launch.** Press `label:Theme Dark`, wait for the save debounce (about 300 ms), close the app, and reopen with `open()` using the same storage. In a fresh `open()` with `storage: { theme: "dark" }` the app starts in Dark. Confirm the sidebar background is the Dark token.
- **Toggle the sidebar.** Press `app.keyboard.press("mod+\\")`. `app.shows("id:sidebar")` goes from true to false and back on a second press. The `Toggle sidebar` button does the same.
- **Resize clamp.** Drag `id:sidebar-resizer` left past 200 and right past 360. The sidebar width stops at the clamp; `browser-state.json` is unaffected because width is session state, not persisted.
- **Focus ring.** Press Tab until the focus reaches `label:Accent browser-add` or `label:Add`. The focused view reports the focus-visible outline in `app.viewStyle`. A pointer press does not show the ring.
- **Proof.** Screenshot the window in Light and in Dark. Confirm the sidebar background values in `run.log` match the tokens in `design/THEME.md`.

## Gotchas

- Theme tokens live in `src/theme/palette.ts`, generated from `design/THEME.md`. Assert against the exported values or the palette, not hard-coded hex strings in the test.
- `Theme System` follows the host appearance. In a headless test the default is Light; with `--target macos` the host appearance is whatever the Mac is set to. Set `open(..., { colorScheme: "dark" })` or `app.setColorScheme("dark")` to pin it.
- `setColorScheme` in the app is asynchronous relative to the press; wait about 300 ms before reading `viewStyle`.
- The sidebar width is a signal (`sidebarWidth`), clamped to 200–360 in `setSidebarWidth` and in the drag handler. It is not saved to `browser-state.json`.
- `sidebar-hover` is a hover wash token; a synthetic `press` may not paint hover. Use a pointer hover on macOS (`--target macos`) to observe it, and treat a missing hover as a harness limit, not a feature failure.
- The theme switch and the sidebar toggle are also reachable from the command palette (`Toggle sidebar`); the `THEME` row is the only entry point for the three theme modes.
