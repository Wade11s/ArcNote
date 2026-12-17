import { mount, signal, View } from "nsh";
import { Window } from "nsh/desktop";

import "./src/theme/dia";
import { Sidebar } from "./src/app/Sidebar";
import { CommandPalette, paletteOpen } from "./src/app/CommandPalette";
import { Toolbar } from "./src/browser/Toolbar";
import { focusOmnibox } from "./src/browser/Omnibox";
import { Workspace } from "./src/splits/Workspace";
import { motion, motionDuration, tokens } from "./src/ui/tokens";
import { hydrate, hydrateTheme, loaded, commandPane, sidebarVisible } from "./src/app/store";
import { hydrateLlmSettings } from "./src/llm/settings";
import { openVault } from "./src/wiki/vaultStore";
import { SettingsDialog } from "./src/app/SettingsDialog";

function activePaneId(): string {
  return commandPane().id;
}
import { keymap } from "nsh";

const shortcutsReady = signal(false);

function App() {
  if (!shortcutsReady()) {
    shortcutsReady.set(true);
    hydrate();
    hydrateTheme();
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
    </View>
  );
}

mount(() => (
  <Window id="main">
    <App />
  </Window>
));
