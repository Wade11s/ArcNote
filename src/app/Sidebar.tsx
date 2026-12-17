import { computed, LayoutAnimation, PanResponder, reduceMotion, Scroll, signal, Text, View, type WheelEvent } from "nsh";
import {
  Button,
  Dialog,
  DialogContent,
  Icon,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  Pressable,
  tooltipBubble,
  type IconNode,
  type PressableProps,
} from "shadcn-nsh";
import { titleBar } from "nsh/desktop";

import {
  activeTab,
  addSpace,
  archiveTab,
  browserState,
  closeTab,
  deleteSpace,
  renameSpace,
  restoreTab,
  setActiveTab,
  sidebarWidth,
  space,
  switchSpace,
  switchSpaceByIndex,
  toggleSidebar,
} from "./store";
import { MAX_SPACES, tabTitle, type Tab } from "./model";
import { spaceSidebarFill, tokens } from "../ui/tokens";
import { BookOpen, Download, FileText, Globe, History, Layers, ListChecks, MessageSquare, Pencil, Plus, Settings, Share2, SquareSplitHorizontal, Trash2, X } from "../ui/icons";
import { nextSpaceIndex, swipeStep, type SwipeAccumulator } from "./sidebarGesture";

const renameOpen = signal(false);
const renameDraft = signal("");

function sidebarFocusRing() {
  return {
    outlineWidth: 3,
    outlineColor: tokens()["browser-sidebar-selected-foreground"],
    outlineStyle: "solid" as const,
    outlineOffset: 2,
  };
}

function sidebarMotion(duration = 120) {
  return {
    transitionProperty: "background-color, opacity, transform",
    transitionDuration: reduceMotion() ? 0 : duration,
    transitionTimingFunction: "ease-out" as const,
  };
}

function collapseSidebar() {
  if (!reduceMotion()) {
    LayoutAnimation.configureNext(LayoutAnimation.create(180, "easeOut", "opacity"));
  }
  toggleSidebar();
}

function tabIcon(tab: Tab): IconNode {
  if (tab.content.kind === "web") return Globe;
  if (tab.content.kind === "note") return FileText;
  if (tab.content.kind === "chat") return MessageSquare;
  switch (tab.content.page) {
    case "library": return Layers;
    case "settings": return Settings;
    case "downloads": return Download;
    case "recents": return History;
    case "splits": return SquareSplitHorizontal;
    case "lint": return ListChecks;
    case "graph": return Share2;
    case "chat-list": return MessageSquare;
    case "home": return BookOpen;
    default: return BookOpen;
  }
}

function isLibraryTab(tab: Tab): boolean {
  return tab.content.kind === "page" && tab.content.page === "library";
}

