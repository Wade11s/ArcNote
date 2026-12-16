# Phase 3 UI/UX audit, December 2026

Chinese version: [phase3-ux-audit-2026-12_zh.md](phase3-ux-audit-2026-12_zh.md)

This audit covers task 3.1 of `docs/ROADMAP.md`. It records every usability, visual, and accessibility gap found in the Phase 2 core loop in the real macOS window, in Light and in Dark. Each gap has a screenshot and a file and line pointer. Research files are frozen. Fix the gaps in tasks 3.4 to 3.8 and verify the result in 3.9.

Task 3.1 names the packaged app. The `verify-arcnote` skill defines the proof window as the development host that `nsh test --target macos` opens, because the packaged app writes to the real data directory. The audit follows the skill.

## Scope and method

The audit drove the development app through `nsh test --target macos` with the drive file `.agents/skills/verify-arcnote/drive/phase3-audit.test.tsx`. It did not use the packaged app or the real data directory under `~/Library/Application Support/com.arcnote.app/`. Each appearance is a fresh `open()` of `App.tsx` at 1280 × 820 with `colorScheme` set to `light` or `dark`, so every run starts from one Space, one tab, and one pane.

Both runs walked the same path with the real network and the real pi model:

1. Browse. Open the Add menu, open a second tab, fill the Split to four web panes, focus the address bar.
2. Capture the page, add the Sources pane, plan an ingest, confirm it.
3. Open the ingested page in a Wiki pane, add a Chat pane, ask a cited question, file the answer.
4. Add a Note, edit it, save it, switch to Read mode.
5. Hover rows and toolbar buttons, move focus with Tab, open the Space menu, scroll the sidebar to its end, open the palette and Settings, load a page that fails, and resize the window to its minimum of 720 × 480.

The run at base `e8e54cf` passed every step in both appearances. The log, the browser state, and the Vault copy are in `.pstack/verify-arcnote/last-run/` in the audit worktree. The 60 screenshots are in `design/screenshots/phase3-audit/`, named `<appearance>-<step>-<name>.png`. The screenshot index at the end lists them all. Two capture artifacts are not gaps. The traffic lights are gray in every screenshot because the test window is not the key window, and the sidebar in some screenshots is scrolled because the drive scrolled a row into view before it pressed it.

## Severity and task mapping

- **Blocking** means a user cannot finish a step of the core loop, or the only UI of a control cannot be seen or reached.
- **Non-blocking** means the step completes with friction, confusion, or a wrong expectation.
- The task column names the Phase 3 task that owns the fix. 3.4 clarifies navigation, pane context, primary actions, and result locations. 3.5 applies the theme and the Design Guides to layout, spacing, typography, color, icons, and components. 3.6 completes the states. 3.7 refines motion. 3.8 verifies keyboard, focus, labels, contrast, and resized windows.
- "Design Guides" cites `.agents/skills/nsh-design-guides/references/design-guides.md` by section. "THEME" cites `design/THEME.md` by section. This document names tokens and writes no color values.

## Summary

The core loop completes in Light and in Dark. The audit found 45 gaps. One is blocking. The address bar suggestion list is clipped by the toolbar and cannot be seen.

| Area | Gaps | Blocking |
|---|---|---|
| Browsing | 7 | 1 |
| Capture and ingest | 6 | 0 |
| Chat and filing | 6 | 0 |
| Note editing | 3 | 0 |
| Wiki pages | 3 | 0 |
| Sidebar and Spaces | 12 | 0 |
| Settings, palette, and window | 4 | 0 |
| Cross-cutting | 4 | 0 |

Three themes run through the gaps. Text and controls sit below the theme's smallest sizes. Selected, loading, and success states are missing where the loop needs them. Pane content does not fit its pane at four panes or at the minimum window size.

## Gaps in browsing

