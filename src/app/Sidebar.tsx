// The full-height sidebar: traffic lights, the Space switcher, quick links, one tab list,
// recents, Splits, and Settings. A drag handle on its right edge resizes it
// between 200 and 360 px.
import { computed, LayoutAnimation, reduceMotion, Scroll, signal, Text, View, type WheelEvent } from "nsh";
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
  addPane,
  addSpace,
  addTab,
  deleteSpace,
  browserState,
  downloads,
  downloads as downloadList,
  captureError,
  lastCapture,
  navigate,
  renameSpace,
  setSpaceAccent,
  setThemeMode,
  themeMode,
  type ThemeMode,
  setActiveTab,
  sidebarWidth,
  space,
  switchSpace,
  switchSpaceByIndex,
  toggleSidebar,
} from "./store";
import { domainOf, MAX_SPACES, MAX_WEBVIEWS_PER_SPLIT, tabKind, tabTitle } from "./model";
import { captureToVault } from "../wiki/vaultStore";
import { paletteOpen } from "./CommandPalette";
import { sidebarFill, tokens } from "../ui/tokens";
import { BookOpen, ChevronDown, Download, FileText, Globe, History, ListChecks, MessageSquare, Pencil, Plus, Search, Settings, Share2, SquareSplitHorizontal, Trash2, X } from "../ui/icons";
import { addChatTab, addKindPane, addNoteTab, closeTab, startNewChat, setSplitTheme, renameSplit, saveSplit, openSplit, deleteSplit, archiveTab, restoreTab, autoArchiveTabs, gatherContextChips } from "./store";
import { createPage, loadNote, loadWikiPage, wikiPages, notes, lintItems, runLint, sources, showSource } from "../wiki/vaultStore";
import { wikiTab } from "../wiki/WikiPane";
import { openSettings } from "./SettingsDialog";
import { nextSpaceIndex, swipeStep, type SwipeAccumulator } from "./sidebarGesture";

const renameOpen = signal(false);
export const splitRenameOpen = signal(false);
export const splitRenameDraft = signal("");
const renameDraft = signal("");

const COLOR_OPTIONS = [
  { token: "chart-1", name: "Blue" },
  { token: "chart-2", name: "Rose" },
  { token: "chart-4", name: "Violet" },
  { token: "success", name: "Green" },
] as const;

function canonicalColorToken(current: string | null): string | null {
  if (current === null) return null;
  if (current === "browser-add" || current === "primary" || current === "info") return "chart-1";
  return COLOR_OPTIONS.some((option) => option.token === current) ? current : "chart-1";
}

function colorSelected(current: string | null, token: string): boolean {
  return canonicalColorToken(current) === token;
}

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

function wrappableFileName(name: string): string {
  return name.match(/.{1,22}/g)?.join("\n") ?? name;
}