export function Sidebar() {
  const sp = computed(() => space());
  const state = computed(() => browserState());
  const active = computed(() => activeTab());
  const width = computed(() => sidebarWidth());
  const sidebarHovered = signal(false);
  let swipe: SwipeAccumulator = { x: 0, cooldownUntil: 0 };

  const handleSidebarWheel = (e: WheelEvent) => {
    const result = swipeStep(swipe, e, Date.now());
    swipe = result.acc;
    if (result.dir === 0) return;
    const spaces = state().spaces;
    const current = spaces.findIndex((item) => item.id === sp().id);
    switchSpaceByIndex(nextSpaceIndex(current, spaces.length, result.dir));
  };

  return (
    <View style={{ flexDirection: "row", flexShrink: 0 }}>
      <View
        testID="sidebar"
        class="flex-col"
        desktop={{ windowDrag: true }}
        onMouseEnter={() => sidebarHovered.set(true)}
        onMouseLeave={() => sidebarHovered.set(false)}
        onWheel={sidebarHovered() ? handleSidebarWheel : undefined}
        style={{
          ...spaceSidebarFill(sp().accent),
          ...sidebarMotion(200),
          width: width(),
          paddingTop: 0,
        }}
      >
        <View
          testID="sidebar-header"
          class="flex-row items-center gap-1"
          style={{ height: Math.max(44, titleBar().height + 4), paddingLeft: 76, paddingRight: 8, flexShrink: 0 }}
        >
          <SidebarPressable
            accessibilityLabel="Toggle sidebar"
            tooltip={tooltipBubble("Hide sidebar")}
            onPress={collapseSidebar}
            class="items-center justify-center"
            style={{ width: 28, height: 28, borderRadius: 6 }}
          >
            <Icon icon={SquareSplitHorizontal} size={15} tint={tokens()["browser-sidebar-foreground"]} />
          </SidebarPressable>
          <SpaceSwitchMenu />
        </View>

        <View class="flex-1" style={{ minHeight: 0 }}>
          <Scroll
            testID="sidebar-scroll"
            class="flex-1"
            contentClass="pb-3"
            scrollbar={{
              mode: "always",
              minThumbLength: 24,
              vertical: {
                accessibilityLabel: "Sidebar navigation scrollbar",
                class: "absolute inset-y-0 right-0 w-2 items-end p-1",
                thumbClass: "rounded-full",
                thumbStyle: { backgroundColor: tokens()["browser-sidebar-muted"], width: 4 },
              },
            }}
          >
            <View class="px-2 pt-1">
              <Each of={sp().tabs} key={(tab) => tab.id}>
                {(tab, index) => (
                  <View class="flex-row items-center gap-1" style={{ minWidth: 0 }}>
                    <View class="flex-1" style={{ minWidth: 0, overflow: "hidden" }}>
                      <SidebarNavRow
                        testID={`tab-${index()}`}
                        label={tabTitle(tab())}
                        detail={tab().archivedAt ? "archived" : undefined}
                        fill
                        icon={tabIcon(tab())}
                        selected={active()?.id === tab().id}
                        onPress={() => setActiveTab(tab().id)}
                      />
                    </View>
                    <If when={!isLibraryTab(tab())}>
                      <SidebarPressable
                        testID={`archive-tab-${index()}`}
                        accessibilityLabel={tab().archivedAt ? `Restore ${tabTitle(tab())}` : `Archive ${tabTitle(tab())}`}
                        tooltip={tooltipBubble(tab().archivedAt ? "Restore tab" : "Archive tab")}
                        onPress={() => (tab().archivedAt ? restoreTab(tab().id) : archiveTab(tab().id))}
                        class="items-center justify-center"
                        style={{ width: 24, height: 32, borderRadius: 6, flexShrink: 0 }}
                      >
                        <Icon icon={tab().archivedAt ? History : Download} size={12} tint={tokens()["browser-sidebar-muted"]} />
                      </SidebarPressable>
                      <SidebarPressable
                        testID={`close-tab-${index()}`}
                        accessibilityLabel={`Close ${tabTitle(tab())}`}
                        onPress={() => closeTab(tab().id)}
                        class="items-center justify-center"
                        style={{ width: 24, height: 32, borderRadius: 6 }}
                      >
                        <Icon icon={X} size={12} tint={tokens()["browser-sidebar-muted"]} />
                      </SidebarPressable>
                    </If>
                  </View>
                )}
              </Each>
            </View>
          </Scroll>
        </View>
      </View>

      <SidebarResizer />
      <SpaceRenameDialog />
    </View>
  );
}

function SpaceSwitchMenu() {
  const sp = computed(() => space());
  const state = computed(() => browserState());
  return (
    <Menu>
      <MenuTrigger>
        <View
          accessibilityLabel="Switch Space"
          role="button"
          class="flex-row items-center px-2"
          style={[
            sidebarMotion(),
            { height: 28, borderRadius: 8 },
          ]}
          hoverStyle={{ backgroundColor: tokens()["browser-sidebar-hover"] }}
          activeStyle={{ backgroundColor: tokens()["browser-sidebar-hover"], scale: reduceMotion() ? 1 : 0.97 }}
          expandedStyle={{ backgroundColor: tokens()["browser-sidebar-hover"] }}
          focusVisibleStyle={sidebarFocusRing()}
        >
          <Text style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 14, fontWeight: 600, numberOfLines: 1, maxWidth: 120 }}>
            {sp().name}
          </Text>
        </View>
      </MenuTrigger>
      <MenuContent minWidth={220}>
        <MenuRadioGroup value={sp().id} onValueChange={(id) => switchSpace(id)}>
          <Each of={state().spaces}>
            {(item) => (
              <MenuRadioItem accessibilityLabel={`Switch to ${item().name}`} value={item().id}>
                {item().name}
              </MenuRadioItem>
            )}
          </Each>
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuItem
          accessibilityLabel={`Rename ${sp().name}`}
          icon={Pencil}
          onSelect={() => {
            renameDraft.set(sp().name);
            renameOpen.set(true);
          }}
        >
          Rename this Space
        </MenuItem>
        <If when={state().spaces.length > 1}>
          <MenuItem accessibilityLabel={`Delete ${sp().name}`} icon={Trash2} destructive onSelect={() => deleteSpace(sp().id)}>
            Delete this Space
          </MenuItem>
        </If>
        <If when={state().spaces.length < MAX_SPACES}>
          <MenuItem accessibilityLabel="New Space" icon={Plus} onSelect={() => addSpace("")}>
            New Space
          </MenuItem>
        </If>
        <MenuSeparator />
        <MenuLabel inset style={{ fontSize: 12 }}>Spaces share sign-in state in v1</MenuLabel>
      </MenuContent>
    </Menu>
  );
}