| ID | What the user sees | Why it is a gap | Where | Screenshot | Severity | Task |
|---|---|---|---|---|---|---|
| P3-01 | Focus the address bar. A white sliver appears under it. The open tabs, the history rows, and "Search for …" are in the accessibility tree and take presses, but no row is visible. | The suggestion list is the only way to pick a tab or a history entry from the address bar. Its popup opens inside the 52pt toolbar row, which clips it. Design Guides, Finishing checklist, Other states: popups share one surface and focus rings sit outside the clip. | `src/browser/Omnibox.tsx:139-152`, `src/browser/Toolbar.tsx:26-30` | [Light](../../design/screenshots/phase3-audit/light-05-omnibox.png), [Dark](../../design/screenshots/phase3-audit/dark-05-omnibox.png) | Blocking | 3.5 |
| P3-02 | In Light, hover **Back**, **Forward**, **Reload**, or **Capture**. The button takes a pale wash and its near-white icon and label vanish. | The library hover fill is the `accent` token, which is pale in Light. The toolbar ink is `browser-chrome-foreground` on `browser-chrome`, which is dark in Light. The icon and the wash do not meet the contrast rule. Design Guides, Accessibility checklist: text and meaningful boundaries have sufficient contrast. Finishing checklist, Hover: the same treatment for every control of one kind. | `src/ui/primitives.tsx:20-35`, `src/browser/Toolbar.tsx:50-58` | [Capture](../../design/screenshots/phase3-audit/light-06-captured.png), [Reload](../../design/screenshots/phase3-audit/light-17c-hover-toolbar.png) | Non-blocking | 3.5 |
| P3-03 | Click the third pane, then press **Reload** or type a URL. The first pane reloads or navigates. **Capture** also reads the first pane. | The toolbar always acts on the first pane, and no pane shows which one the toolbar controls. Design Guides, Design thesis 5: state must be visible. Design review checklist 2: every action keeps its promise. | `src/app/store.ts:83`, `src/browser/Toolbar.tsx:20-47`, `App.tsx:37-40` | [Light](../../design/screenshots/phase3-audit/light-04-four-web-panes.png), [Dark](../../design/screenshots/phase3-audit/dark-04-four-web-panes.png) | Non-blocking | 3.4 |
| P3-04 | With four panes, the first web pane header shows the page title and the other three show raw URLs. The Sources, Wiki, Chat, and Note headers shrink their titles to "Wiki · N…" or to nothing while their buttons keep full size. | Header actions take the width before the title does. Non-first panes are labeled with the URL instead of the title. Design Guides, Finishing checklist, Alignment: repeated rows keep fixed lanes and a missing part does not move the rest. | `src/splits/Workspace.tsx:47-53`, `src/ui/PaneShell.tsx:26-47` | [Web panes](../../design/screenshots/phase3-audit/light-04-four-web-panes.png), [Mixed panes](../../design/screenshots/phase3-audit/light-14-four-panes.png) | Non-blocking | 3.4 |
| P3-05 | The tab strip rows have no hover, pressed, or focus style (code). Two tabs with one title look the same. The close button sits inside the tab button. | Tab rows are plain views with a button role, the favicon field is never drawn, and the close button nests inside another button. Design Guides, Finishing checklist, Hover and Pressed: every pressable element answers hover and has a pressed state. Build each `ui` control on its `nsh/base` counterpart. Task 3.2 removes this strip. The sidebar tabs that replace it need the same states. | `src/browser/TabStrip.tsx:43-93`, `src/app/model.ts:31` | [Light](../../design/screenshots/phase3-audit/light-03-two-tabs.png) | Non-blocking | 3.6 |
| P3-06 | Press the address bar. The selected URL is light gray on a pale selection and is hard to read. The suggestion rows show an empty box where a search icon belongs. | The input commits on blur and has no cancel, so a draft navigates when the user clicks away, and Escape does not restore the URL (code). The selection colors do not keep the text readable. The search glyph is an empty view. Design Guides, Interaction states: every state of every control is designed. | `src/browser/Omnibox.tsx:133-135`, `src/browser/Omnibox.tsx:180-186` | [Light](../../design/screenshots/phase3-audit/light-05-omnibox.png) | Non-blocking | 3.6 |
| P3-07 | A page fails to load. The error view shows a reason, the URL, and **Try again**. **Capture** stays enabled on the error view. | Capture reads the active page and would capture an error view. Design Guides, Accessibility checklist: disabled and read-only states are distinguishable. | `src/browser/Toolbar.tsx:50-58`, `src/browser/WebPane.tsx:103-121` | [Light](../../design/screenshots/phase3-audit/light-23-web-error.png), [Dark](../../design/screenshots/phase3-audit/dark-23-web-error.png) | Non-blocking | 3.6 |

## Gaps in capture and ingest