function collapseSidebar() {
  if (!reduceMotion()) {
    LayoutAnimation.configureNext(LayoutAnimation.create(180, "easeOut", "opacity"));
  }
  toggleSidebar();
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
          ...sidebarFill(),
          ...sidebarMotion(200),
          transitionProperty: "background-color",
          width: width(),
          paddingTop: Math.max(0, titleBar().height - 8),
        }}
      >
        <View
          testID="sidebar-header"
          class="flex-row items-center gap-2 px-3"
          style={{ height: 36, borderBottomWidth: 1, borderBottomColor: tokens().border }}
        >
          <Text style={{ color: tokens()["browser-sidebar-foreground"], fontSize: 14, fontWeight: 600 }}>ArcNote</Text>
          <View class="flex-1" />
          <SidebarPressable
            accessibilityLabel="Toggle sidebar"
            tooltip={tooltipBubble("Hide sidebar")}
            onPress={collapseSidebar}
            class="items-center justify-center"
            style={{ width: 28, height: 28, borderRadius: 6 }}
          >
            <Icon icon={SquareSplitHorizontal} size={15} tint={tokens()["browser-sidebar-foreground"]} />
          </SidebarPressable>
        </View>

        <View class="flex-1" style={{ minHeight: 0 }}>
          <Scroll
            testID="sidebar-scroll"
            class="flex-1"
            contentClass="pb-4"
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
            <SpaceSwitchMenu />

            {/* Quick links */}
            <View class="flex-row gap-2 px-3 pt-3">
              <QuickLink testID="quick-link-search" icon={Search} label="Search" onPress={() => paletteOpen.set(true)} />
              <QuickLink icon={Globe} label="Open new tab" onPress={() => addTab()} />
              <QuickLink icon={SquareSplitHorizontal} label="New Split" tooltip="Add a pane to this Split" onPress={() => addPane()} />
              <QuickLink icon={FileText} label="Capture" tooltip="Capture current page" onPress={() => void captureToVault()} />
            </View>

            <View class="px-2">
              <SidebarSectionLabel label="Tabs" />
              <View class="flex-row gap-1 px-2 pb-1">
                <SidebarPressable
                  accessibilityLabel="Auto-archive old tabs"
                  onPress={() => autoArchiveTabs(14)}
                  class="px-2"
                  style={{ minHeight: 28, borderRadius: 6, backgroundColor: tokens()["browser-sidebar-selected"], justifyContent: "center" }}
                >
                  <Text testID="auto-archive-label" style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 12 }}>Auto-archive</Text>
                </SidebarPressable>
              </View>
              <Each of={sp().tabs} key={(tab) => tab.id}>
                {(tab, index) => (
                  <View class="flex-row items-center gap-1">
                    <View class="flex-1" style={{ minWidth: 0 }}>
                      <SidebarNavRow
                        testID={`tab-${index()}`}
                        label={tabTitle(tab())}
                        detail={tab().archivedAt ? "archived" : tab().pinned ? "pinned" : undefined}
                        fill
                        icon={tabKind(tab()) === "web" ? Globe : tabKind(tab()) === "note" ? FileText : MessageSquare}
                        selected={active()?.id === tab().id}
                        onPress={() => setActiveTab(tab().id)}
                      />
                    </View>
                    <SidebarPressable
                      accessibilityLabel={tab().archivedAt ? `Restore ${tabTitle(tab())}` : `Archive ${tabTitle(tab())}`}
                      tooltip={tooltipBubble(tab().archivedAt ? "Restore tab" : "Archive tab")}
                      onPress={() => tab().archivedAt ? restoreTab(tab().id) : archiveTab(tab().id)}
                      class="items-center justify-center"
                      style={{ width: 24, height: 28, borderRadius: 6, flexShrink: 0 }}
                    >
                      <Icon icon={tab().archivedAt ? History : Download} size={12} tint={tokens()["browser-sidebar-muted"]} />
                    </SidebarPressable>
                    <SidebarPressable
                      testID={`close-tab-${index()}`}
                      accessibilityLabel={`Close ${tabTitle(tab())}`}
                      onPress={() => closeTab(tab().id)}
                      class="items-center justify-center"
                      style={{ width: 24, height: 28, borderRadius: 6 }}
                    >
                      <Icon icon={X} size={12} tint={tokens()["browser-sidebar-muted"]} />
                    </SidebarPressable>
                  </View>
                )}
              </Each>
              <If when={state().history.length > 0}>
                <SidebarSectionLabel label="Recents" />
                <Each of={state().history.slice(0, 4)}>
                  {(h) => (
                    <SidebarNavRow
                      label={h().title || domainOf(h().url)}
                      icon={History}
                      onPress={() => navigate(h().url)}
                    />
                  )}
                </Each>
              </If>

              <SidebarSectionLabel label="Splits" />
              <SidebarCurrentSplit name={sp().split.name} />
              <View class="flex-row gap-1 px-2 pb-1">
                <SidebarPressable
                  accessibilityLabel="Save Split"
                  onPress={() => saveSplit(sp().split.name)}
                  class="px-2"
                  style={{ minHeight: 28, borderRadius: 6, backgroundColor: tokens()["browser-sidebar-selected"], justifyContent: "center" }}
                >
                  <Text style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 12 }}>Save Split</Text>
                </SidebarPressable>
                <SidebarPressable
                  accessibilityLabel="Gather Split context"
                  onPress={() => {
                    const t = active();
                    const title = tabTitle(t);
                    const url = t.content.kind === "web" ? t.content.url : "";
                    gatherContextChips(url && title ? [title] : [], url, title);
                  }}
                  class="px-2"
                  style={{ minHeight: 28, borderRadius: 6, backgroundColor: tokens()["browser-sidebar-selected"], justifyContent: "center" }}
                >
                  <Text style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 12 }}>Gather context</Text>
                </SidebarPressable>
              </View>
              <Each of={sp().savedSplits}>
                {(saved) => (
                  <View class="flex-row items-center gap-1 px-2">
                    <View class="flex-1">
                      <SidebarNavRow
                        label={`Saved Split ${saved().name}`}
                        detail={`${saved().panes.length} ${saved().panes.length === 1 ? "pane" : "panes"}`}
                        icon={SquareSplitHorizontal}
                        onPress={() => openSplit(saved().id)}
                      />
                    </View>
                    <SidebarPressable
                      accessibilityLabel={`Delete Split ${saved().name}`}
                      onPress={() => deleteSplit(saved().id)}
                      class="items-center justify-center"
                      style={{ width: 24, height: 28, borderRadius: 6 }}
                    >
                      <Icon icon={X} size={12} tint={tokens()["browser-sidebar-muted"]} />
                    </SidebarPressable>
                  </View>
                )}
              </Each>
              <View class="flex-row px-2 pb-1">
                <SidebarPressable
                  accessibilityLabel="Rename Split"
                  onPress={() => { splitRenameDraft.set(sp().split.name); splitRenameOpen.set(true); }}
                  class="px-2"
                  style={{ minHeight: 28, borderRadius: 6, backgroundColor: tokens()["browser-sidebar-selected"], justifyContent: "center" }}
                >
                  <Text style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 12 }}>Rename Split</Text>
                </SidebarPressable>
              </View>
              <View class="flex-row gap-2 px-2 pb-1">
                <Each of={COLOR_OPTIONS}>
                  {(option) => (
                    <ColorSwatch
                      label={`Split theme ${option().name}`}
                      token={option().token}
                      selected={colorSelected(sp().split.theme, option().token)}
                      onPress={() => setSplitTheme(colorSelected(sp().split.theme, option().token) ? null : option().token)}
                    />
                  )}
                </Each>
              </View>

              <SidebarSectionLabel label="Wiki" />
              <SidebarNavRow label="Index" icon={BookOpen} onPress={() => { wikiTab.set("index"); addKindPane("wiki"); }} />
              <SidebarNavRow label="Sources" icon={FileText} detail={String(sources().length)} onPress={() => addKindPane("sources")} />
              <SidebarNavRow label="Lint" icon={ListChecks} detail={String(lintItems().length)} onPress={() => { runLint(); addKindPane("lint"); }} />
              <SidebarNavRow label="Graph" icon={Share2} onPress={() => addKindPane("graph")} />
              <Each of={wikiPages().slice(0, 6)}>
                {(p, index) => (
                  <SidebarNavRow
                    testID={`wiki-row-${index()}`}
                    label={p().title}
                    icon={BookOpen}
                    onPress={() => { wikiTab.set("page"); loadWikiPage(p().path); addKindPane("wiki"); }}
                  />
                )}
              </Each>

              <SidebarSectionLabel label="Notes" />
              <SidebarNavRow label="New note" icon={Plus} onPress={() => { const path = createPage("note", "New note", "# New note"); if (path) { loadNote(path); addNoteTab(path, "New note"); } }} />
              <Each of={notes()}>
                {(n, index) => (
                  <SidebarNavRow testID={`note-row-${index()}`} label={n().title} icon={FileText} onPress={() => { loadNote(n().path); addNoteTab(n().path, n().title); }} />
                )}
              </Each>

              <SidebarSectionLabel label="Chat" />
              <SidebarNavRow label="New chat" icon={MessageSquare} onPress={() => { const id = startNewChat("New chat"); addChatTab(id, "New chat"); }} />
              <Each of={sp().chatThreads.slice(-5).reverse()}>
                {(t, index) => (
                  <SidebarNavRow testID={`chat-row-${index()}`} label={t().title} detail={String(t().messages.length)} icon={MessageSquare} onPress={() => addChatTab(t().id, t().title)} />
                )}
              </Each>

              <If when={captureError() !== ""}>
                <Text class="px-2 py-1" style={{ color: tokens().destructive, fontSize: 12 }}>
                  {`Capture failed: ${captureError()}`}
                </Text>
              </If>
              <If when={lastCapture() != null}>
                <SidebarSectionLabel label="Captured" />
                <SidebarNavRow
                  testID="captured-source"
                  label={lastCapture()?.title ?? ""}
                  accessibilityLabel={`Show captured source ${lastCapture()?.title ?? ""}, ${lastCapture()?.path?.split("/").pop() ?? ""}`}
                  detail={lastCapture()?.path?.split("/").pop()}
                  detailMultiline
                  icon={FileText}
                  onPress={() => showSource(lastCapture()?.path ?? "")}
                />
              </If>

              <If when={downloadList().length > 0}>
                <SidebarSectionLabel label="Downloads" />
                <Each of={downloads().slice(0, 3)}>
                  {(d) => (
                    <SidebarNavRow label={d().filename} detail={d().state} icon={Download} onPress={() => {}} />
                  )}
                </Each>
              </If>

              {/* Space accent */}
              <SidebarSectionLabel label="Space accent" />
              <View class="flex-row gap-2 px-2 py-1">
                <Each of={COLOR_OPTIONS}>
                  {(option) => (
                    <ColorSwatch
                      label={`Accent ${option().name}`}
                      token={option().token}
                      selected={colorSelected(sp().accent, option().token)}
                      onPress={() => setSpaceAccent(option().token, sp().intensity)}
                    />
                  )}
                </Each>
              </View>
            </View>
          </Scroll>
        </View>

        <View
          testID="sidebar-footer"
          style={{ ...sidebarFill(), borderTopWidth: 1, borderTopColor: tokens().border }}
        >
          <Text class="px-3 pb-1 pt-2" style={{ color: tokens()["browser-sidebar-muted"], fontSize: 12 }}>
            {`${sp().split.panes.length} of ${MAX_WEBVIEWS_PER_SPLIT} panes`}
          </Text>
          <ThemeSwitch />
          <View class="flex-row items-center gap-2 px-3" style={{ height: 44 }}>
            <SidebarNavRow label="Settings" icon={Settings} fill onPress={() => openSettings()} />
          </View>
        </View>
      </View>

      <SidebarResizer />
      <SpaceRenameDialog />
      <SplitRenameDialog />
    </View>
  );
}