function SpaceRenameDialog() {
  const sp = computed(() => space());
  return (
    <Dialog open={renameOpen()} onOpenChange={(open: boolean) => renameOpen.set(open)}>
      <DialogContent width={360}>
        <View class="gap-3 p-2">
          <Text style={{ color: tokens().foreground, fontSize: 14, fontWeight: 600 }}>Rename Space</Text>
          <Input
            autoFocus
            accessibilityLabel="Space name"
            value={renameDraft()}
            onValueChange={(v: string) => renameDraft.set(v)}
            onSubmit={(e: { text: string }) => {
              renameSpace(sp().id, e.text);
              renameOpen.set(false);
            }}
          />
          <View class="flex-row justify-end gap-2">
            <Button accessibilityLabel="Cancel rename" variant="secondary" onPress={() => renameOpen.set(false)}>
              Cancel
            </Button>
            <Button accessibilityLabel="Save name" onPress={() => { renameSpace(sp().id, renameDraft()); renameOpen.set(false); }}>
              Save
            </Button>
          </View>
        </View>
      </DialogContent>
    </Dialog>
  );
}

function SidebarPressable(props: PressableProps) {
  return (
    <Pressable
      {...props}
      scale={reduceMotion() ? 1 : props.scale ?? 0.97}
      style={[sidebarMotion(), props.style]}
      hoverStyle={[{ backgroundColor: tokens()["browser-sidebar-hover"] }, props.hoverStyle]}
      activeStyle={[
        { backgroundColor: tokens()["browser-sidebar-hover"], scale: reduceMotion() ? 1 : 0.97 },
        props.activeStyle,
      ]}
      focusVisibleStyle={[sidebarFocusRing(), props.focusVisibleStyle]}
      disabledStyle={[{ opacity: 0.45 }, props.disabledStyle]}
    />
  );
}

function SidebarNavRow(props: {
  label: string;
  accessibilityLabel?: string;
  detail?: string;
  icon: IconNode;
  selected?: boolean;
  fill?: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <SidebarPressable
      testID={props.testID}
      onPress={props.onPress}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityState={{ selected: !!props.selected }}
      class="flex-row items-center gap-2 px-2"
      style={{
        flex: props.fill ? 1 : undefined,
        minWidth: 0,
        minHeight: 32,
        borderRadius: 8,
        overflow: "hidden",
        backgroundColor: props.selected ? tokens()["browser-sidebar-selected"] : "transparent",
      }}
      hoverStyle={{
        backgroundColor: props.selected ? tokens()["browser-sidebar-selected"] : tokens()["browser-sidebar-hover"],
      }}
    >
      <View class="items-center justify-center" style={{ width: 16, height: 16 }}>
        <Icon
          icon={props.icon}
          size={15}
          tint={props.selected ? tokens()["browser-sidebar-selected-foreground"] : tokens()["browser-sidebar-foreground"]}
        />
      </View>
      <View class="flex-1 gap-1" style={{ minWidth: 0, overflow: "hidden" }}>
        <Text
          style={{
            color: props.selected ? tokens()["browser-sidebar-selected-foreground"] : tokens()["browser-sidebar-foreground"],
            fontSize: 14,
            minWidth: 0,
            width: "100%",
            flexShrink: 1,
            numberOfLines: 1,
            textOverflow: "ellipsis",
          }}
        >
          {props.label}
        </Text>
      </View>
      {props.detail ? (
        <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 12, flexShrink: 0 }}>{props.detail}</Text>
      ) : null}
    </SidebarPressable>
  );
}

function SidebarResizer() {
  let startWidth = 0;
  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      startWidth = sidebarWidth();
    },
    onPanResponderMove: (_event, gesture) => {
      sidebarWidth.set(Math.min(360, Math.max(200, Math.round(startWidth + gesture.dx))));
    },
  });
  return (
    <View
      testID="sidebar-resizer"
      accessibilityLabel="Resize sidebar"
      role="adjustable"
      {...responder.panHandlers}
      style={{ width: 12, marginLeft: -9, marginRight: -3, zIndex: 20, cursor: "col-resize", backgroundColor: "transparent" }}
    />
  );
}