| ID | What the user sees | Why it is a gap | Where | Screenshot | Severity | Task |
|---|---|---|---|---|---|---|
| P3-08 | Press **Capture**. Nothing changes near the button. The **CAPTURED** row is at the end of the sidebar, below the visible area. The only change on screen is the Sources count. | The result of the action is not shown near the action. Design Guides, Forms and settings: show the result near the action. Finishing checklist, Platforms and states of content. | `src/app/Sidebar.tsx:391-400`, `src/browser/Toolbar.tsx:50-58` | [After the press](../../design/screenshots/phase3-audit/light-06a-capture-press.png), [After the capture](../../design/screenshots/phase3-audit/light-06-captured.png) | Non-blocking | 3.6 |
| P3-09 | Scroll to **CAPTURED**. The file name is cut to "example-dor". The press handler of the row is empty (code). | A row that looks like a link does nothing, and its detail truncates. Design review checklist 2: every action keeps its promise. | `src/app/Sidebar.tsx:394-400` | [Light](../../design/screenshots/phase3-audit/light-20-sidebar-bottom.png) | Non-blocking | 3.6 |
| P3-10 | Press **Ingest to Wiki**. The button dims for up to two minutes. Its text does not change and no progress shows. | A disabled button is the only loading state. Design Guides, Forms and settings: a loading treatment must represent actual waiting. Finishing checklist, Other states: disabled and loading are distinct. | `src/wiki/SourcesPane.tsx:62-68` | [Light](../../design/screenshots/phase3-audit/light-08a-ingest-planning.png), [Dark](../../design/screenshots/phase3-audit/dark-08a-ingest-planning.png) | Non-blocking | 3.6 |
| P3-11 | The Sources pane shows **Capture** as a primary button in its header and **Ingest to Wiki** as a primary button in the card. The plan card adds a third primary button, **Confirm ingest**. | Two or three primary actions compete on one pane. Design Guides, Components and composition: primary is reserved for the default commit. Finishing checklist, Color and surfaces: one primary action per surface. | `src/wiki/SourcesPane.tsx:33`, `src/wiki/SourcesPane.tsx:62-68`, `src/wiki/SourcesPane.tsx:88` | [Light](../../design/screenshots/phase3-audit/light-08-ingest-plan.png), [Dark](../../design/screenshots/phase3-audit/dark-08-ingest-plan.png) | Non-blocking | 3.5 |
| P3-12 | The Sources filter **All**, **Inbox**, **Ingested** shows no selected option. The three buttons look the same after each press. | The selection is drawn nowhere and the accessibility tree reports no selected state. Design Guides, Accessibility and keyboard: states are exposed, not only drawn. | `src/wiki/SourcesPane.tsx:29-33` | [Light](../../design/screenshots/phase3-audit/light-07-sources.png) | Non-blocking | 3.8 |
| P3-13 | The source card shows `raw/example-domain-2026….md · 2026-12-16T16:56:16.557Z`. The plan card shows a raw `Log:` line. The Wiki page shows `[src:88f5…]`. | Paths, ids, and timestamps are shown as interface copy. Design Guides, Interface language. Finishing checklist, Typography: monospace and identifiers belong to code, not to reading text. | `src/wiki/SourcesPane.tsx:52`, `src/wiki/SourcesPane.tsx:85`, `src/wiki/WikiPane.tsx:113` | [Card](../../design/screenshots/phase3-audit/light-07-sources.png), [Plan](../../design/screenshots/phase3-audit/light-08-ingest-plan.png) | Non-blocking | 3.4 |

## Gaps in Chat and filing

| ID | What the user sees | Why it is a gap | Where | Screenshot | Severity | Task |
|---|---|---|---|---|---|---|
| P3-14 | Press **Send**. The pane keeps the empty state "Ask the Wiki". The question appears only when the answer arrives. The header still reads "Chat · 0 threads". The only busy signal is "…" on the disabled **Send** button. | The user message is added after the model answers. The wait has no loading state. Design Guides, Forms and settings: a loading treatment must represent actual waiting. THEME §7 lists the chat message motion that is missing. | `src/chat/ChatPane.tsx:95-107`, `src/wiki/operations.ts:221-247` | [Light](../../design/screenshots/phase3-audit/light-12a-chat-busy.png), [Dark](../../design/screenshots/phase3-audit/dark-12a-chat-busy.png) | Non-blocking | 3.6 |
| P3-15 | With four panes, the answer is taller than the Chat pane. **File to Wiki**, **Insert into Note**, and **Copy** are visible only after a scroll. After filing, the "Filed wiki/…" line is the last line of the list and the composer clips it. The new page does not open. | The primary action of the answer and the location of its result are off-screen. Design Guides, Interaction states: make the result understandable before the click. Design review checklist 2. | `src/chat/ChatPane.tsx:70-88`, `src/chat/ChatPane.tsx:143-146` | [Answer](../../design/screenshots/phase3-audit/light-12-chat-answer.png), [Filed](../../design/screenshots/phase3-audit/light-13-filed.png), [Dark](../../design/screenshots/phase3-audit/dark-13-filed.png) | Non-blocking | 3.4 |
| P3-16 | The Chat header shows **Clear** beside **New chat**. Nothing marks it as destructive. | **Clear** calls `clearChat()` at once, with no confirmation and no undo (code). THEME §8: use `AlertDialog` before irreversible actions. Design Guides, Buttons and confirmation dialogs. | `src/chat/ChatPane.tsx:38`, `src/app/store.ts:400-405` | [Light](../../design/screenshots/phase3-audit/light-11-chat-empty.png) | Non-blocking | 3.6 |
| P3-17 | The answer body carries `[wiki:wiki/example-domain.md] [src:88f5…]` as plain text. List bullets render on their own lines, apart from their items. The citation chips under the answer are 10pt. | Citations are not rendered as citations. Text sits below the smallest size. Finishing checklist, Typography: nothing below 12pt for reading. Design Guides, Interface language. | `src/chat/ChatPane.tsx:149-152`, `src/chat/ChatPane.tsx:170-197` | [Light](../../design/screenshots/phase3-audit/light-12-chat-answer.png) | Non-blocking | 3.4 |
| P3-18 | The composer pill is announced as a button, **Chat input**, with a text field inside it that has a label and no role. The button labeled **Edit Note** is announced as "Ask about Note". | A control wraps another control, and a visible label and its accessible name disagree. Design Guides, Accessibility and keyboard: use semantic components and give everything one name. | `src/chat/ChatPane.tsx:85-100`, `src/chat/ChatPane.tsx:102-107`, `src/chat/ChatPane.tsx:119-130` | [Light](../../design/screenshots/phase3-audit/light-12-chat-answer.png) | Non-blocking | 3.8 |
| P3-19 | In Dark, the assistant bubble is a shade darker than the pane and only its 1pt border separates them. The ingest plan card has the same pairing. | `chat-assistant` Dark is close to `background` Dark. THEME §3 and §4 define both. Finishing checklist, Color and surfaces: Light and Dark are balanced. Accessibility checklist: meaningful boundaries have sufficient contrast. | `src/chat/ChatPane.tsx:147`, `src/wiki/SourcesPane.tsx:72` | [Chat](../../design/screenshots/phase3-audit/dark-12-chat-answer.png), [Plan](../../design/screenshots/phase3-audit/dark-08-ingest-plan.png) | Non-blocking | 3.5 |