function SpaceSwitchMenu() {
  const sp = computed(() => space());
  const state = computed(() => browserState());
  return (
    <View class="px-2 pt-1">
      <Menu>
        <MenuTrigger>
          <View
            accessibilityLabel="Switch Space"
            role="button"
            class="flex-row items-center gap-2 px-2"
            style={[
              sidebarMotion(),
              { height: 36, borderRadius: 10, backgroundColor: tokens()["browser-sidebar-selected"] },
            ]}
            hoverStyle={{ backgroundColor: tokens()["browser-sidebar-hover"] }}
            activeStyle={{ backgroundColor: tokens()["browser-sidebar-hover"], scale: reduceMotion() ? 1 : 0.97 }}
            expandedStyle={{ backgroundColor: tokens()["browser-sidebar-hover"] }}
            focusVisibleStyle={sidebarFocusRing()}
          >
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                backgroundColor: tokens()[canonicalColorToken(sp().accent) ?? "chart-1"],
              }}
            />
            <Text class="flex-1" style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 14, fontWeight: 600, numberOfLines: 1 }}>
              {sp().name}
            </Text>
            <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 12 }}>
              {`${sp().tabs.length} ${sp().tabs.length === 1 ? "tab" : "tabs"}`}
            </Text>
            <Icon icon={ChevronDown} size={13} tint={tokens()["browser-sidebar-muted"]} />
          </View>
        </MenuTrigger>
        <MenuContent minWidth={220}>
          <MenuRadioGroup value={sp().id} onValueChange={(id) => switchSpace(id)}>
            <Each of={state().spaces}>
              {(item) => (
                <MenuRadioItem
                  accessibilityLabel={`Switch to ${item().name}`}
                  value={item().id}
                >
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
            <MenuItem
              accessibilityLabel={`Delete ${sp().name}`}
              icon={Trash2}
              destructive
              onSelect={() => deleteSpace(sp().id)}
            >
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
    </View>
  );
}

