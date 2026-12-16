# ArcNote visual and theme spec

This file is the UI reference for the concept stage. No application code exists yet. The colors, type sizes, and motion values come from Dia screenshots, Dia website styles, and the nsh-longbridge Customize page.

Chinese version: [THEME_zh.md](THEME_zh.md)

## 1. Sources

The Light appearance comes from the Dia screenshot provided by the user (`Work` space). The blues were brightened after the first review:

- The sidebar is a vertical blue gradient, `#78B4F2` at the top and `#A6E4F7` at the bottom.
- The toolbar is dark `#181A1B`. The address bar shares the toolbar color. Secondary text is `#9EA0A1`.
- The `+ Add` button is blue `#0977C0` with white text.
- Sidebar text is `#181A1B`. Group labels and secondary text are `#283B46`.
- The selected row is a light blue-white pill `#E6F7FE` with `#181A1B` text.
- The page content in the screenshot is the dark Dia website. ArcNote uses light surfaces for its Light content area: `#F4FAFF` for the main background, `#FFFFFF` for cards and Wiki paper. This keeps long reading views readable.

The Dark appearance comes from the local Dia application window screenshot:

- Toolbar `#1D1F20`, address bar `#090A0A`, page background `#121415`.
- Card `#181A1B`, popover `#1D1F20`, sidebar `#17191A`.
- Body text `#F2F1EE`, secondary text `#9C9A95`.
- The `+ Add` button in the screenshot is berry `#872D4B`. It is written as the default Dark Space accent in the application tokens.

The theme file is `design/dia-theme.json`. The nsh-longbridge Customize page generated it, and the page preview verified it. Theme changes go through the Customize page only. Do not edit the JSON by hand; the file is copied from the page output, and its `name` field is `my-theme`. Screenshots are `design/screenshots/theme-light.png` and `design/screenshots/theme-dark.png`. The Customize page covers nsh-longbridge components only. Browser chrome tokens are listed in section 4 and will be added to the theme file after the scaffold exists.

## 2. Seeds

| Token | Value | Effect |
|---|---|---|
| `radius` | `12px` | `radius-sm` 8, `radius-md` 10, `radius-lg` 12, `radius-xl` 16 |
| `spacing` | `4px` | All spacing uses multiples of 4 |
| `control-height` | `32px` | Desktop controls are 32 high by default. `xs` 24, `sm` 28, `lg` 36 |
| `text-control` | `14px` | Control text is 14. `xs` 12, `lg` 16 |
| `duration` | `150` | Base transition is 150ms. `fast` 100ms, `slow` 250ms |
| `font-sans` | System font | SF Pro on macOS |
| `font-mono` | System monospace | SF Mono on macOS |

## 3. Library color tokens

The tables list the source colors used for design. The theme file stores the OKLCH values converted by the Customize page.

### Light

| Token | Source color | Use |
|---|---|---|
| `background` | `#F4FAFF` | Application background |
| `foreground` | `#181A1B` | Body text and icons |
| `card` | `#FFFFFF` | Cards. Uses the default value |
| `card-foreground` | `#181A1B` | Card text |
| `popover` | `#FFFFFF` | Popovers. Uses the default value |
| `popover-foreground` | `#181A1B` | Popover text |
| `primary` | `#0977C0` | Primary buttons, selection, links, focus |
| `primary-foreground` | `#FFFFFF` | Text on primary |
| `secondary` | `#E6F5FD` | Secondary buttons and fills |
| `secondary-foreground` | `#181A1B` | Text on secondary fills |
| `muted` | `#EEF9FF` | Muted surfaces and tab list backgrounds |
| `muted-foreground` | `#4F6573` | Captions, timestamps, secondary information |
| `accent` | `#E0F4FD` | Hover, selection, menu focus |
| `accent-foreground` | `#181A1B` | Text on accent surfaces |
| `destructive` | `#FA3D1D` | Destructive actions and errors |
| `destructive-foreground` | `#FFFFFF` | Destructive button text. Uses the default value |
| `success` | `#2E8B57` | Success state |
| `success-foreground` | `#FFFFFF` | Text on success |
| `warning` | `#FFB005` | Warning state |
| `warning-foreground` | `#2E2000` | Text on warning |
| `info` | `#0977C0` | Information state |
| `info-foreground` | `#FFFFFF` | Text on information |
| `border` | `#CDE6F7` | Borders and dividers |
| `input` | `#B7D9F0` | Input borders |
| `ring` | `#0977C0` | Focus ring |
| `chart-1` | `#0977C0` | Chart blue |
| `chart-2` | `#FA3D1D` | Chart red |
| `chart-3` | `#FFB005` | Chart yellow |
| `chart-4` | `#C679C4` | Chart purple |
| `chart-5` | `#7FB8F5` | Chart light blue |
| `sidebar` | `#8FC9F5` | Sidebar base color, middle of the gradient |
| `sidebar-foreground` | `#181A1B` | Sidebar text |
| `sidebar-primary` | `#0977C0` | Sidebar primary action |
| `sidebar-primary-foreground` | `#FFFFFF` | Text on sidebar primary |
| `sidebar-accent` | `#E6F7FE` | Selected sidebar row |
| `sidebar-accent-foreground` | `#181A1B` | Text on selected sidebar row |
| `sidebar-border` | `#73B0E6` | Sidebar dividers |
| `sidebar-ring` | `#0977C0` | Sidebar focus ring |