## Gaps in Note editing

| ID | What the user sees | Why it is a gap | Where | Screenshot | Severity | Task |
|---|---|---|---|---|---|---|
| P3-20 | The Note pane shows two inputs side by side with placeholders only. The tags placeholder truncates to "tags, comm". **Write** and **Read** look the same in both modes. **Save** is primary and enabled with no change. | Fields have no visible labels. The mode toggle has no selected state. Design Guides, Forms and settings: use a visible label for each field. Accessibility checklist: states are exposed. | `src/notes/NotePane.tsx:42-52`, `src/notes/NotePane.tsx:68-79` | [Write](../../design/screenshots/phase3-audit/light-14-four-panes.png), [Read](../../design/screenshots/phase3-audit/light-16-note-read.png) | Non-blocking | 3.5 |
| P3-21 | After filing an answer, the Note pane shows "Last change: file answer: …" with **Undo**. **Undo** rolls back the filed page, not a note edit. | The Note pane offers undo for any last operation. `isNoteChange` exists and is not used. Design review checklist 2: every action keeps its promise. | `src/notes/NotePane.tsx:128-133`, `src/notes/NotePane.tsx:141-143` | [Light](../../design/screenshots/phase3-audit/light-14-four-panes.png) | Non-blocking | 3.6 |
| P3-22 | Add a Note. The Wiki pane switches to the same note and keeps its title "Wiki · N…". Both panes show one page. | The Wiki pane and the Note pane read the same active page. The pane title no longer describes the pane. Design review checklist 2. Design thesis 5. | `src/wiki/WikiPane.tsx:36`, `src/notes/NotePane.tsx:29-36` | [Light](../../design/screenshots/phase3-audit/light-14-four-panes.png), [Dark](../../design/screenshots/phase3-audit/dark-14-four-panes.png) | Non-blocking | 3.4 |

## Gaps in Wiki pages

| ID | What the user sees | Why it is a gap | Where | Screenshot | Severity | Task |
|---|---|---|---|---|---|---|
| P3-23 | The Wiki page block floats in the middle of the pane with empty space above it. The breadcrumb is squeezed out by the action row. At four panes, **Open source** is cut and **Edit**, the primary action, is off-screen. The title row runs under the neighbor pane. | The header rows do not fit their pane and do not wrap, scroll, or move actions into a menu. Design Guides, Responsive windows: scroll only the region whose content overflows and move low-frequency actions into a menu. Finishing checklist, Alignment: each surface has named spines. | `src/wiki/WikiPane.tsx:74-112`, `src/ui/PaneShell.tsx:48-50` | [Three panes](../../design/screenshots/phase3-audit/light-10-wiki.png), [Four panes](../../design/screenshots/phase3-audit/light-12-chat-answer.png), [Dark](../../design/screenshots/phase3-audit/dark-10-wiki.png) | Non-blocking | 3.5 |
| P3-24 | Press **Index**, **Log**, or **History** in the Wiki header, or **Backlinks**, **Sources**, or **History** under the title. The view changes. No tab looks selected. | The tabs are plain buttons with no selected state in the UI or in the accessibility tree. Design Guides, Build each `ui` control on its `nsh/base` counterpart: wrap `Tabs`, not a row of pressables with a selected flag. | `src/wiki/WikiPane.tsx:30-34`, `src/wiki/WikiPane.tsx:114-118` | [Light](../../design/screenshots/phase3-audit/light-10-wiki.png) | Non-blocking | 3.8 |
| P3-25 | The Wiki page title is a bold sans-serif 22pt line. | THEME §5 sets page titles in the system serif at 24 / 32. | `src/wiki/WikiPane.tsx:107` | [Light](../../design/screenshots/phase3-audit/light-10-wiki.png) | Non-blocking | 3.5 |

