# Spaces

A Space is a named workspace with its own tabs, active tab, Split, accent color, and sidebar label. Switching Space swaps the whole workspace: sidebar, tabs, and panes. Spaces share sign-in state in v1. There are at most nine Spaces, and at least one always remains.

## Sub-features

- `space-switch` the `Switch Space` row opens a menu; choosing `Switch to <name>` makes that Space active.
- `space-new` `New Space` in the menu, or the toolbar Add menu `New Space`, adds a Space named `Space N` and makes it active.
- `space-rename` `Rename <name>` opens a dialog with a `Space name` input; `Save name` renames it.
- `space-delete` `Delete <name>` removes the current Space when more than one exists.
- `space-cap` the menu hides `New Space` at nine Spaces.
- `space-keys` `⌘1` through `⌘9` switch to the Space at that index.
- `space-swipe` a horizontal two-finger trackpad swipe over `id:sidebar` switches to the previous or next Space. Swipes over `id:workspace` or `id:pane-<pane id>` do not switch Spaces.
- `space-accent` the `Space accent` dots set the Space's accent token; the selected dot has a focus ring on keyboard focus.

## How to get to it (user POV)

- Press the Space row at the top of the sidebar (label `Switch Space`) to open the menu.
- Choose `Switch to <name>`, `Rename <name>`, `Delete <name>`, or `New Space` in that menu.
- Press `⌘1` to `⌘9` to switch by index.
- Place the pointer over the sidebar (`id:sidebar`) and swipe horizontally with two fingers on the trackpad.
- Choose `New Space` in the toolbar `Add` menu.
- Press one of the four `Accent <token>` dots under `SPACE ACCENT`.

## Driving it with verify-arcnote

Preconditions:

- `doctor.sh` exits `0`.
- Start from a fresh `open()`: one Space named `Work`, `1 tab`, `1 of 4 panes`.
- No Space named `Research` exists.

- **Open the menu and add a Space.** Press `label:Switch Space`, then press `label:New Space`. The sidebar header shows `Space 2` and `1 tab`, and the Space menu closes.
- **Switch back.** Press `label:Switch Space`, then press `label:Switch to Work`. The sidebar header shows `Work`.
- **Rename a Space.** Press `label:Switch Space`, press `label:Rename Work`, clear `label:Space name` with `app.clear("label:Space name")`, type `Research` with `app.type("label:Space name", "Research")`, then press `label:Save name`. The sidebar header shows `Research`.
- **Switch by key.** With two Spaces, press `app.keyboard.press("mod+1")`. The sidebar header shows the first Space (`Work`).
- **Switch by sidebar swipe, manual macOS check.** With two Spaces, place the pointer over the sidebar and swipe horizontally with two fingers. Each direction switches one Space, clamped at the first and last Space. A brisk flick and its momentum tail must switch only one Space. Wait at least 1.5 seconds between deliberate swipes to switch again. Repeat over Web content and another pane. The active Space must stay unchanged. Vertical sidebar scrolling must still work. `nsh/test` can hover, scroll, and drag, but it cannot inject a trackpad wheel event.
- **Delete a Space.** With two Spaces and the second active, press `label:Switch Space`, then `label:Delete Space 2`. The sidebar header shows the remaining Space and the Space count is one. With one Space the `Delete` item is not offered.
- **Set the accent.** Press `label:Accent info`. The dot's `accessibilityState.selected` becomes true and the Space's `accent` in `browser-state.json` becomes `info`.
- **Proof.** Screenshot the window with the Space menu open and after the switch. Confirm `browser-state.json` lists the Spaces with their `name`, `accent`, `tabs`, and `activeSpaceId`.

## Gotchas

- The Space menu is a plain conditional view, not a native menu. Pressing outside it does not close it; press `label:Switch Space` again or pick an item.
- The Rename dialog's input is `autoFocus` and labelled `Space name`; `app.clear` before typing, because the field starts with the current name selected by `autoFocus`.
- `Space N` numbering follows the current count at creation (`Space 2`, then `Space 3`), not a monotonic counter. After deleting `Space 2`, a new Space is named `Space 2` again.
- The first Space is named `Work` and uses accent `browser-add`. A new Space picks its accent from `browser-add`, `primary`, `info`, `success` by index.
- Space-level actions do not change another Space's tabs or panes. `browser-state.json` is the source of truth for what was saved.
- The `Spaces share sign-in state in v1` note in the menu is copy, not a behavior to verify.
