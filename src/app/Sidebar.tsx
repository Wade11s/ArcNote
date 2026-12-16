// The full-height sidebar: traffic lights at the top, the Space switcher, quick links, recents,
// tab groups, Splits, and Settings at the bottom. A drag handle on its right edge resizes it
// between 200 and 360 px.
import { computed, Scroll, signal, Text, View, type WheelEvent } from "nsh";
import { Dialog, DialogContent, Icon, Input, Pressable } from "shadcn-nsh";
import { titleBar } from "nsh/desktop";

import {
  activeTab,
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
  pane,
  setSpaceAccent,
  setThemeMode,
  themeMode,
  type ThemeMode,
  setActiveTab,
  sidebarWidth,
  space,
  switchSpace,
  switchSpaceByIndex,
  tabs,
  toggleSidebar,
} from "./store";
import { domainOf, MAX_SPACES, MAX_WEBVIEWS_PER_SPLIT } from "./model";
import { captureToVault } from "../wiki/vaultStore";
import { paletteOpen } from "./CommandPalette";
import { SidebarLabel, SidebarRow } from "../ui/primitives";
import { sidebarFill, tokens } from "../ui/tokens";
import { BookOpen, Check, ChevronDown, Download, FileText, Globe, History, ListChecks, MessageSquare, Pencil, Plus, Search, Settings, Share2, SquareSplitHorizontal, Trash2 } from "../ui/icons";
import { addKindPane, openChatThread, startNewChat, setSplitTheme, renameSplit, saveSplit, openSplit, deleteSplit, addTabGroup, toggleTabGroup, archiveTab, restoreTab, autoArchiveTabs, gatherContextChips, cycleTabGroup } from "./store";
import { createPage, loadNote, loadWikiPage, wikiPages, notes, lintItems, runLint, sources } from "../wiki/vaultStore";
import { wikiTab } from "../wiki/WikiPane";
import { openSettings } from "./SettingsDialog";
import { nextSpaceIndex, swipeStep, type SwipeAccumulator } from "./sidebarGesture";

const spaceMenu = signal(false);
const renameOpen = signal(false);
export const peekTabId = signal<string | null>(null);
export const splitRenameOpen = signal(false);
export const splitRenameDraft = signal("");
const renameDraft = signal("");