### Dark

| Token | Source color | Use |
|---|---|---|
| `background` | `#121415` | Application background |
| `foreground` | `#F2F1EE` | Body text and icons |
| `card` | `#181A1B` | Cards |
| `card-foreground` | `#F2F1EE` | Card text |
| `popover` | `#1D1F20` | Popovers |
| `popover-foreground` | `#F2F1EE` | Popover text |
| `primary` | `#EDEBE6` | Primary buttons and selection |
| `primary-foreground` | `#131516` | Text on primary |
| `secondary` | `#242728` | Secondary buttons and fills |
| `secondary-foreground` | `#EDEBE6` | Text on secondary fills |
| `muted` | `#1B1D1E` | Muted surfaces |
| `muted-foreground` | `#9C9A95` | Captions, timestamps, secondary information |
| `accent` | `#26292A` | Hover, selection, menu focus |
| `accent-foreground` | `#F2F1EE` | Text on accent surfaces |
| `destructive` | `#FF5A3D` | Destructive actions and errors |
| `destructive-foreground` | `#1A0A06` | Destructive button text |
| `success` | `#5CC98A` | Success state |
| `success-foreground` | `#0E1F14` | Text on success |
| `warning` | `#FFB005` | Warning state |
| `warning-foreground` | `#2A1C00` | Text on warning |
| `info` | `#6BA0FF` | Information state |
| `info-foreground` | `#0A1428` | Text on information |
| `border` | `#2A2D2E` | Borders and dividers |
| `input` | `#34383A` | Input borders |
| `ring` | `#7FA9FF` | Focus ring |
| `chart-1` | `#7FA9FF` | Chart blue |
| `chart-2` | `#FF7A63` | Chart red |
| `chart-3` | `#FFC94D` | Chart yellow |
| `chart-4` | `#F58BEF` | Chart purple |
| `chart-5` | `#C9A79F` | Chart gray-pink |
| `sidebar` | `#17191A` | Sidebar base color |
| `sidebar-foreground` | `#EDEBE6` | Sidebar text |
| `sidebar-primary` | `#EDEBE6` | Sidebar primary action |
| `sidebar-primary-foreground` | `#131516` | Text on sidebar primary |
| `sidebar-accent` | `#242728` | Selected sidebar row |
| `sidebar-accent-foreground` | `#F2F1EE` | Text on selected sidebar row |
| `sidebar-border` | `#242728` | Sidebar dividers |
| `sidebar-ring` | `#7FA9FF` | Sidebar focus ring |

## 4. Application tokens

These tokens do not belong to nsh-longbridge. They belong to ArcNote browser chrome, Chat, and Wiki surfaces. They are not in the Customize page, so do not add them to `design/dia-theme.json` by hand. Keep them in a separate app token module or a separate app theme file owned by the app, and apply them through `ThemeScope` or component styles. An NSH token is a color, a number, or a font family. Gradients are composed in component styles from two endpoint tokens.