## Gaps in the sidebar and Spaces

| ID | What the user sees | Why it is a gap | Where | Screenshot | Severity | Task |
|---|---|---|---|---|---|---|
| P3-26 | One tab appears three times. **Recents** lists it as a tab row and again as a history row, **Work tabs** lists it as a Peek pill, and the tab strip lists it once more. Notes and Chat threads are separate sections below the visible area, not tabs. | Three lists show one thing and the two content kinds of Phase 3 are not tabs. Decision D21 and the Phase 3 design own the fix. Design review checklist 4: the interface could do less, better. | `src/app/Sidebar.tsx:192-247`, `src/app/Sidebar.tsx:373-389`, `src/browser/TabStrip.tsx` | [Light](../../design/screenshots/phase3-audit/light-03-two-tabs.png), [Dark](../../design/screenshots/phase3-audit/dark-01-start.png) | Non-blocking | 3.2 |
| P3-27 | The sidebar uses 10pt text for group disclosure, archive, restore, New group, Auto-archive, Save Split, Gather context, and Rename Split. Those controls are 20 to 24pt tall. The Split theme dots are 18pt. | 18 of the 30 ten-point text sizes in `src/` are in the sidebar. THEME §2 sets the smallest text at 12 and the smallest control at 24. THEME §5 sets small text at 12 / 16. Finishing checklist, Typography: nothing below 12pt for reading. | `src/app/Sidebar.tsx:217-221`, `src/app/Sidebar.tsx:238-243`, `src/app/Sidebar.tsx:316-329`, `src/app/Sidebar.tsx:341-345` | [Light](../../design/screenshots/phase3-audit/light-01-start.png), [Bottom](../../design/screenshots/phase3-audit/light-20-sidebar-bottom.png) | Non-blocking | 3.5 |
| P3-28 | In Light, three of the four Space accent dots and three of the four Split theme dots are the same blue. In Dark, the four dots differ. | In Light, `browser-add`, `primary`, and `info` share one value. THEME §3 lists them. The choice is not a choice in Light. Finishing checklist, Color and surfaces. | `src/app/Sidebar.tsx:341-357`, `src/app/Sidebar.tsx:432-452` | [Light](../../design/screenshots/phase3-audit/light-20-sidebar-bottom.png), [Dark](../../design/screenshots/phase3-audit/dark-20-sidebar-bottom.png) | Non-blocking | 3.5 |
| P3-29 | The `N/4 WebViews` counter sits over the list. Whenever the list is longer than the area above the footer, a row such as **Graph**, **CAPTURED**, or **New chat** shows through under the counter text. | The scroll region draws past its bottom edge and the footer has no fill. Finishing checklist, Alignment: hairlines are drawn once by the owner of the boundary and scrollbars sit at the edge of the scrolling region. | `src/app/Sidebar.tsx:80-81`, `src/app/Sidebar.tsx:463-465` | [Light](../../design/screenshots/phase3-audit/light-13-filed.png), [Dark](../../design/screenshots/phase3-audit/dark-12-chat-answer.png) | Non-blocking | 3.5 |
| P3-30 | At the default height, **Notes**, **Chat history**, **Captured**, and **Space accent** are below the visible area. Nothing shows that the list scrolls, and scrolled rows run under the ArcNote header with no separation. | Half the navigation is hidden with no affordance. Design Guides, Responsive windows: scroll only the region whose content overflows. Design review checklist 1: the task is clear. | `src/app/Sidebar.tsx:80-81` | [Top](../../design/screenshots/phase3-audit/light-01-start.png), [Bottom](../../design/screenshots/phase3-audit/light-20-sidebar-bottom.png) | Non-blocking | 3.4 |
| P3-31 | The quick links include a split icon that is announced as "New Split". It opens a new tab (code). | The label promises a Split and the handler calls `addTab()`. Design review checklist 2. | `src/app/Sidebar.tsx:172` | [Light](../../design/screenshots/phase3-audit/light-01-start.png) | Non-blocking | 3.4 |
| P3-32 | **Pinned** always reads "No pinned tabs". No control sets `pinned` (code). | A section with no way to fill it is an unfinished empty state. Finishing checklist, Platforms and states of content: empty states are designed. | `src/app/Sidebar.tsx:176-190`, `src/app/store.ts:506` | [Light](../../design/screenshots/phase3-audit/light-01-start.png) | Non-blocking | 3.6 |
| P3-33 | **Split 1** is drawn as the selected row of the Splits section. Its press handler is empty (code). | A selected row that takes presses and does nothing breaks the promise of a row. Design review checklist 2. | `src/app/Sidebar.tsx:312-319` | [Light](../../design/screenshots/phase3-audit/light-01-start.png) | Non-blocking | 3.4 |
| P3-34 | Open the Space menu. The quick links and every section below move down by about 125pt at once. Focus stays on the control behind the menu. Only the trigger or a menu item closes the menu. | The menu is an inline list of pressables, not the `Menu` component, so it shifts layout, takes no focus, and has no outside dismissal or Escape. Design Guides, Build each `ui` control on its `nsh/base` counterpart: use `Menu`, not rows that expand in place. Accessibility and keyboard: opening a menu moves focus into it. THEME §7. | `src/app/Sidebar.tsx:43`, `src/app/Sidebar.tsx:83-166` | [Light](../../design/screenshots/phase3-audit/light-19-space-menu.png), [Dark](../../design/screenshots/phase3-audit/dark-19-space-menu.png) | Non-blocking | 3.7 |
| P3-35 | A screen reader announces "Split theme browser-add" and "Accent primary" for the color dots. | Token names are not names a person can act on. Design Guides, Accessibility and keyboard: everything has a name. | `src/app/Sidebar.tsx:342`, `src/app/Sidebar.tsx:433` | [Light](../../design/screenshots/phase3-audit/light-20-sidebar-bottom.png) | Non-blocking | 3.8 |
| P3-36 | Wiki, Note, and Chat rows read "Wiki page Example Domain Is Not a Service", "Note New note", and "Chat What does this page say?" with the message count as detail. Long labels cut at the sidebar width. Rows without icons leave the icon lane empty. | Type prefixes repeat what the section label says, and the lanes do not line up. Finishing checklist, Alignment: repeated rows keep fixed lanes for icon, label, metadata, and trailing actions. Design Guides, Interface language. | `src/app/Sidebar.tsx:361-389` | [Light](../../design/screenshots/phase3-audit/light-12-chat-answer.png) | Non-blocking | 3.4 |
| P3-37 | Tab to a quick link in Light. The focus ring is a blue close to the sidebar gradient and is hard to see. In Dark the ring reads clearly. | The ring is the Light `ring` token at half opacity over a blue fill. THEME §6 sets the ring. Accessibility checklist: focus remains visible. | `design/THEME.md` §6, `src/ui/primitives.tsx:48-70` | [Light](../../design/screenshots/phase3-audit/light-18-keyboard-focus.png), [Dark](../../design/screenshots/phase3-audit/dark-18-keyboard-focus.png) | Non-blocking | 3.8 |