export function Sidebar() {
  const sp = computed(() => space());
  const state = computed(() => browserState());
  const active = computed(() => activeTab());
  const paneInfo = computed(() => pane());
  const width = computed(() => sidebarWidth());
  const recentTabs = computed(() => tabs().slice(0, 6));
  const peekTab = computed(() => sp().tabs.find((t) => t.id === peekTabId()) ?? null);
  const sidebarHovered = signal(false);
  let swipe: SwipeAccumulator = { x: 0, y: 0, lastTs: 0, cooldownUntil: 0 };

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
        style={{ ...sidebarFill(), width: width(), paddingTop: Math.max(0, titleBar().height - 8) }}
      >
        <View class="flex-row items-center gap-2 px-3" style={{ height: 36 }}>
          <Text style={{ color: tokens()["browser-sidebar-foreground"], fontSize: 14, fontWeight: 600 }}>ArcNote</Text>
          <View class="flex-1" />
          <Pressable
            accessibilityLabel="Toggle sidebar"
            onPress={() => toggleSidebar()}
            class="items-center justify-center"
            style={{ width: 26, height: 26, borderRadius: 6 }}
          >
            <Icon icon={SquareSplitHorizontal} size={15} tint={tokens()["browser-sidebar-foreground"]} />
          </Pressable>
        </View>

        <View class="flex-1" style={{ minHeight: 0 }}>
          <Scroll class="flex-1" contentClass="pb-4">
            {/* Space switcher */}
            <View class="px-2 pt-1">
              <Pressable
                accessibilityLabel="Switch Space"
                onPress={() => spaceMenu.update((v) => !v)}
                class="flex-row items-center gap-2 px-2"
                style={{ height: 36, borderRadius: 10, backgroundColor: tokens()["browser-sidebar-selected"] }}
              >
                <View style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: tokens()["browser-add"] }} />
                <Text class="flex-1" style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 14, fontWeight: 600, numberOfLines: 1 }}>
                  {sp().name}
                </Text>
                <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 11 }}>
                  {`${sp().tabs.length} ${sp().tabs.length === 1 ? "tab" : "tabs"}`}
                </Text>
                <Icon icon={ChevronDown} size={13} tint={tokens()["browser-sidebar-muted"]} />
              </Pressable>
              <If when={spaceMenu()}>
                <View
                  style={{
                    marginTop: 4,
                    backgroundColor: tokens().popover,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: tokens().border,
                    padding: 4,
                    gap: 2,
                  }}
                >
                  <Each of={state().spaces}>
                    {(item) => (
                      <Pressable
                        accessibilityLabel={`Switch to ${item().name}`}
                        onPress={() => { switchSpace(item().id); spaceMenu.set(false); }}
                        class="flex-row items-center gap-2 px-2"
                        style={{ height: 30, borderRadius: 6 }}
                      >
                        <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 13 }}>{item().name}</Text>
                        <If when={item().id === sp().id}>
                          <Icon icon={Check} size={12} tint={tokens().foreground} />
                        </If>
                      </Pressable>
                    )}
                  </Each>
                  <Pressable
                    accessibilityLabel={`Rename ${sp().name}`}
                    onPress={() => {
                      renameDraft.set(sp().name);
                      renameOpen.set(true);
                      spaceMenu.set(false);
                    }}
                    class="flex-row items-center gap-2 px-2"
                    style={{ height: 30, borderRadius: 6 }}
                  >
                    <Icon icon={Pencil} size={12} tint={tokens()["muted-foreground"]} />
                    <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Rename this Space</Text>
                  </Pressable>
                  <If when={state().spaces.length > 1}>
                    <Pressable
                      accessibilityLabel={`Delete ${sp().name}`}
                      onPress={() => { deleteSpace(sp().id); spaceMenu.set(false); }}
                      class="flex-row items-center gap-2 px-2"
                      style={{ height: 30, borderRadius: 6 }}
                    >
                      <Icon icon={Trash2} size={12} tint={tokens()["muted-foreground"]} />
                      <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Delete this Space</Text>
                    </Pressable>
                  </If>
                  <Text class="px-2 pt-1" style={{ color: tokens()["browser-sidebar-muted"], fontSize: 10 }}>
                    Spaces share sign-in state in v1
                  </Text>
                  <If when={state().spaces.length < MAX_SPACES}>
                    <Pressable
                      accessibilityLabel="New Space"
                      onPress={() => { addSpace(""); spaceMenu.set(false); }}
                      class="flex-row items-center gap-2 px-2"
                      style={{ height: 30, borderRadius: 6 }}
                    >
                      <Icon icon={Plus} size={12} tint={tokens()["muted-foreground"]} />
                      <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>New Space</Text>
                    </Pressable>
                  </If>
                </View>
              </If>
            </View>

            {/* Quick links */}
            <View class="flex-row gap-2 px-3 pt-3">
              <QuickLink icon={Search} label="Search" onPress={() => paletteOpen.set(true)} />
              <QuickLink icon={Globe} label="New tab" onPress={() => addTab()} />
              <QuickLink icon={SquareSplitHorizontal} label="New Split" onPress={() => addTab()} />
              <QuickLink icon={FileText} label="Capture" onPress={() => void captureToVault()} />
            </View>

            <View class="px-2">
              <SidebarLabel label="Pinned" />
              <Each of={sp().tabs.filter((t) => t.pinned)}>
                {(tab) => (
                  <SidebarRow
                    label={tab().title || domainOf(tab().url)}
                    icon={Globe}
                    selected={active()?.id === tab().id}
                    onPress={() => setActiveTab(tab().id)}
                  />
                )}
              </Each>
              <If when={sp().tabs.every((t) => !t.pinned)}>
                <Text class="px-2" style={{ color: tokens()["browser-sidebar-muted"], fontSize: 11 }}>No pinned tabs</Text>
              </If>

              <SidebarLabel label="Recents" />
              <Each of={recentTabs()}>
                {(tab) => (
                  <SidebarRow
                    label={tab().title || domainOf(tab().url)}
                    detail={tab().id === active()?.id ? "now" : undefined}
                    selected={active()?.id === tab().id}
                    onPress={() => setActiveTab(tab().id)}
                  />
                )}
              </Each>
              <If when={state().history.length > 0}>
                <Each of={state().history.slice(0, 4)}>
                  {(h) => (
                    <SidebarRow
                      label={h().title || domainOf(h().url)}
                      icon={History}
                      onPress={() => navigate(h().url)}
                    />
                  )}
                </Each>
              </If>

              <SidebarLabel label="Tab groups" />
              <View class="flex-row gap-1 px-2 pb-1">
                <Pressable accessibilityLabel="New tab group" onPress={() => addTabGroup(`Group ${sp().tabGroups.length + 1}`)} class="px-2" style={{ height: 22, borderRadius: 6, backgroundColor: tokens()["browser-sidebar-selected"], justifyContent: "center" }}>
                  <Text style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 10 }}>New group</Text>
                </Pressable>
                <Pressable accessibilityLabel="Auto-archive old tabs" onPress={() => autoArchiveTabs(14)} class="px-2" style={{ height: 22, borderRadius: 6, backgroundColor: tokens()["browser-sidebar-selected"], justifyContent: "center" }}>
                  <Text style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 10 }}>Auto-archive</Text>
                </Pressable>
              </View>
              <SidebarRow
                label={`${sp().name} tabs`}
                detail={String(sp().tabs.filter((t) => !t.archivedAt).length)}
                icon={FileText}
                onPress={() => setActiveTab(sp().tabs[0]?.id ?? "")}
              />
              <Each of={sp().tabs.filter((t) => !t.archivedAt)}>
                {(tab, index) => (
                  <View class="flex-row items-center gap-1 px-2">
                    <Pressable
                      testID={`peek-tab-${index()}`}
                      accessibilityLabel={`Peek ${tab().title || domainOf(tab().url)}`}
                      onPress={() => peekTabId.set(tab().id)}
                      class="flex-1 px-2"
                      style={{ height: 26, borderRadius: 6, backgroundColor: tokens()["browser-sidebar-selected"], justifyContent: "center" }}
                    >
                      <Text style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 11, numberOfLines: 1 }}>{tab().title || domainOf(tab().url)}</Text>
                    </Pressable>
                    <Pressable accessibilityLabel={`Archive ${tab().title || domainOf(tab().url)}`} onPress={() => archiveTab(tab().id)} class="px-1" style={{ height: 22, borderRadius: 6, justifyContent: "center" }}>
                      <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 10 }}>archive</Text>
                    </Pressable>
                  </View>
                )}
              </Each>
              <Each of={sp().tabGroups.filter((g) => g.parentId == null)}>
                {(g) => (
                  <View class="gap-1 px-2 pt-1">
                    <Pressable accessibilityLabel={`Toggle group ${g().name}`} onPress={() => toggleTabGroup(g().id)} class="flex-row items-center gap-1 px-2" style={{ height: 24, borderRadius: 6, backgroundColor: tokens()["browser-sidebar-hover"] }}>
                      <Text class="flex-1" style={{ color: tokens()["browser-sidebar-foreground"], fontSize: 11, fontWeight: 600 }}>{`${g().collapsed ? "▸" : "▾"} ${g().name}`}</Text>
                      <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 10 }}>{String(sp().tabs.filter((t) => t.groupId === g().id).length)}</Text>
                    </Pressable>
                    <If when={!g().collapsed}>
                      <Each of={sp().tabs.filter((t) => t.groupId === g().id)}>
                        {(tab) => (
                          <View class="flex-row items-center gap-1">
                            <View class="flex-1">
                              <SidebarRow label={tab().title || domainOf(tab().url)} detail={tab().archivedAt ? "archived" : undefined} onPress={() => setActiveTab(tab().id)} />
                            </View>
                            <Pressable accessibilityLabel={`Move tab to next group ${tab().title || domainOf(tab().url)}`} onPress={() => cycleTabGroup(tab().id)} class="px-1" style={{ height: 22, borderRadius: 6, justifyContent: "center" }}>
                              <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 10 }}>group</Text>
                            </Pressable>
                          </View>
                        )}
                      </Each>
                      <Pressable accessibilityLabel={`Add subgroup under ${g().name}`} onPress={() => addTabGroup(`${g().name} child`, g().id)} class="px-2" style={{ height: 20, justifyContent: "center" }}>
                        <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 10 }}>+ Subgroup</Text>
                      </Pressable>
                      <Each of={sp().tabGroups.filter((child) => child.parentId === g().id)}>
                        {(child) => (
                          <View class="gap-1" style={{ paddingLeft: 12 }}>
                            <Pressable accessibilityLabel={`Toggle group ${child().name}`} onPress={() => toggleTabGroup(child().id)} class="flex-row items-center gap-1 px-2" style={{ height: 22, borderRadius: 6, backgroundColor: tokens()["browser-sidebar-selected"] }}>
                              <Text class="flex-1" style={{ color: tokens()["browser-sidebar-foreground"], fontSize: 10, fontWeight: 600 }}>{`${child().collapsed ? "▸" : "▾"} ${child().name}`}</Text>
                              <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 10 }}>{String(sp().tabs.filter((t) => t.groupId === child().id).length)}</Text>
                            </Pressable>
                            <If when={!child().collapsed}>
                              <Each of={sp().tabs.filter((t) => t.groupId === child().id)}>
                                {(tab) => (
                                  <View class="flex-row items-center gap-1">
                                    <View class="flex-1">
                                      <SidebarRow label={tab().title || domainOf(tab().url)} onPress={() => setActiveTab(tab().id)} />
                                    </View>
                                    <Pressable accessibilityLabel={`Move tab to next group ${tab().title || domainOf(tab().url)}`} onPress={() => cycleTabGroup(tab().id)} class="px-1" style={{ height: 22, borderRadius: 6, justifyContent: "center" }}>
                                      <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 10 }}>group</Text>
                                    </Pressable>
                                  </View>
                                )}
                              </Each>
                            </If>
                          </View>
                        )}
                      </Each>
                    </If>
                  </View>
                )}
              </Each>
              <Each of={sp().tabs.filter((t) => t.archivedAt && t.groupId == null)}>
                {(tab) => (
                  <View class="flex-row items-center gap-1 px-2">
                    <Text class="flex-1" style={{ color: tokens()["browser-sidebar-muted"], fontSize: 11, numberOfLines: 1 }}>{`Archived: ${tab().title || domainOf(tab().url)}`}</Text>
                    <Pressable accessibilityLabel={`Restore ${tab().title || domainOf(tab().url)}`} onPress={() => restoreTab(tab().id)} class="px-1" style={{ height: 22, borderRadius: 6, justifyContent: "center" }}>
                      <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 10 }}>restore</Text>
                    </Pressable>
                  </View>
                )}
              </Each>

              <SidebarLabel label="Splits" />
              <SidebarRow
                label={sp().split.name}
                detail={`${sp().split.panes.length}/${MAX_WEBVIEWS_PER_SPLIT}`}
                icon={SquareSplitHorizontal}
                selected
                onPress={() => {}}
              />
              <View class="flex-row gap-1 px-2 pb-1">
                <Pressable accessibilityLabel="Save Split" onPress={() => saveSplit(sp().split.name)} class="px-2" style={{ height: 22, borderRadius: 6, backgroundColor: tokens()["browser-sidebar-selected"], justifyContent: "center" }}>
                  <Text style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 10 }}>Save Split</Text>
                </Pressable>
                <Pressable accessibilityLabel="Gather Split context" onPress={() => {
                  const t = active();
                  const title = t?.title ?? "";
                  gatherContextChips(title ? [title] : [], t?.url ?? "", title);
                }} class="px-2" style={{ height: 22, borderRadius: 6, backgroundColor: tokens()["browser-sidebar-selected"], justifyContent: "center" }}>
                  <Text style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 10 }}>Gather context</Text>
                </Pressable>
              </View>
              <Each of={sp().savedSplits}>
                {(saved) => (
                  <View class="flex-row items-center gap-1 px-2">
                    <View class="flex-1">
                      <SidebarRow
                        label={`Saved Split ${saved().name}`}
                        detail={`${saved().panes.length} panes`}
                        icon={SquareSplitHorizontal}
                        onPress={() => openSplit(saved().id)}
                      />
                    </View>
                    <Pressable accessibilityLabel={`Delete Split ${saved().name}`} onPress={() => deleteSplit(saved().id)} class="px-1" style={{ height: 22, borderRadius: 6, justifyContent: "center" }}>
                      <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 10 }}>×</Text>
                    </Pressable>
                  </View>
                )}
              </Each>
              <View class="flex-row gap-1 px-2 pb-1">
                <Pressable accessibilityLabel="Rename Split" onPress={() => { splitRenameDraft.set(sp().split.name); splitRenameOpen.set(true); }} class="px-2" style={{ height: 22, borderRadius: 6, backgroundColor: tokens()["browser-sidebar-selected"], justifyContent: "center" }}>
                  <Text style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 10 }}>Rename Split</Text>
                </Pressable>
                <Each of={["browser-add", "primary", "info", "success"]}>
                  {(theme) => (
                    <Pressable
                      accessibilityLabel={`Split theme ${theme()}`}
                      accessibilityState={{ selected: sp().split.theme === theme() }}
                      onPress={() => setSplitTheme(sp().split.theme === theme() ? null : theme())}
                      class="items-center justify-center"
                      style={{ width: 18, height: 18, borderRadius: 999, backgroundColor: (tokens() as Record<string, string>)[theme()] ?? tokens()["browser-add"], borderWidth: sp().split.theme === theme() ? 2 : 0, borderColor: tokens()["browser-sidebar-selected-foreground"] }}
                    />
                  )}
                </Each>
              </View>

              <SidebarLabel label="Wiki" />
              <SidebarRow label="Index" icon={BookOpen} onPress={() => { wikiTab.set("index"); addKindPane("wiki"); }} />
              <SidebarRow label="Sources" icon={FileText} detail={String(sources().length)} onPress={() => addKindPane("sources")} />
              <SidebarRow label="Lint" icon={ListChecks} detail={String(lintItems().length)} onPress={() => { runLint(); addKindPane("lint"); }} />
              <SidebarRow label="Graph" icon={Share2} onPress={() => addKindPane("graph")} />
              <Each of={wikiPages().slice(0, 6)}>
                {(p, index) => (
                  <SidebarRow
                    testID={`wiki-row-${index()}`}
                    label={`Wiki page ${p().title}`}
                    onPress={() => { wikiTab.set("page"); loadWikiPage(p().path); addKindPane("wiki"); }}
                  />
                )}
              </Each>

              <SidebarLabel label="Notes" />
              <SidebarRow label="New note" icon={Plus} onPress={() => { const path = createPage("note", "New note", "# New note"); if (path) addKindPane("note", path); }} />
              <Each of={notes()}>
                {(n, index) => (
                  <SidebarRow testID={`note-row-${index()}`} label={`Note ${n().title}`} onPress={() => { loadNote(n().path); addKindPane("note", n().path); }} />
                )}
              </Each>

              <SidebarLabel label="Chat history" />
              <SidebarRow label="New chat" icon={MessageSquare} onPress={() => { startNewChat("New chat"); addKindPane("chat"); }} />
              <Each of={sp().chatThreads.slice(-5).reverse()}>
                {(t, index) => (
                  <SidebarRow testID={`chat-row-${index()}`} label={`Chat ${t().title}`} detail={String(t().messages.length)} onPress={() => { openChatThread(t().id); addKindPane("chat"); }} />
                )}
              </Each>

              <If when={captureError() !== ""}>
                <Text class="px-2 py-1" style={{ color: tokens().destructive, fontSize: 11 }}>
                  {`Capture failed: ${captureError()}`}
                </Text>
              </If>
              <If when={lastCapture() != null}>
                <SidebarLabel label="Captured" />
                <SidebarRow
                  label={lastCapture()?.title ?? ""}
                  detail={lastCapture()?.path?.split("/").pop()}
                  icon={FileText}
                  onPress={() => {}}
                />
              </If>

              <If when={downloadList().length > 0}>
                <SidebarLabel label="Downloads" />
                <Each of={downloads().slice(0, 3)}>
                  {(d) => (
                    <SidebarRow label={d().filename} detail={d().state} icon={Download} onPress={() => {}} />
                  )}
                </Each>
              </If>

              <If when={peekTab() != null}>
                <SidebarLabel label="Peek" />
                <View class="mx-2 gap-1 p-2" style={{ borderRadius: 10, backgroundColor: tokens().popover, borderWidth: 1, borderColor: tokens().border }}>
                  <Text style={{ color: tokens().foreground, fontSize: 12, fontWeight: 600, numberOfLines: 1 }}>{peekTab()?.title || domainOf(peekTab()?.url ?? "")}</Text>
                  <Text style={{ color: tokens()["muted-foreground"], fontSize: 10, numberOfLines: 2 }}>{peekTab()?.url ?? ""}</Text>
                  <View class="flex-row gap-2">
                    <Pressable accessibilityLabel="Switch to peeked tab" onPress={() => { const t = peekTab(); if (t) setActiveTab(t.id); peekTabId.set(null); }} class="px-2" style={{ height: 22, borderRadius: 6, backgroundColor: tokens()["browser-sidebar-selected"], justifyContent: "center" }}>
                      <Text style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 10 }}>Switch to tab</Text>
                    </Pressable>
                    <Pressable accessibilityLabel="Close peek" onPress={() => peekTabId.set(null)} class="px-2" style={{ height: 22, borderRadius: 6, justifyContent: "center" }}>
                      <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 10 }}>Close</Text>
                    </Pressable>
                  </View>
                </View>
              </If>

              {/* Space accent */}
              <SidebarLabel label="Space accent" />
              <View class="flex-row gap-2 px-2 py-1">
                <Each of={["browser-add", "primary", "info", "success"]}>
                  {(token) => (
                    <Pressable
                      accessibilityLabel={`Accent ${token()}`}
                      accessibilityState={{ selected: sp().accent === token() }}
                      onPress={() => setSpaceAccent(token(), sp().intensity)}
                      class="items-center justify-center"
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 999,
                        backgroundColor: (tokens() as Record<string, string>)[token()] ?? tokens()["browser-add"],
                        borderWidth: sp().accent === token() ? 2 : 0,
                        borderColor: tokens()["browser-sidebar-selected-foreground"],
                      }}
                      focusVisibleStyle={{
                        outlineWidth: 3,
                        outlineColor: tokens().ring,
                        outlineStyle: "solid",
                        outlineOffset: 2,
                      }}
                    />
                  )}
                </Each>
              </View>
            </View>
          </Scroll>
        </View>

        <Text class="px-3 pb-1" style={{ color: tokens()["browser-sidebar-muted"], fontSize: 11 }}>
          {`${sp().split.panes.length}/${MAX_WEBVIEWS_PER_SPLIT} WebViews`}
        </Text>
        <ThemeSwitch />
        <View
          class="flex-row items-center gap-2 px-3"
          style={{ height: 44, borderTopWidth: 1, borderTopColor: tokens()["browser-sidebar-muted"] }}
        >
          <SidebarRow label="Settings" icon={Settings} onPress={() => openSettings()} />
        </View>
      </View>

      <SidebarResizer />
      <SpaceRenameDialog />
      <SplitRenameDialog />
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
    <View class="flex-row items-center gap-1 px-3" style={{ height: 34 }}>
      <Text class="flex-1" style={{ color: tokens()["browser-sidebar-muted"], fontSize: 11, fontWeight: 600, letterSpacing: 0.4 }}>
        THEME
      </Text>
      <Each of={options}>
        {(opt) => (
          <Pressable
            accessibilityLabel={`Theme ${opt()[1]}`}
            accessibilityState={{ selected: themeMode() === opt()[0] }}
            onPress={() => setThemeMode(opt()[0])}
            class="items-center justify-center px-2"
            style={{
              height: 22,
              borderRadius: 6,
              backgroundColor: themeMode() === opt()[0] ? tokens()["browser-sidebar-selected"] : "transparent",
              transitionProperty: "background-color",
              transitionDuration: 120,
            }}
            hoverStyle={{ backgroundColor: tokens()["browser-sidebar-hover"] }}
            activeStyle={{ backgroundColor: tokens()["browser-sidebar-hover"] }}
            focusVisibleStyle={{ outlineWidth: 3, outlineColor: tokens().ring, outlineStyle: "solid", outlineOffset: 1 }}
          >
            <Text style={{ color: tokens()["browser-sidebar-foreground"], fontSize: 11 }}>
              {opt()[1]}
            </Text>
          </Pressable>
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
            <Pressable accessibilityLabel="Cancel split rename" onPress={() => splitRenameOpen.set(false)} class="px-3" style={{ height: 32, borderRadius: 8, backgroundColor: tokens().secondary, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: tokens()["secondary-foreground"], fontSize: 13 }}>Cancel</Text>
            </Pressable>
            <Pressable accessibilityLabel="Save split name" onPress={() => { renameSplit(splitRenameDraft()); splitRenameOpen.set(false); }} class="px-3" style={{ height: 32, borderRadius: 8, backgroundColor: tokens().primary, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: tokens()["primary-foreground"], fontSize: 13 }}>Save</Text>
            </Pressable>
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
            <Pressable
              accessibilityLabel="Cancel rename"
              onPress={() => renameOpen.set(false)}
              class="px-3"
              style={{ height: 32, borderRadius: 8, backgroundColor: tokens().secondary, alignItems: "center", justifyContent: "center" }}
            >
              <Text style={{ color: tokens()["secondary-foreground"], fontSize: 13 }}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Save name"
              onPress={() => { renameSpace(sp().id, renameDraft()); renameOpen.set(false); }}
              class="px-3"
              style={{ height: 32, borderRadius: 8, backgroundColor: tokens().primary, alignItems: "center", justifyContent: "center" }}
            >
              <Text style={{ color: tokens()["primary-foreground"], fontSize: 13 }}>Save</Text>
            </Pressable>
          </View>
        </View>
      </DialogContent>
    </Dialog>
  );
}

function QuickLink(props: { icon: any; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel={props.label}
      onPress={props.onPress}
      class="items-center justify-center"
      style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: tokens()["browser-sidebar-selected"] }}
    >
      <Icon icon={props.icon} size={17} tint={tokens()["browser-sidebar-foreground"]} />
    </Pressable>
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
