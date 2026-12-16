// The ⌘K command palette: the core loop's commands (a note, a chat, ingest, capture, the theme,
// Settings), then tabs, layout, Spaces, open tabs and history.
import { computed, signal } from "nsh";
import { Command, Dialog, DialogContent } from "shadcn-nsh";

import {
  addKindPane,
  addNoteTab,
  addPane,
  addTab,
  browserState,
  closeActiveTab,
  navigate,
  setActiveTab,
  setThemeMode,
  space,
  switchSpace,
  themeMode,
  toggleSidebar,
  type ThemeMode,
} from "./store";
import { addChat } from "../browser/Toolbar";
import { captureToVault, createPage, loadNote } from "../wiki/vaultStore";
import { focusOmnibox } from "../browser/Omnibox";
import { domainOf, tabTarget, tabTitle } from "./model";
import { openSettings } from "./SettingsDialog";
import { activePageControls, canCapturePage } from "../browser/status";

export const paletteOpen = signal(false);

interface Item {
  id: string;
  label: string;
  keywords?: string[];
  group?: string;
  shortcut?: string;
  checked?: boolean;
  disabled?: boolean;
}

const THEMES: Array<[ThemeMode, string]> = [
  ["light", "Theme Light"],
  ["dark", "Theme Dark"],
  ["system", "Theme System"],
];

/** Adds a Note tab for a new note, the way the sidebar's New note does. */
function newNote() {
  const path = createPage("note", "New note", "# New note");
  if (!path) return;
  loadNote(path);
  addNoteTab(path, "New note");
}

const items = computed<Item[]>(() => {
  const out: Item[] = [
    { id: "new-note", label: "New note", group: "Core loop", keywords: ["note", "markdown"] },
    { id: "new-chat", label: "New chat", group: "Core loop", keywords: ["chat", "agent", "ask"] },
    { id: "ingest", label: "Ingest a source", group: "Core loop", keywords: ["sources", "vault", "raw"] },
    { id: "capture", label: "Capture page", group: "Core loop", shortcut: "mod+shift+a", keywords: ["raw", "save", "clip"], disabled: !canCapturePage(activePageControls()) },
    { id: "new-tab", label: "New tab", group: "Tabs", shortcut: "mod+t" },
    { id: "close-tab", label: "Close tab", group: "Tabs", shortcut: "mod+w" },
    { id: "focus-address", label: "Focus address bar", group: "Tabs", shortcut: "mod+l" },
    { id: "new-split", label: "New Split", group: "Layout", shortcut: "mod+shift+s" },
    { id: "toggle-sidebar", label: "Toggle sidebar", group: "Layout", shortcut: "mod+\\" },
  ];
  for (const [mode, label] of THEMES) {
    out.push({ id: `theme:${mode}`, label, group: "Appearance", checked: themeMode() === mode });
  }
  out.push({ id: "settings", label: "Settings", group: "Appearance", shortcut: "mod+,", keywords: ["model", "key", "vault"] });
  const s = browserState();
  for (const sp of s.spaces) {
    out.push({ id: `space:${sp.id}`, label: `Switch to ${sp.name}`, group: "Spaces" });
  }
  for (const tab of space().tabs) {
    out.push({
      id: `tab:${tab.id}`,
      label: tabTitle(tab),
      keywords: [tabTarget(tab)],
      group: "Open tabs",
    });
  }
  for (const h of s.history.slice(0, 20)) {
    out.push({ id: `history:${h.url}`, label: h.title || domainOf(h.url), keywords: [h.url], group: "History" });
  }
  return out;
});

function run(id: string) {
  if (id === "new-note") newNote();
  else if (id === "new-chat") addChat();
  else if (id === "ingest") addKindPane("sources");
  else if (id === "capture") {
    if (canCapturePage(activePageControls())) void captureToVault();
  }
  else if (id === "new-tab") addTab();
  else if (id === "close-tab") closeActiveTab();
  else if (id === "focus-address") focusOmnibox();
  else if (id === "new-split") addPane();
  else if (id === "toggle-sidebar") toggleSidebar();
  else if (id === "settings") openSettings();
  else if (id.startsWith("theme:")) setThemeMode(id.slice(6) as ThemeMode);
  else if (id.startsWith("space:")) switchSpace(id.slice(6));
  else if (id.startsWith("tab:")) setActiveTab(id.slice(4));
  else if (id.startsWith("history:")) navigate(id.slice(8));
  paletteOpen.set(false);
}

export function CommandPalette() {
  return (
    <Dialog open={paletteOpen()} onOpenChange={(open: boolean) => paletteOpen.set(open)}>
      <DialogContent width={540}>
        <Command
          autoFocus
          placeholder="Search commands, tabs and Spaces"
          items={items()}
          onSelect={(id: string) => run(id)}
          onCancel={() => paletteOpen.set(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
