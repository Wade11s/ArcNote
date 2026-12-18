// The ⌘K command palette: the core loop's commands (a note, a chat, ingest, capture, the theme,
// Settings), then tabs, layout, Spaces, open tabs and history.
import { computed, signal } from "nsh";
import { Command, Dialog, DialogContent } from "shadcn-nsh";

import {
  addNoteTab,
  addPane,
  addTab,
  browserState,
  closeActiveTab,
  navigate,
  openActiveChatTab,
  openChatListTab,
  openDownloadsTab,
  openGraphTab,
  openHomeTab,
  openLibraryTab,
  openLintTab,
  openNotesTab,
  openRecentsTab,
  openSettingsTab,
  openSourcesTab,
  openSplitsTab,
  openWikiIndexTab,
  setActiveTab,
  setThemeMode,
  space,
  switchSpace,
  themeMode,
  toggleSidebar,
  type ThemeMode,
} from "./store";
import { captureToVault, createPage, loadNote, sources } from "../wiki/vaultStore";
import { confirmIngest, operationBusy, pendingIngest, planIngest } from "../wiki/operations";
import { focusOmnibox } from "../browser/Omnibox";
import { domainOf, tabTarget, tabTitle } from "./model";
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
    { id: "ingest-first", label: "Ingest first inbox Source", group: "Core loop", keywords: ["sources", "vault", "raw", "plan"], disabled: !sources().some((source) => source.status === "inbox") },
    { id: "confirm-ingest", label: "Confirm ingest plan", group: "Core loop", keywords: ["sources", "vault", "confirm"], disabled: !pendingIngest() || operationBusy() },
    { id: "open-home", label: "Open Home", group: "Pages", keywords: ["home", "new"] },
    { id: "open-library", label: "Open Library", group: "Pages", keywords: ["library", "pages"] },
    { id: "open-wiki", label: "Open Wiki", group: "Pages", keywords: ["wiki", "index"] },
    { id: "open-notes", label: "Open Notes", group: "Pages", keywords: ["notes"] },
    { id: "open-chat", label: "Open Chat", group: "Pages", keywords: ["chat", "threads"] },
    { id: "open-splits", label: "Open Splits", group: "Pages", keywords: ["splits", "layout"] },
    { id: "open-recents", label: "Open Recents", group: "Pages", keywords: ["history"] },
    { id: "open-downloads", label: "Open Downloads", group: "Pages", keywords: ["downloads"] },
    { id: "open-sources", label: "Open Sources", group: "Pages", keywords: ["sources", "ingest", "capture"] },
    { id: "open-lint", label: "Open Lint", group: "Pages", keywords: ["lint"] },
    { id: "open-graph", label: "Open Graph", group: "Pages", keywords: ["graph"] },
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
  else if (id === "new-chat") openActiveChatTab();
  else if (id === "ingest") openSourcesTab();
  else if (id === "ingest-first") {
    const source = sources().find((item) => item.status === "inbox");
    if (source) {
      openSourcesTab(source.markdownPath);
      void planIngest(source);
    }
  }
  else if (id === "confirm-ingest") {
    if (pendingIngest() && !operationBusy()) void confirmIngest();
  }
  else if (id === "open-home") openHomeTab();
  else if (id === "open-library") openLibraryTab();
  else if (id === "open-wiki") openWikiIndexTab();
  else if (id === "open-notes") openNotesTab();
  else if (id === "open-chat") openChatListTab();
  else if (id === "open-splits") openSplitsTab();
  else if (id === "open-recents") openRecentsTab();
  else if (id === "open-downloads") openDownloadsTab();
  else if (id === "open-sources") openSourcesTab();
  else if (id === "open-lint") openLintTab();
  else if (id === "open-graph") openGraphTab();
  else if (id === "capture") {
    if (canCapturePage(activePageControls())) void captureToVault();
  }
  else if (id === "new-tab") addTab();
  else if (id === "close-tab") closeActiveTab();
  else if (id === "focus-address") focusOmnibox();
  else if (id === "new-split") addPane();
  else if (id === "toggle-sidebar") toggleSidebar();
  else if (id === "settings") openSettingsTab();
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