## Gaps in Settings, the palette, and the window

| ID | What the user sees | Why it is a gap | Where | Screenshot | Severity | Task |
|---|---|---|---|---|---|---|
| P3-38 | Resize the window to 720 × 480 with four panes. Each pane is about 125pt wide. Pane titles vanish, **Send** overlaps the Chat input, the Note inputs collapse to empty boxes, and "Last change" wraps one word per line. | The layout does not adapt at the minimum window size. Panes keep a 180pt minimum and no action moves into a menu. Design Guides, Responsive windows, steps 1 to 5. Finishing checklist, Platforms: checked at the minimum window size. | `src/splits/Workspace.tsx:32`, `nsh.json` `window.minSize` | [Light](../../design/screenshots/phase3-audit/light-24-min-window.png), [Dark](../../design/screenshots/phase3-audit/dark-24-min-window.png) | Non-blocking | 3.8 |
| P3-39 | The Settings dialog lists pi models as one pill per row with a header row of space-separated column names at 10pt. | A table is drawn with pills. Design Guides, Components and composition: use the standard component for the semantic role. Finishing checklist, Typography. | `src/app/SettingsDialog.tsx:56-66` | [Light](../../design/screenshots/phase3-audit/light-22-settings.png), [Dark](../../design/screenshots/phase3-audit/dark-22-settings.png) | Non-blocking | 3.5 |
| P3-40 | The command palette lists tabs, layout, capture, and Spaces. It has no Chat, Note, ingest, theme, or Settings command. **New Split** shows no shortcut, and capture reads "Capture page to raw/". | The palette is the keyboard path to the core loop and stops short of it. Design Guides, Interaction states: prefer command surfaces, and show shortcuts for frequent commands. Interface language. | `src/app/CommandPalette.tsx:35-60` | [Light](../../design/screenshots/phase3-audit/light-21-palette.png) | Non-blocking | 3.4 |
| P3-41 | The Add menu gives **Webpage**, **Sources**, and **New Space** one file icon, gives **Graph** the share icon, shows no separators between panes, tabs, and Spaces, and announces **New tab** and **New Space** by their text only. | Icons repeat across different actions and the items have no groups or labels. Design Guides, Component standards: preserve the component family's geometry. Accessibility and keyboard: everything has a name. Finishing checklist, Other states: one icon family. | `src/browser/Toolbar.tsx:88-143` | [Light](../../design/screenshots/phase3-audit/light-02-add-menu.png), [Dark](../../design/screenshots/phase3-audit/dark-02-add-menu.png) | Non-blocking | 3.5 |

