// The browser toolbar: 52px, dark in Light and Dark. Back, forward, reload, the omnibox, a
// capture button, and the + Add pill that opens the Add menu.
import { computed, Text, View } from "nsh";
import { Icon, Menu, MenuContent, MenuItem, MenuTrigger, Pressable } from "shadcn-nsh";

import { addChatTab, addKindPane, addPane, addSpace, addTab, nav, pane, space, startNewChat } from "../app/store";
import { captureToVault } from "../wiki/vaultStore";
import { focusOmnibox, Omnibox } from "./Omnibox";
import { webRefs } from "./refs";
import { ChromeIconButton, ChromeIcon } from "../ui/primitives";
import { tokens } from "../ui/tokens";
import { ArrowLeft, ArrowRight, BookOpen, CircleAlert, FileText, MessageSquare, Pencil, Plus, Reload, Share2 } from "../ui/icons";
import { activeNotePath } from "../wiki/vaultStore";

function currentNotePath(): string {
  return activeNotePath() ?? "";
}

function addChat() {
  const current = space();
  const thread = current.chatThreads.find((t) => t.id === current.activeChatId);
  const id = thread?.id ?? startNewChat("New chat");
  const title = thread?.title ?? "New chat";
  addKindPane("chat", id);
  addChatTab(id, title);
}

export function Toolbar() {
  const currentNav = computed(() => nav());
  const currentPane = computed(() => pane());
  const canBack = () => !!currentNav()?.canGoBack;
  const canForward = () => !!currentNav()?.canGoForward;

  return (
    <View
      class="flex-row items-center gap-2 px-3"
      desktop={{ windowDrag: true }}
      style={{ height: 52, backgroundColor: tokens()["browser-chrome"], flexShrink: 0 }}
    >
      <ChromeIconButton
        label="Back"
        icon={ArrowLeft}
        disabled={!canBack()}
        onPress={() => webRefs.get(currentPane().id)?.goBack()}
      />
      <ChromeIconButton
        label="Forward"
        icon={ArrowRight}
        disabled={!canForward()}
        onPress={() => webRefs.get(currentPane().id)?.goForward()}
      />
      <ChromeIconButton
        label="Reload"
        icon={Reload}
        onPress={() => webRefs.get(currentPane().id)?.reload()}
      />
      <Omnibox />
      <View style={{ width: 1, height: 20, backgroundColor: tokens()["browser-divider"] }} />
      <Pressable
        accessibilityLabel="Capture page"
        onPress={() => void captureToVault()}
        class="flex-row items-center gap-1 px-2"
        style={{ height: 32, borderRadius: 8 }}
      >
        <ChromeIcon icon={FileText} size={15} />
        <Text style={{ color: tokens()["browser-chrome-foreground"], fontSize: 12 }}>Capture</Text>
      </Pressable>
      <AddMenu />
    </View>
  );
}

function AddMenu() {
  return (
    <Menu>
      <MenuTrigger>
        <View
          accessibilityLabel="Add"
          role="button"
          class="flex-row items-center gap-1"
          style={{
            height: 32,
            borderRadius: 999,
            backgroundColor: tokens()["browser-add"],
            paddingHorizontal: 12,
            transitionProperty: "opacity",
            transitionDuration: 120,
          }}
          hoverStyle={{ opacity: 0.9 }}
          activeStyle={{ opacity: 0.8 }}
          focusVisibleStyle={{ outlineWidth: 3, outlineColor: tokens().ring, outlineStyle: "solid", outlineOffset: 2 }}
        >
          <Icon icon={Plus} size={14} tint={tokens()["browser-add-foreground"]} />
          <Text style={{ color: tokens()["browser-add-foreground"], fontSize: 13, fontWeight: 600 }}>Add</Text>
        </View>
      </MenuTrigger>
      <MenuContent minWidth={200}>
        <MenuItem accessibilityLabel="Webpage" onSelect={() => addPane()}>
          <View class="flex-row items-center gap-2">
            <Icon icon={FileText} size={14} tint={tokens().foreground} />
            <Text style={{ color: tokens().foreground, fontSize: 13 }}>Webpage</Text>
          </View>
        </MenuItem>
        <MenuItem accessibilityLabel="Add Chat" onSelect={addChat}>
          <View class="flex-row items-center gap-2">
            <Icon icon={MessageSquare} size={14} tint={tokens().foreground} />
            <Text style={{ color: tokens().foreground, fontSize: 13 }}>Chat</Text>
          </View>
        </MenuItem>
        <MenuItem accessibilityLabel="Add Note" onSelect={() => addKindPane("note", currentNotePath())}>
          <View class="flex-row items-center gap-2">
            <Icon icon={Pencil} size={14} tint={tokens().foreground} />
            <Text style={{ color: tokens().foreground, fontSize: 13 }}>Note</Text>
          </View>
        </MenuItem>
        <MenuItem accessibilityLabel="Add Wiki page" onSelect={() => { addKindPane("wiki"); }}>
          <View class="flex-row items-center gap-2">
            <Icon icon={BookOpen} size={14} tint={tokens().foreground} />
            <Text style={{ color: tokens().foreground, fontSize: 13 }}>Wiki page</Text>
          </View>
        </MenuItem>
        <MenuItem accessibilityLabel="Add Sources" onSelect={() => addKindPane("sources")}>
          <View class="flex-row items-center gap-2">
            <Icon icon={FileText} size={14} tint={tokens().foreground} />
            <Text style={{ color: tokens().foreground, fontSize: 13 }}>Sources</Text>
          </View>
        </MenuItem>
        <MenuItem accessibilityLabel="Add Lint" onSelect={() => addKindPane("lint")}>
          <View class="flex-row items-center gap-2">
            <Icon icon={CircleAlert} size={14} tint={tokens().foreground} />
            <Text style={{ color: tokens().foreground, fontSize: 13 }}>Lint</Text>
          </View>
        </MenuItem>
        <MenuItem accessibilityLabel="Add Graph" onSelect={() => addKindPane("graph")}>
          <View class="flex-row items-center gap-2">
            <Icon icon={Share2} size={14} tint={tokens().foreground} />
            <Text style={{ color: tokens().foreground, fontSize: 13 }}>Graph</Text>
          </View>
        </MenuItem>
        <MenuItem onSelect={() => addTab()}>
          <View class="flex-row items-center gap-2">
            <Icon icon={Plus} size={14} tint={tokens().foreground} />
            <Text style={{ color: tokens().foreground, fontSize: 13 }}>New tab</Text>
          </View>
        </MenuItem>
        <MenuItem onSelect={() => addSpace("")}>
          <View class="flex-row items-center gap-2">
            <Icon icon={FileText} size={14} tint={tokens().foreground} />
            <Text style={{ color: tokens().foreground, fontSize: 13 }}>New Space</Text>
          </View>
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
