import { mount, signal, View } from "nsh";
import { Window } from "nsh/desktop";

import "./src/theme/dia";
import { Sidebar } from "./src/app/Sidebar";
import { CommandPalette, paletteOpen } from "./src/app/CommandPalette";
import { Toolbar } from "./src/browser/Toolbar";
import { focusOmnibox } from "./src/browser/Omnibox";
import { Workspace } from "./src/splits/Workspace";
import { tokens } from "./src/ui/tokens";
import { motion, motionDuration } from "./src/ui/scales";
import { hydrate, hydrateTheme, loaded, commandPane, sidebarVisible } from "./src/app/store";
import { decodePageTarget } from "./src/app/model";
import { hydrateLlmSettings } from "./src/llm/settings";
import { openVault } from "./src/wiki/vaultStore";
import { SettingsDialog } from "./src/app/SettingsDialog";
import { GalleryDialog } from "./src/ui/GalleryDialog";
import { fixture } from "./src/fixture/config";
import { applyFixture } from "./src/fixture/build";

function activePaneId(): string {
  return commandPane().id;
}
import { keymap } from "nsh";

const shortcutsReady = signal(false);

function App() {
  if (!shortcutsReady()) {
    shortcutsReady.set(true);
    const config = fixture();
    if (!(config && applyFixture())) hydrate();
    if (!config) hydrateTheme();
    hydrateLlmSettings();
    openVault();
    keymap.bind("mod+k", () => paletteOpen.update((v) => !v));
    keymap.bind("mod+t", () => import("./src/app/store").then((m) => m.addTab()));
    keymap.bind("mod+l", () => focusOmnibox());
    keymap.bind("mod+\\", () => import("./src/app/store").then((m) => m.toggleSidebar()));
    keymap.bind("mod+shift+s", () => import("./src/app/store").then((m) => m.addPane()));
    keymap.bind("mod+w", () => import("./src/app/store").then((m) => m.closeActiveTab()));
    keymap.bind("mod+[", () => import("./src/browser/refs").then((m) => m.webRefs.get(activePaneId())?.goBack()));
    keymap.bind("mod+shift+a", () => import("./src/wiki/vaultStore").then((m) => m.captureToVault()));
    keymap.bind("mod+s", () => {
      const pane = commandPane();
      if (pane.kind === "note") void import("./src/notes/NotePane").then((m) => m.saveActiveNote());
      const page = pane.kind === "page" ? decodePageTarget(pane.target) : null;
      if (pane.kind === "wiki" || page?.page === "wiki-page") void import("./src/wiki/WikiPane").then((m) => m.saveActiveWiki());
    });
    keymap.bind("mod+,", () => import("./src/app/store").then((m) => m.openSettingsTab()));
    keymap.bind("mod+]", () => import("./src/browser/refs").then((m) => m.webRefs.get(activePaneId())?.goForward()));
    for (let i = 1; i <= 9; i++) {
      keymap.bind(`mod+${i}`, () => import("./src/app/store").then((m) => m.switchSpaceByIndex(i - 1)));
    }
  }

  return (
    // The theme switch cross-fades the surface: THEME section 7, 200ms, instant under reduced motion.
    <View
      testID="root"
      class="flex-1"
      style={{
        backgroundColor: tokens().background,
        transitionProperty: "background-color",
        transitionDuration: motionDuration(motion.switch),
      }}
    >
      <View class="flex-1" style={{ flexDirection: "row" }}>
        <If when={sidebarVisible()}>
          <Sidebar />
        </If>
        <View class="flex-1" style={{ flexDirection: "column", minWidth: 0 }}>
          <Toolbar />
          <Workspace />
        </View>
      </View>
      <CommandPalette />
      <SettingsDialog />
      <GalleryDialog />
    </View>
  );
}

mount(() => (
  <Window id="main">
    <App />
  </Window>
));