## Cross-cutting gaps

| ID | What the user sees | Why it is a gap | Where | Screenshot | Severity | Task |
|---|---|---|---|---|---|---|
| P3-42 | Tabs, panes, Spaces, the theme switch, dialogs, the ingest card, and chat messages change in one frame. No step animates. | The THEME §7 motion inventory is not implemented. Three transitions exist, and `reduceMotion()` is never read. Design Guides, Motion inventory (required) and Reduced motion. | `src/ui/primitives.tsx:63-64`, `src/app/Sidebar.tsx:508-509`, `src/browser/Toolbar.tsx:77-78` | [Instant shift](../../design/screenshots/phase3-audit/light-19-space-menu.png) | Non-blocking | 3.7 |
| P3-43 | A web pane header and a Wiki, Chat, or Note header sit side by side with underlines of two different colors. | Web headers underline with `border` and other headers underline with the muted foreground. Finishing checklist, Alignment and Color and surfaces: hairlines are drawn once and popups and headers share one treatment. | `src/browser/WebPane.tsx:31`, `src/ui/PaneShell.tsx:29` | [Light](../../design/screenshots/phase3-audit/light-14-four-panes.png) | Non-blocking | 3.5 |
| P3-44 | The accessibility tree lists **Note title**, **Note tags**, **Note body**, and **Chat message** with a label and no role. | A text field without a role is announced as plain text. Design Guides, Accessibility and keyboard: every control has a role and a name. VoiceOver was not run. Confirm this gap with it. | `src/notes/NotePane.tsx:68-79`, `src/chat/ChatPane.tsx:119-130` | [Light](../../design/screenshots/phase3-audit/light-16-note-read.png) | Non-blocking | 3.8 |
| P3-45 | The sidebar footer reads "1/4 WebViews". The Chat header reads "Chat · 1 threads" and "Chat · 0 threads". | An implementation term and a wrong plural stand in for interface copy. Design Guides, Interface language. | `src/app/Sidebar.tsx:463-465`, `src/chat/ChatPane.tsx:31` | [Light](../../design/screenshots/phase3-audit/light-12-chat-answer.png) | Non-blocking | 3.4 |

## Screenshot index

Every step of the drive has one screenshot per appearance. The gap tables link the screenshots they cite.