function ThemeSwitch() {
  const options: Array<[ThemeMode, string]> = [
    ["system", "System"],
    ["light", "Light"],
    ["dark", "Dark"],
  ];
  return (
    <View class="flex-row items-center gap-1 px-2" style={{ height: 34 }}>
      <Text
        class="flex-1"
        style={{ color: tokens()["browser-sidebar-muted"], fontSize: 12, fontWeight: 600, letterSpacing: 0.4, minWidth: 0, numberOfLines: 1 }}
      >
        THEME
      </Text>
      <Each of={options}>
        {(opt) => (
          <SidebarPressable
            accessibilityLabel={`Theme ${opt()[1]}`}
            accessibilityState={{ selected: themeMode() === opt()[0] }}
            onPress={() => setThemeMode(opt()[0])}
            class="items-center justify-center px-1"
            style={{
              height: 24,
              borderRadius: 6,
              backgroundColor: themeMode() === opt()[0] ? tokens()["browser-sidebar-selected"] : "transparent",
            }}
          >
            <Text style={{ color: tokens()["browser-sidebar-foreground"], fontSize: 12 }}>
              {opt()[1]}
            </Text>
          </SidebarPressable>
        )}
      </Each>
    </View>
  );
}

function SplitRenameDialog() {
  return (
    <Dialog open={splitRenameOpen()} onOpenChange={(open: boolean) => splitRenameOpen.set(open)}>
      <DialogContent width={360}>
        <View class="gap-3 p-2">
          <Text style={{ color: tokens().foreground, fontSize: 14, fontWeight: 600 }}>Rename Split</Text>
          <Input autoFocus accessibilityLabel="Split name" value={splitRenameDraft()} onValueChange={(v: string) => splitRenameDraft.set(v)} onSubmit={(e: { text: string }) => { renameSplit(e.text); splitRenameOpen.set(false); }} />
          <View class="flex-row justify-end gap-2">
            <Button accessibilityLabel="Cancel split rename" variant="secondary" onPress={() => splitRenameOpen.set(false)}>
              Cancel
            </Button>
            <Button accessibilityLabel="Save split name" onPress={() => { renameSplit(splitRenameDraft()); splitRenameOpen.set(false); }}>
              Save
            </Button>
          </View>
        </View>
      </DialogContent>
    </Dialog>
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
  detailMultiline?: boolean;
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
      <View class="flex-1 gap-1" style={{ minWidth: 0 }}>
        <Text
          style={{
            color: props.selected ? tokens()["browser-sidebar-selected-foreground"] : tokens()["browser-sidebar-foreground"],
            fontSize: 14,
            minWidth: 0,
            numberOfLines: 1,
            textOverflow: "ellipsis",
          }}
        >
          {props.label}
        </Text>
        {props.detailMultiline && props.detail ? (
          <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 12, numberOfLines: 0, width: "100%", flexShrink: 1 }}>{wrappableFileName(props.detail)}</Text>
        ) : null}
      </View>
      {!props.detailMultiline && props.detail ? (
        <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 12, fontVariant: ["tabular-nums"], flexShrink: 0 }}>{props.detail}</Text>
      ) : null}
    </SidebarPressable>
  );
}

