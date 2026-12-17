# Spaces

A Space is a named workspace with its own tabs, active Tab, Split, Vault, accent gradient, and sidebar label. Switching Space swaps the whole workspace and opens that Space's Vault. Spaces share sign-in state in v1. There are at most nine Spaces, and at least one always remains.

## Sub-features

- `space-switch` the Space name button at the top of the sidebar (`Switch Space`) opens the Space options box; choosing `Switch to <name>` makes that Space active.
- `space-new` `New Space` in the options box, or the toolbar Add menu `New Space`, adds a Space named `Space N` and makes it active.
- `space-rename` `Rename <name>` opens a dialog with a `Space name` input; `Save name` renames it.
- `space-delete` `Delete <name>` removes the current Space when more than one exists.
- `space-cap` the options box hides `New Space` at nine Spaces.
- `space-keys` `⌘1` through `⌘9` switch to the Space at that index.
- `space-swipe` a horizontal two-finger trackpad swipe over `id:sidebar` switches to the previous or next Space. Swipes over `id:workspace` or `id:pane-<pane id>` do not switch Spaces.
- `space-gradient` each Space uses its own sidebar gradient from the Blue, Rose, Violet, and Green token pairs. A new Space picks the first unused accent.
- `space-vault` switching Space opens the new Space's Vault and refreshes its Wiki, Notes, Sources, Lint, and Graph data.

## How to get to it (user POV)

- Press the Space name next to the sidebar toggle (label `Switch Space`) to open the options box.
- Choose `Switch to <name>`, `Rename <name>`, `Delete <name>`, or `New Space` in that box.
- Press `⌘1` to `⌘9` to switch by index.
- Place the pointer over the sidebar (`id:sidebar`) and swipe horizontally with two fingers on the trackpad.
- Choose `New Space` in the toolbar Add menu.
- Change the current Space color from the Settings page (`Space color Blue`, `Rose`, `Violet`, or `Green`).

## Driving it with verify-arcnote

Preconditions:

- `doctor.sh` exits `0`.
- Start from a fresh `open()`: one Space named `Work`, Library and Home Tabs, one pane.
- No Space named `Research` exists.

- **Open the options box and add a Space.** Press `label:Switch Space`, then `label:New Space`. The top row shows `Space 2`, and the sidebar changes to the new Space's gradient.
- **Switch back.** Press `label:Switch Space`, then `label:Switch to Work`. The top row shows `Work` and the original gradient returns.
- **Rename a Space.** Press `label:Switch Space`, `label:Rename Work`, clear `label:Space name`, type `Research`, then press `label:Save name`. The top row shows `Research`.
- **Switch by key.** With two Spaces, press `mod+1`. The top row shows the first Space (`Work`).
- **Switch by sidebar swipe, manual macOS check.** With two Spaces, place the pointer over the sidebar and swipe horizontally with two fingers. Each direction switches one Space, clamped at the first and last Space. A brisk flick and its momentum tail must switch only one Space. Wait at least 1.5 seconds between deliberate swipes. Repeat over Web content and another pane. The active Space must stay unchanged. Vertical sidebar scrolling must still work. `nsh/test` cannot inject a trackpad wheel event.
- **Delete a Space.** With two Spaces and the second active, press `label:Switch Space`, then `label:Delete Space 2`. The first Space remains. With one Space the Delete item is not offered.
- **Set the gradient.** From Library open Settings, then press `label:Space color Rose`. Its selected state becomes true, and the sidebar uses the Rose gradient.
- **Proof.** Screenshot the Space options box and the window after each switch. Confirm `browser-state.json` lists Spaces with `name`, `accent`, `tabs`, and `activeSpaceId`. Confirm the new Space shows its own Vault contents.

## Gotchas

- The Space options box is an NSH Menu. Wait for `label:New Space` before pressing it.
- The Rename dialog input is `autoFocus` and labelled `Space name`; clear it before typing because it starts with the current name.
- Space N numbering follows the current count at creation, not a monotonic counter.
- The first Space uses Blue. New Spaces choose the first unused accent before cycling.
- Space-level actions do not change another Space's tabs or panes. `browser-state.json` is the source of truth for saved state.
- The `Spaces share sign-in state in v1` note in the options box is copy, not a behavior to verify.