| Step | Screen | Light | Dark |
|---|---|---|---|
| 01 | Fresh window, one tab, one pane | [png](../../design/screenshots/phase3-audit/light-01-start.png) | [png](../../design/screenshots/phase3-audit/dark-01-start.png) |
| 02 | Add menu open | [png](../../design/screenshots/phase3-audit/light-02-add-menu.png) | [png](../../design/screenshots/phase3-audit/dark-02-add-menu.png) |
| 03 | Two tabs | [png](../../design/screenshots/phase3-audit/light-03-two-tabs.png) | [png](../../design/screenshots/phase3-audit/dark-03-two-tabs.png) |
| 04 | Four web panes | [png](../../design/screenshots/phase3-audit/light-04-four-web-panes.png) | [png](../../design/screenshots/phase3-audit/dark-04-four-web-panes.png) |
| 05 | Address bar focused | [png](../../design/screenshots/phase3-audit/light-05-omnibox.png) | [png](../../design/screenshots/phase3-audit/dark-05-omnibox.png) |
| 06a | 150 ms after the Capture press | [png](../../design/screenshots/phase3-audit/light-06a-capture-press.png) | [png](../../design/screenshots/phase3-audit/dark-06a-capture-press.png) |
| 06 | Captured | [png](../../design/screenshots/phase3-audit/light-06-captured.png) | [png](../../design/screenshots/phase3-audit/dark-06-captured.png) |
| 07 | Sources pane | [png](../../design/screenshots/phase3-audit/light-07-sources.png) | [png](../../design/screenshots/phase3-audit/dark-07-sources.png) |
| 08a | 300 ms after Ingest to Wiki | [png](../../design/screenshots/phase3-audit/light-08a-ingest-planning.png) | [png](../../design/screenshots/phase3-audit/dark-08a-ingest-planning.png) |
| 08 | Ingest plan | [png](../../design/screenshots/phase3-audit/light-08-ingest-plan.png) | [png](../../design/screenshots/phase3-audit/dark-08-ingest-plan.png) |
| 09a | 300 ms after Confirm ingest | [png](../../design/screenshots/phase3-audit/light-09a-ingest-busy.png) | [png](../../design/screenshots/phase3-audit/dark-09a-ingest-busy.png) |
| 09 | Ingested | [png](../../design/screenshots/phase3-audit/light-09-ingested.png) | [png](../../design/screenshots/phase3-audit/dark-09-ingested.png) |
| 10 | Wiki page open | [png](../../design/screenshots/phase3-audit/light-10-wiki.png) | [png](../../design/screenshots/phase3-audit/dark-10-wiki.png) |
| 11 | Chat pane, empty | [png](../../design/screenshots/phase3-audit/light-11-chat-empty.png) | [png](../../design/screenshots/phase3-audit/dark-11-chat-empty.png) |
| 12a | 400 ms after Send | [png](../../design/screenshots/phase3-audit/light-12a-chat-busy.png) | [png](../../design/screenshots/phase3-audit/dark-12a-chat-busy.png) |
| 12 | Chat answer | [png](../../design/screenshots/phase3-audit/light-12-chat-answer.png) | [png](../../design/screenshots/phase3-audit/dark-12-chat-answer.png) |
| 13 | Answer filed | [png](../../design/screenshots/phase3-audit/light-13-filed.png) | [png](../../design/screenshots/phase3-audit/dark-13-filed.png) |
| 14 | Web, Wiki, Chat, and Note panes | [png](../../design/screenshots/phase3-audit/light-14-four-panes.png) | [png](../../design/screenshots/phase3-audit/dark-14-four-panes.png) |
| 15 | Note saved | [png](../../design/screenshots/phase3-audit/light-15-note-saved.png) | [png](../../design/screenshots/phase3-audit/dark-15-note-saved.png) |
| 16 | Note in Read mode | [png](../../design/screenshots/phase3-audit/light-16-note-read.png) | [png](../../design/screenshots/phase3-audit/dark-16-note-read.png) |
| 17 | Hover on the Index row | [png](../../design/screenshots/phase3-audit/light-17-hover.png) | [png](../../design/screenshots/phase3-audit/dark-17-hover.png) |
| 17b | Hover on the active tab | [png](../../design/screenshots/phase3-audit/light-17b-hover-tab.png) | [png](../../design/screenshots/phase3-audit/dark-17b-hover-tab.png) |
| 17c | Hover on Reload | [png](../../design/screenshots/phase3-audit/light-17c-hover-toolbar.png) | [png](../../design/screenshots/phase3-audit/dark-17c-hover-toolbar.png) |
| 18 | Focus after four Tab presses | [png](../../design/screenshots/phase3-audit/light-18-keyboard-focus.png) | [png](../../design/screenshots/phase3-audit/dark-18-keyboard-focus.png) |
| 19 | Space menu open | [png](../../design/screenshots/phase3-audit/light-19-space-menu.png) | [png](../../design/screenshots/phase3-audit/dark-19-space-menu.png) |
| 20 | Sidebar scrolled to its end | [png](../../design/screenshots/phase3-audit/light-20-sidebar-bottom.png) | [png](../../design/screenshots/phase3-audit/dark-20-sidebar-bottom.png) |
| 21 | Command palette | [png](../../design/screenshots/phase3-audit/light-21-palette.png) | [png](../../design/screenshots/phase3-audit/dark-21-palette.png) |
| 22 | Settings | [png](../../design/screenshots/phase3-audit/light-22-settings.png) | [png](../../design/screenshots/phase3-audit/dark-22-settings.png) |
| 23 | Web error view | [png](../../design/screenshots/phase3-audit/light-23-web-error.png) | [png](../../design/screenshots/phase3-audit/dark-23-web-error.png) |
| 24 | Window at 720 × 480 | [png](../../design/screenshots/phase3-audit/light-24-min-window.png) | [png](../../design/screenshots/phase3-audit/dark-24-min-window.png) |

## Unverified

- Behaviors marked (code) were read from the source and not driven: the omnibox blur commit, **Clear** chat, the **New Split** quick link, the **Split 1** and **CAPTURED** rows, the Space menu dismissal, and the hover on an inactive tab strip row.

- VoiceOver. The audit read the accessibility tree that `nsh test` reports and did not run a screen reader. P3-44 needs VoiceOver to confirm.
- Keyboard reachability of the tab strip rows. They are plain views with a button role. The drive moved focus through the sidebar and the toolbar and did not reach the strip.
- Pressed states. The macOS driver has no step that holds a press, so pressed states come from the code only.
- Sidebar Space swipes. Task 3.3 adds them after this audit.
- The Split theme accent on pane headers. The drive kept the default Split theme.

## Reproduce this audit

Run from the repository root on macOS:

```sh
bash .agents/skills/verify-arcnote/scripts/doctor.sh
bash .agents/skills/verify-arcnote/scripts/drive.sh phase3-audit.test.tsx
```

The drive writes its screenshots to `design/screenshots/phase3-audit/` and its log, browser state, and Vault copy to `.pstack/verify-arcnote/last-run/`. It needs the network, the pi login for the model, and about four minutes. The Add menu is a native menu and opens late on a busy host. The drive retries it.