| Token | Light | Dark | Use |
|---|---|---|---|
| `browser-chrome` | `#181A1B` | `#1D1F20` | Toolbar background |
| `browser-chrome-foreground` | `#E8E9EA` | `#EDEBE6` | Main toolbar icons and text |
| `browser-chrome-muted` | `#9EA0A1` | `#9C9A95` | Page title and secondary text |
| `browser-chrome-border` | `#2B2D2F` | `#2A2D2E` | Toolbar bottom border |
| `browser-address` | `#181A1B` | `#090A0A` | Address bar background |
| `browser-address-foreground` | `#E8E9EA` | `#EDEBE6` | Address bar text |
| `browser-add` | `#0977C0` | `#872D4B` | `+ Add` pill, Space accent |
| `browser-add-foreground` | `#FFFFFF` | `#FFFFFF` | `+ Add` text |
| `browser-sidebar-top` | `#78B4F2` | `#17191A` | Sidebar gradient top |
| `browser-sidebar-bottom` | `#A6E4F7` | `#17191A` | Sidebar gradient bottom |
| `browser-sidebar-foreground` | `#181A1B` | `#EDEBE6` | Sidebar text |
| `browser-sidebar-muted` | `#283B46` | `#9C9A95` | Sidebar group labels and secondary text |
| `browser-sidebar-selected` | `#E6F7FE` | `#242728` | Selected sidebar row |
| `browser-sidebar-selected-foreground` | `#181A1B` | `#F2F1EE` | Text on selected sidebar row |
| `browser-divider` | `#2B2D2F` | `#2A2D2E` | Sidebar to content divider and toolbar dividers |
| `split-divider` | `#CDE6F7` | `#2A2D2E` | Split panel dividers |
| `wiki-paper` | `#FFFFFF` | `#181A1B` | Wiki page paper |
| `wiki-link` | `#0977C0` | `#7FA9FF` | Wikilinks and citations |
| `wiki-tag` | `#E6F7FE` | `#242728` | Tags and property pills |
| `chat-user` | `#E0F4FD` | `#242728` | User message bubble |
| `chat-assistant` | `#FFFFFF` | `#181A1B` | Assistant answer surface |
| `graph-node` | `#0977C0` | `#7FA9FF` | Graph nodes |
| `graph-edge` | `#A9CCE6` | `#3A4A55` | Graph edges |

## 5. Typography

| Role | Font | Size and line height | Use |
|---|---|---|---|
| UI | System sans, SF Pro | 14 / 20 | Sidebar, toolbar, buttons, forms |
| Small text | System sans | 12 / 16 | Timestamps, counts, hints |
| Page title | System serif, New York or Georgia | 24 / 32 | Wiki page titles, Split names, empty states |
| Display title | System serif | 30 / 36 | Daily Brief greeting, Wiki home |
| Long-form body | System sans | 16 / 28 | Wiki and Note reading views |
| Code and Markdown source | System monospace, SF Mono | 14 / 22 | Code blocks, Write mode, properties |

Serif fonts are used for display and page titles only. Toolbar, sidebar, and controls do not use serif fonts. ABC Oracle and Exposure VAR on the Dia website are commercial fonts and are not bundled with the app.

## 6. Spacing, radius, and layout

| Item | Value |
|---|---|
| Sidebar width | 220px by default, resizable from 200px to 360px |
| Toolbar height | 52px |
| Sidebar row height | 32px, 28px in compact mode |
| Sidebar horizontal padding | 12px |
| Content horizontal padding | 32px, 20px in narrow windows |
| Wiki reading column | Maximum 760px, centered |
| Chat panel width | 360px, resizable from 320px to 480px |
| Card radius | 12px |
| Pill radius | 9999px for `+ Add`, tags, and context chips |
| Divider | 1px |
| Focus ring | 3px at 50% opacity |

## 7. Motion inventory

Before writing screen code, move this list into `DESIGN.md` as the NSH Design Guides require. Verify every line in the running app.

