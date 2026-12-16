// The ⌘K command palette: open tab, switch Space, new tab, new Split, toggle sidebar, capture.
import { computed, signal } from "nsh";
import { Command, Dialog, DialogContent } from "shadcn-nsh";

import {
  addPane,
  addTab,
  browserState,
  closeActiveTab,
  navigate,
  setActiveTab,
  space,
  switchSpace,
  toggleSidebar,
} from "./store";
import { captureToVault } from "../wiki/vaultStore";
import { focusOmnibox } from "../browser/Omnibox";
import { domainOf, MAX_SPACES } from "./model";

export const paletteOpen = signal(false);

interface Item {
  id: string;
  label: string;
  keywords?: string[];
  group?: string;
  shortcut?: string;
}

const items = computed<Item[]>(() => {
  const out: Item[] = [
    { id: "new-tab", label: "New tab", group: "Tabs", shortcut: "mod+t" },
    { id: "close-tab", label: "Close tab", group: "Tabs", shortcut: "mod+w" },
    { id: "focus-address", label: "Focus address bar", group: "Tabs", shortcut: "mod+l" },
    { id: "new-split", label: "New Split", group: "Layout" },
    { id: "toggle-sidebar", label: "Toggle sidebar", group: "Layout", shortcut: "mod+\\" },
    { id: "capture", label: "Capture page to raw/", group: "Capture" },
  ];
  const s = browserState();
  for (const sp of s.spaces) {
    out.push({ id: `space:${sp.id}`, label: `Switch to ${sp.name}`, group: "Spaces" });
  }
  for (const tab of space().tabs) {
    out.push({
      id: `tab:${tab.id}`,
      label: tab.title || domainOf(tab.url),
      keywords: [tab.url],
      group: "Open tabs",
    });
  }
  for (const h of s.history.slice(0, 20)) {
    out.push({ id: `history:${h.url}`, label: h.title || domainOf(h.url), keywords: [h.url], group: "History" });
  }
  return out;
});

function run(id: string) {
  if (id === "new-tab") addTab();
  else if (id === "close-tab") closeActiveTab();
  else if (id === "focus-address") focusOmnibox();
  else if (id === "new-split") addPane();
  else if (id === "toggle-sidebar") toggleSidebar();
  else if (id === "capture") void captureToVault();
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
          placeholder="Search tabs, Spaces and commands"
          items={items()}
          onSelect={(id: string) => run(id)}
          onCancel={() => paletteOpen.set(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