function SidebarSectionLabel(props: { label: string }) {
  return (
    <Text
      role="header"
      class="px-2 pt-3 pb-1"
      style={{ color: tokens()["browser-sidebar-muted"], fontSize: 12, fontWeight: 600, letterSpacing: 0.4 }}
    >
      {props.label.toUpperCase()}
    </Text>
  );
}

function SidebarCurrentSplit(props: { name: string }) {
  return (
    <View
      testID="current-split"
      role="text"
      accessibilityLabel={`Current Split ${props.name}`}
      class="flex-row items-center gap-2 px-2"
      style={{ minHeight: 32 }}
    >
      <View class="items-center justify-center" style={{ width: 16, height: 16 }}>
        <Icon icon={SquareSplitHorizontal} size={15} tint={tokens()["browser-sidebar-foreground"]} />
      </View>
      <Text class="flex-1" style={{ color: tokens()["browser-sidebar-foreground"], fontSize: 14, numberOfLines: 1 }}>
        {props.name}
      </Text>
    </View>
  );
}

function ColorSwatch(props: { label: string; token: string; selected: boolean; onPress: () => void }) {
  return (
    <SidebarPressable
      accessibilityLabel={props.label}
      accessibilityState={{ selected: props.selected }}
      tooltip={tooltipBubble(props.label)}
      onPress={props.onPress}
      class="items-center justify-center"
      style={{
        width: 24,
        height: 24,
        borderRadius: 999,
        backgroundColor: tokens()[props.token],
        borderWidth: props.selected ? 2 : 1,
        borderColor: props.selected ? tokens()["browser-sidebar-selected-foreground"] : tokens().border,
      }}
      hoverStyle={{ backgroundColor: tokens()[props.token], opacity: 0.8 }}
      activeStyle={{ backgroundColor: tokens()[props.token], scale: reduceMotion() ? 1 : 0.95 }}
    />
  );
}

function QuickLink(props: { icon: IconNode; label: string; onPress: () => void; testID?: string; tooltip?: string }) {
  return (
    <SidebarPressable
      testID={props.testID}
      accessibilityLabel={props.label}
      tooltip={tooltipBubble(props.tooltip ?? props.label)}
      onPress={props.onPress}
      class="items-center justify-center"
      style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: tokens()["browser-sidebar-selected"] }}
    >
      <Icon icon={props.icon} size={17} tint={tokens()["browser-sidebar-foreground"]} />
    </SidebarPressable>
  );
}

function SidebarResizer() {
  let startX = 0;
  let startWidth = 0;
  return (
    <View
      testID="sidebar-resizer"
      accessibilityLabel="Resize sidebar"
      role="adjustable"
      onTouchStart={(e) => {
        startX = e.pageX;
        startWidth = sidebarWidth();
      }}
      onTouchMove={(e) => {
        const dx = e.pageX - startX;
        sidebarWidth.set(Math.min(360, Math.max(200, Math.round(startWidth + dx))));
      }}
      style={{ width: 6, marginLeft: -3, marginRight: -3, zIndex: 20, cursor: "col-resize", backgroundColor: "transparent" }}
    />
  );
}