| Element | State change | Tool | Duration and curve | Reduced motion |
|---|---|---|---|---|
| Sidebar | Expand and collapse | transition and LayoutAnimation | 180ms ease-out | Instant switch |
| Sidebar row | Hover and press | transition | Hover 120ms. Press scale 0.97, 100ms | Color only |
| Browser tab | Hover, activate, open, close | transition and LayoutAnimation | Background 120ms. Open fades in and moves up 6px, 160ms | Fade only |
| Address bar | Focus and suggestions | transition | Focus ring 120ms. Suggestions 150ms | Show directly |
| Add menu | Open and close | transition | Scale 0.96 to 1 from the trigger, fade in 150ms | Show directly |
| Split panel | Open, close, resize | LayoutAnimation | Open fades in and shifts 8px, 180ms. Resize has no animation | Instant switch |
| Chat message | New message, streaming, citation hover | transition | New message fades in and moves up 6px, 160ms. Citation preview 150ms | Fade only |
| Ingest flow | Source enters inbox, progress, page change card | spring and transition | Source chip uses a spring with stiffness 320 and damping 28. Change card expands in 200ms | Fade only |
| Wiki page | Open, switch, back | transition | Crossfade 150ms. Backlinks panel slides in 180ms | Instant switch |
| Command palette | Open and close | transition | Scale 0.98 to 1, fade in 150ms | Show directly |
| Theme switch | Light and Dark | transition | Surface crossfade 200ms | Instant switch |
| Space switch | Sidebar and content | transition | Sidebar gradient 200ms. Content crossfade 150ms | Instant switch |
| Toast | Enter and stack reflow | transition and LayoutAnimation | Slide in 8px and fade 160ms. Reflow 180ms | Fade only |

## 8. Component mapping

| UI element | Components | Notes |
|---|---|---|
| Window and title bar | `Window` from `nsh/desktop` and a custom title bar | Traffic lights sit at the top of the sidebar. Sidebar and toolbar are window drag regions |
| Sidebar | `ResizablePanel`, `ScrollArea`, `Button`, `Tree` | Rows are ghost button compositions. The Wiki file tree uses `Tree` |
| Toolbar | `Button`, `Input`, `Badge`, `Avatar` | Icon buttons use `iconOnly` and `accessibilityLabel` |
| Address bar | `Input` or a custom composition | Shows a domain and page title breadcrumb. Becomes an input on focus |
| Browser tabs | Custom tab strip. `Tabs` for pane switching | Close buttons and group menus use `DropdownMenu` |
| Split | `ResizablePanelGroup`, `ResizablePanel` | Pane headers are custom compositions with a type icon and menu |
| Chat | `ScrollArea`, `Item`, `Textarea`, `Button`, `Badge`, `HoverCard` | Context chips use `Badge`. Citation previews use `HoverCard` |
| Wiki | `Tree`, `Breadcrumb`, `Tabs`, `ScrollArea`, `Badge`, `Table`, `Empty` | Page, backlinks, sources, and Lint switch with `Tabs` |
| Note | Custom Markdown editor | Write mode uses a monospace text editor. Read mode renders Markdown |
| Command palette | `CommandDialog` | Opened with `⌘K` |
| Dialogs and menus | `Dialog`, `AlertDialog`, `Sheet`, `Popover`, `DropdownMenu`, `ContextMenu`, `Toast`, `Tooltip` | Use `AlertDialog` before irreversible actions such as deletion |
| Icons | `nsh-icon` and `nsh-icon-lucide` | 16px by default, 18px in the toolbar. Brand marks use custom SVG |

## 9. Applying the theme

After the scaffold exists, set `"theme": "design/dia-theme.json"` in `nsh.json`. Space accents override `browser-add`, `browser-sidebar-selected`, and related application tokens through `ThemeScope`. Presentation code reads tokens only and does not write hex colors. The theme file is the Customize page output. Change the theme in the page and copy the new output again. Do not edit the JSON by hand.

Customize page verification steps:

1. Open `https://longbridge.github.io/nsh-longbridge/customize`.
2. Set the seeds and colors from section 3 under Light and Dark.
3. Read the generated `my-theme.json` and check the `light` and `dark` sections.
4. Switch the preview with the appearance buttons at the top and check the Light and Dark screenshots.

This stage verified the library component theme. Browser chrome, Split dividers, Chat bubbles, and Wiki paper tokens have not rendered in a real app yet. After the scaffold exists, recheck Light and Dark with the Finishing checklist in the NSH Design Guides.
