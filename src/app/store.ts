// The Phase 0 store: one BrowserState signal, pure reducer functions, and persistence through
// the Rust core. Components read signals; all writes go through the actions here.
import { computed, effect, setColorScheme, signal, Storage } from "nsh";
import { Store } from "arcnote-native";

import {
  activePane,
  activeSpace,
  activeTab as pickTab,
  encodePageTarget,
  initialState,
  pageTitle,
  type ChatCitation,
  type ChatMessage,
  type ContextChip,
  type PageKind,
  type PaneKind,
  type Split,
  isUrl,
  MAX_SPACES,
  MAX_WEBVIEWS_PER_SPLIT,
  newId,
  newPane,
  newSpace,
  newTab,
  normalizeUrl,
  parseState,
  searchUrl,
  tabKind,
  tabTarget,
  type BrowserState,
  type Pane,
  type Space,
  type Tab,
  type TabContent,
} from "./model";

export interface DownloadItem {
  id: string;
  filename: string;
  url: string;
  path: string;
  state: "started" | "finished" | "failed" | "cancelled";
  bytes?: number;
  message?: string;
}

export interface NavInfo {
  url: string;
  title: string;
  loading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
}

export const browserState = signal<BrowserState>(initialState());
export const loaded = signal(false);
export const navByPane = signal<Record<string, NavInfo>>({});
export const downloads = signal<DownloadItem[]>([]);
export const sidebarWidth = signal(220);
export const sidebarVisible = signal(true);
export const lastCapture = signal<{ path: string; title: string } | null>(null);
export const captureError = signal("");
export const vaultRevision = signal(0);
export const activeSplitId = signal("");
export const splitPickerOpen = signal(false);

let spaceChangeHandler: (() => void) | null = null;

export function setSpaceChangeHandler(handler: () => void) {
  spaceChangeHandler = handler;
}

function notifySpaceChange() {
  spaceChangeHandler?.();
}

// Page commands follow this session-only selection. Pane 0 still owns the active tab's content.
const selectedPaneId = signal<string | null>(null);

export type ThemeMode = "system" | "light" | "dark";
export const themeMode = signal<ThemeMode>("system");

export function setThemeMode(mode: ThemeMode) {
  themeMode.set(mode);
  setColorScheme(mode);
  Storage.setItem("theme", mode).catch(() => {});
}

export function hydrateTheme() {
  Storage.getItem("theme")
    .then((value) => {
      if (value === "light" || value === "dark" || value === "system") {
        themeMode.set(value);
        setColorScheme(value);
      }
    })
    .catch(() => {});
}

export const space = computed(() => activeSpace(browserState()));
export const pane = computed(() => activePane(space()));
export const commandPane = computed(() => space().split.panes.find((p) => p.id === selectedPaneId()) ?? activePane(space()));
export const nav = computed(() => {
  const current = commandPane();
  return current.kind === "web" ? (navByPane()[current.id] ?? null) : null;
});
export const tabs = computed(() => space().tabs);
export const activeTab = computed<Tab>(() => pickTab(space()));

function mutate(fn: (state: BrowserState) => BrowserState) {
  browserState.update(fn);
}

function mutateSpace(fn: (space: Space) => Space) {
  mutate((s) => ({
    ...s,
    spaces: s.spaces.map((sp) => (sp.id === s.activeSpaceId ? fn(sp) : sp)),
  }));
}

export function hydrate() {
  const raw = Store.load();
  if (raw) {
    const parsed = parseState(raw);
    if (parsed) browserState.set(parsed);
  }
  loaded.set(true);
}

let saveTimer: number | undefined;
effect(() => {
  const state = browserState();
  if (!loaded()) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      Store.save(JSON.stringify(state));
    } catch (e) {
      console.error("save failed", e);
    }
  }, 250);
});

function recordHistory(url: string, title: string) {
  mutate((s) => {
    if (!url || url === "about:blank") return s;
    const rest = s.history.filter((h) => h.url !== url);
    return { ...s, history: [{ url, title, visitedAt: new Date().toISOString() }, ...rest].slice(0, 200) };
  });
}

function syncActiveTab(sp: Space, url: string, title?: string): Space {
  return {
    ...sp,
    tabs: sp.tabs.map((t) => {
      if (t.id !== sp.activeTabId || t.content.kind !== "web") return t;
      return { ...t, content: { ...t.content, url, title: title ?? t.content.title } };
    }),
  };
}

function activateTab(sp: Space, tab: Tab): Space {
  const kind = tabKind(tab);
  const target = tabTarget(tab);
  let panes = sp.split.panes;
  let layout = sp.split.layout;
  if (kind !== "web") {
    const match = panes.findIndex((p) => p.kind === kind && p.target === target);
    if (match > 0) {
      panes = [panes[match], ...panes.filter((_, i) => i !== match)];
      layout = layout.length === sp.split.panes.length
        ? [layout[match], ...layout.filter((_, i) => i !== match)]
        : panes.map(() => 1);
    }
  }
  panes = panes.map((p, i) => (i === 0 ? { ...p, kind, target } : p));
  const paneId = panes[0].id;
  const next = {
    ...sp,
    activeTabId: tab.id,
    tabs: sp.tabs.map((t) => (t.id === tab.id ? { ...t, paneId, splitId: sp.split.id } : t)),
    split: { ...sp.split, panes, layout },
  };
  if (kind !== "chat") return next;
  const thread = sp.chatThreads.find((t) => t.id === target);
  return thread ? { ...next, activeChatId: thread.id, chat: thread.messages } : { ...next, activeChatId: null, chat: [] };
}

function addWebTab(sp: Space, url: string, title = ""): Space {
  const base = newTab(newId("tab"), url, sp.split.id, activePane(sp).id);
  const tab = title ? { ...base, content: { ...base.content, title } } : base;
  return activateTab({ ...sp, tabs: [...sp.tabs, tab] }, tab);
}

export function setActivePane(paneId: string) {
  if (space().split.panes.some((p) => p.id === paneId)) selectedPaneId.set(paneId);
}

function selectPane0() {
  selectedPaneId.set(activePane(space()).id);
}

export function setActiveTab(tabId: string) {
  mutateSpace((sp) => {
    const tab = sp.tabs.find((t) => t.id === tabId);
    return tab ? activateTab(sp, tab) : sp;
  });
  if (space().activeTabId === tabId) selectPane0();
}

export function navigate(input: string, paneId?: string) {
  const text = input.trim();
  if (!text) return;
  const url = isUrl(text) ? normalizeUrl(text) : searchUrl(text);
  const targetId = paneId ?? commandPane().id;
  const createsTab = !paneId && commandPane().kind !== "web";
  mutateSpace((cur) => {
    const target = cur.split.panes.find((p) => p.id === targetId);
    if (!target || target.kind !== "web") return paneId ? cur : addWebTab(cur, url);
    const next = targetId === activePane(cur).id ? syncActiveTab(cur, url, "") : cur;
    return {
      ...next,
      split: { ...next.split, panes: next.split.panes.map((p) => (p.id === targetId ? { ...p, target: url } : p)) },
    };
  });
  if (createsTab) selectPane0();
}

export function updateNav(paneId: string, info: NavInfo) {
  navByPane.update((m) => ({ ...m, [paneId]: info }));
  const sp = space();
  const p = sp.split.panes.find((x) => x.id === paneId);
  if (!p || p.kind !== "web") return;
  const changed = p.target !== info.url && !!info.url && info.url !== "about:blank";
  mutateSpace((cur) => {
    const current = cur.split.panes.find((x) => x.id === paneId);
    if (!current || current.kind !== "web") return cur;
    const isActive = activePane(cur).id === paneId && activePane(cur).kind === "web";
    const next = isActive ? syncActiveTab(cur, changed ? info.url : current.target, info.title) : cur;
    if (!changed) return next;
    return {
      ...next,
      split: {
        ...next.split,
        panes: next.split.panes.map((x) =>
          x.id === paneId
            ? { ...x, target: info.url, state: { scroll: 0, canGoBack: info.canGoBack, canGoForward: info.canGoForward } }
            : x,
        ),
      },
    };
  });
  if (!info.loading) recordHistory(info.url, info.title);
}

export function addTab(url?: string) {
  if (url) {
    mutateSpace((sp) => addWebTab(sp, url));
  } else {
    mutateSpace((sp) => {
      const tab: Tab = {
        id: newId("tab"),
        content: { kind: "page", page: "home", target: "", title: "Home" },
        groupId: null,
        pinned: false,
        splitId: sp.split.id,
        paneId: activePane(sp).id,
      };
      return activateTab({ ...sp, tabs: [...sp.tabs, tab] }, tab);
    });
  }
  selectPane0();
}

export function openPageTab(page: PageKind, target = "", title = "") {
  const resolvedTitle = title || pageTitle(page, target);
  mutateSpace((sp) => {
    const existing = sp.tabs.find(
      (t) => t.content.kind === "page" && t.content.page === page && (page === "wiki-page" ? t.content.target === target : true),
    );
    if (existing && existing.content.kind === "page") {
      const updated: Tab = { ...existing, content: { ...existing.content, target, title: resolvedTitle } };
      return activateTab({ ...sp, tabs: sp.tabs.map((t) => (t.id === existing.id ? updated : t)) }, updated);
    }
    const tab: Tab = {
      id: newId("tab"),
      content: { kind: "page", page, target, title: resolvedTitle },
      groupId: null,
      pinned: false,
      splitId: sp.split.id,
      paneId: activePane(sp).id,
    };
    return activateTab({ ...sp, tabs: [...sp.tabs, tab] }, tab);
  });
  selectPane0();
}

export function openHomeTab() {
  openPageTab("home", "", "Home");
}

export function openLibraryTab() {
  openPageTab("library", "", "Library");
}

export function openWikiIndexTab() {
  openPageTab("wiki-index", "", "Wiki");
}

export function openWikiPageTab(path: string, title: string) {
  openPageTab("wiki-page", path, title);
}

export function openSourcesTab(selectedPath = "") {
  openPageTab("sources", selectedPath, "Sources");
}

export function openLintTab() {
  openPageTab("lint", "", "Lint");
}

export function openGraphTab() {
  openPageTab("graph", "", "Graph");
}

export function openNotesTab() {
  openPageTab("notes", "", "Notes");
}

export function openChatListTab() {
  openPageTab("chat-list", "", "Chat");
}

export function openSplitsTab() {
  openPageTab("splits", "", "Splits");
}

export function openRecentsTab() {
  openPageTab("recents", "", "Recents");
}

export function openDownloadsTab() {
  openPageTab("downloads", "", "Downloads");
}

export function openSettingsTab() {
  openPageTab("settings", "", "Settings");
}

export function openWebTab(url: string, title = "") {
  mutateSpace((sp) => {
    const existing = sp.tabs.find((t) => t.content.kind === "web" && t.content.url === url);
    if (existing) {
      const updated = title && existing.content.kind === "web" && !existing.content.title ? { ...existing, content: { ...existing.content, title } } : existing;
      return activateTab({ ...sp, tabs: sp.tabs.map((t) => (t.id === existing.id ? updated : t)) }, updated);
    }
    return addWebTab(sp, url, title);
  });
  selectPane0();
}

function addContentTab(content: TabContent) {
  const target = content.kind === "web" ? content.url : content.kind === "note" ? content.notePath : content.kind === "chat" ? content.conversationId : encodePageTarget(content.page, content.target);
  mutateSpace((sp) => {
    const existing = sp.tabs.find((t) => tabKind(t) === content.kind && tabTarget(t) === target);
    if (existing) {
      const updated: Tab = { ...existing, content };
      return activateTab({ ...sp, tabs: sp.tabs.map((t) => (t.id === existing.id ? updated : t)) }, updated);
    }
    const tab: Tab = {
      id: newId("tab"),
      content,
      groupId: null,
      pinned: false,
      splitId: sp.split.id,
      paneId: activePane(sp).id,
    };
    return activateTab({ ...sp, tabs: [...sp.tabs, tab] }, tab);
  });
  selectPane0();
}

export function addNoteTab(notePath: string, title: string) {
  if (!notePath) return;
  addContentTab({ kind: "note", notePath, title });
}

export function addChatTab(conversationId: string, title: string) {
  if (!conversationId) return;
  addContentTab({ kind: "chat", conversationId, title });
}

export function openActiveChatTab() {
  const current = space();
  const thread = current.chatThreads.find((t) => t.id === current.activeChatId);
  const id = thread?.id ?? startNewChat("New chat");
  const title = thread?.title ?? "New chat";
  addChatTab(id, title);
}

export function setNoteTabTitle(notePath: string, title: string) {
  mutateSpace((sp) => ({
    ...sp,
    tabs: sp.tabs.map((t) => (t.content.kind === "note" && t.content.notePath === notePath ? { ...t, content: { ...t.content, title } } : t)),
  }));
}

export function closeActiveTab() {
  closeTab(activeTab().id);
}

export function closeTab(tabId: string) {
  const wasActive = activeTab().id === tabId;
  mutateSpace((sp) => {
    if (sp.tabs.length <= 1) return sp;
    const idx = sp.tabs.findIndex((t) => t.id === tabId);
    if (idx < 0) return sp;
    const tab = sp.tabs[idx];
    if (tab.pinned && tab.content.kind === "page" && tab.content.page === "library") return sp;
    const remaining = sp.tabs.filter((t) => t.id !== tabId);
    if (tabId !== sp.activeTabId) return { ...sp, tabs: remaining };
    const nextTab = remaining[Math.min(idx, remaining.length - 1)];
    return activateTab({ ...sp, tabs: remaining }, nextTab);
  });
  if (wasActive) selectPane0();
}

export function moveTab(tabId: string, toIndex: number) {
  mutateSpace((sp) => {
    const from = sp.tabs.findIndex((t) => t.id === tabId);
    if (from < 0) return sp;
    const list = [...sp.tabs];
    const [item] = list.splice(from, 1);
    list.splice(Math.max(0, Math.min(toIndex, list.length)), 0, item);
    return { ...sp, tabs: list };
  });
}

export function addSpace(name: string) {
  mutate((s) => {
    if (s.spaces.length >= MAX_SPACES) return s;
    const accents = ["chart-1", "chart-2", "chart-4", "success"] as const;
    const used = new Set<string>(s.spaces.map((item) => (item.accent === "chart-2" || item.accent === "chart-4" || item.accent === "success" ? item.accent : "chart-1")));
    const accent = accents.find((token) => !used.has(token)) ?? accents[s.spaces.length % accents.length];
    const sp = newSpace(newId("space"), name.trim() || `Space ${s.spaces.length + 1}`, accent);
    return { ...s, spaces: [...s.spaces, sp], activeSpaceId: sp.id };
  });
  selectPane0();
  notifySpaceChange();
}

export function switchSpace(id: string) {
  mutate((s) => (s.spaces.some((sp) => sp.id === id) ? { ...s, activeSpaceId: id } : s));
  selectPane0();
  notifySpaceChange();
}

export function switchSpaceByIndex(index: number) {
  const s = browserState();
  if (s.spaces[index]) switchSpace(s.spaces[index].id);
}

export function renameSpace(id: string, name: string) {
  mutate((s) => ({
    ...s,
    spaces: s.spaces.map((sp) => (sp.id === id ? { ...sp, name: name.trim() || sp.name } : sp)),
  }));
}

export function deleteSpace(id: string) {
  mutate((s) => {
    if (s.spaces.length <= 1) return s;
    const rooted = s.spaces.map((sp, index) =>
      sp.vaultPath ? sp : { ...sp, vaultPath: index === 0 ? "vault" : `vault/${sp.id}` },
    );
    const spaces = rooted.filter((sp) => sp.id !== id);
    return { ...s, spaces, activeSpaceId: s.activeSpaceId === id ? spaces[0].id : s.activeSpaceId };
  });
  notifySpaceChange();
}

export function setSpaceAccent(accent: string, intensity: number) {
  mutateSpace((sp) => ({ ...sp, accent, intensity }));
}

export function addPane(url = "https://example.com"): boolean {
  const sp = space();
  if (sp.split.panes.length >= MAX_WEBVIEWS_PER_SPLIT) return false;
  mutateSpace((cur) => ({
    ...cur,
    split: {
      ...cur.split,
      layout: [...cur.split.layout, 1],
      panes: [...cur.split.panes, newPane(newId("pane"), url)],
    },
  }));
  return true;
}

export function closePane(paneId: string) {
  mutateSpace((cur) => {
    if (cur.split.panes.length <= 1) return cur;
    const idx = cur.split.panes.findIndex((p) => p.id === paneId);
    if (idx < 0) return cur;
    const panes = cur.split.panes.filter((p) => p.id !== paneId);
    const layout = cur.split.layout.filter((_, i) => i !== idx);
    const next = {
      ...cur,
      split: { ...cur.split, panes, layout: layout.length === panes.length ? layout : panes.map(() => 1) },
    };
    return idx === 0 ? activateTab(next, pickTab(next)) : next;
  });
}

export function setPaneTarget(paneId: string, url: string) {
  mutateSpace((cur) => {
    const target = cur.split.panes.find((p) => p.id === paneId);
    if (!target || target.kind !== "web") return cur;
    const isActive = activePane(cur).id === paneId && activePane(cur).kind === "web";
    const next = isActive ? syncActiveTab(cur, url) : cur;
    return { ...next, split: { ...next.split, panes: next.split.panes.map((p) => (p.id === paneId ? { ...p, target: url } : p)) } };
  });
}

export function setLayout(sizes: number[]) {
  mutateSpace((cur) => ({ ...cur, split: { ...cur.split, layout: sizes } }));
}

export function recordDownload(e: DownloadItem) {
  downloads.update((list) => {
    const idx = list.findIndex((d) => d.id === e.id);
    if (idx < 0) return [e, ...list];
    return list.map((d) => (d.id === e.id ? { ...d, ...e } : d));
  });
}

export function bumpVault() {
  vaultRevision.update((n) => n + 1);
}

export function addKindPane(kind: PaneKind, target = "", url = "https://example.com"): boolean {
  const sp = space();
  if (sp.split.panes.length >= MAX_WEBVIEWS_PER_SPLIT) return false;
  mutateSpace((cur) => ({
    ...cur,
    split: {
      ...cur.split,
      layout: [...cur.split.layout, 1],
      panes: [...cur.split.panes, { id: newId("pane"), kind, target: kind === "web" ? (target || url) : target, state: { scroll: 0, canGoBack: false, canGoForward: false } }],
    },
  }));
  return true;
}

/** Gathers context from the current page and Wiki hits for its title into the Split's chips. */
export function gatherContextChips(titles: string[], pageUrl: string, pageTitle: string) {
  mutateSpace((sp) => {
    const chips = [...sp.contextChips];
    if (pageUrl && !chips.some((c) => c.kind === "page" && c.target === pageUrl)) {
      chips.push({ kind: "page", target: pageUrl, label: pageTitle || pageUrl });
    }
    for (const title of titles) {
      if (title && !chips.some((c) => c.target.toLowerCase() === title.toLowerCase())) {
        chips.push({ kind: "wiki", target: title, label: title });
      }
    }
    return { ...sp, contextChips: chips };
  });
}

export function setPaneKind(paneId: string, kind: PaneKind, target: string) {
  mutateSpace((cur) => ({
    ...cur,
    split: {
      ...cur.split,
      panes: cur.split.panes.map((p) => (p.id === paneId ? { ...p, kind, target } : p)),
    },
  }));
}

export function setPaneTargetKind(paneId: string, target: string) {
  mutateSpace((cur) => ({
    ...cur,
    split: { ...cur.split, panes: cur.split.panes.map((p) => (p.id === paneId ? { ...p, target } : p)) },
  }));
}

export function addContextChip(chip: ContextChip) {
  mutateSpace((sp) => {
    if (sp.contextChips.some((c) => c.kind === chip.kind && c.target === chip.target)) return sp;
    return { ...sp, contextChips: [...sp.contextChips, chip] };
  });
}

export function removeContextChip(chip: ContextChip) {
  mutateSpace((sp) => ({ ...sp, contextChips: sp.contextChips.filter((c) => !(c.kind === chip.kind && c.target === chip.target)) }));
}

export function clearContextChips() {
  mutateSpace((sp) => ({ ...sp, contextChips: [] }));
}

export function addChatMessage(message: ChatMessage) {
  mutateSpace((sp) => {
    const messages = [...sp.chat, message];
    const active = sp.chatThreads.find((t) => t.id === sp.activeChatId);
    if (active) {
      const firstUser = messages.find((m) => m.role === "user");
      const auto = active.title === "New chat" || active.title === "Chat" || active.title === "";
      const title = auto && firstUser ? firstUser.content.slice(0, 40) : active.title;
      const threads = sp.chatThreads.map((t) => (t.id === active.id ? { ...t, title, messages, updatedAt: message.createdAt } : t));
      const tabs = sp.tabs.map((t) => (t.content.kind === "chat" && t.content.conversationId === active.id ? { ...t, content: { ...t.content, title } } : t));
      return { ...sp, chat: messages, chatThreads: threads, tabs };
    }
    const id = newId("chat");
    const title = messages.find((m) => m.role === "user")?.content.slice(0, 40) || "Chat";
    const thread = { id, title, spaceId: sp.id, messages, updatedAt: message.createdAt };
    return { ...sp, chat: messages, chatThreads: [...sp.chatThreads, thread], activeChatId: id };
  });
}

export function clearChat() {
  mutateSpace((sp) => {
    const threads = sp.activeChatId ? sp.chatThreads.map((t) => (t.id === sp.activeChatId ? { ...t, messages: [] } : t)) : sp.chatThreads;
    return { ...sp, chat: [], chatThreads: threads };
  });
}

export function startNewChat(title: string): string {
  const id = newId("chat");
  mutateSpace((sp) => {
    const thread = { id, title: title || "New chat", spaceId: sp.id, messages: [], updatedAt: new Date().toISOString() };
    return { ...sp, chat: [], chatThreads: [...sp.chatThreads, thread], activeChatId: id };
  });
  return id;
}

export function openChatThread(id: string) {
  mutateSpace((sp) => {
    const thread = sp.chatThreads.find((t) => t.id === id);
    if (!thread) return sp;
    return { ...sp, activeChatId: id, chat: thread.messages };
  });
}

export function renameSplit(name: string) {
  mutateSpace((sp) => ({ ...sp, split: { ...sp.split, name: name.trim() || sp.split.name } }));
}

/** Saves the current Split under a name and starts a fresh Split with the same panes cleared. */
export function saveSplit(name: string) {
  mutateSpace((sp) => {
    const saved: Split = { ...sp.split, name: name.trim() || sp.split.name };
    const existing = sp.savedSplits.some((s) => s.name === saved.name);
    const savedSplits = existing ? sp.savedSplits.map((s) => (s.name === saved.name ? saved : s)) : [...sp.savedSplits, saved];
    return { ...sp, savedSplits };
  });
}

export function openSplit(id: string) {
  mutateSpace((sp) => {
    const target = sp.savedSplits.find((s) => s.id === id);
    if (!target) return sp;
    const current: Split = { ...sp.split };
    const savedSplits = sp.savedSplits.map((s) => (s.id === id ? current : s));
    const next = { ...sp, split: target, savedSplits };
    return activateTab(next, pickTab(next));
  });
}

export function deleteSplit(id: string) {
  mutateSpace((sp) => ({ ...sp, savedSplits: sp.savedSplits.filter((s) => s.id !== id) }));
}

export function addTabGroup(name: string, parentId: string | null = null) {
  mutateSpace((sp) => ({
    ...sp,
    tabGroups: [...sp.tabGroups, { id: newId("group"), name: name.trim() || "Group", color: ["primary", "info", "success", "warning"][sp.tabGroups.length % 4], parentId, collapsed: false }],
  }));
}

export function assignTabToGroup(tabId: string, groupId: string | null) {
  mutateSpace((sp) => ({
    ...sp,
    tabs: sp.tabs.map((t) => (t.id === tabId ? { ...t, groupId } : t)),
  }));
}

/** Moves a tab to the next group in the list, or out of groups after the last one. */
export function cycleTabGroup(tabId: string) {
  mutateSpace((sp) => {
    const tab = sp.tabs.find((t) => t.id === tabId);
    if (!tab) return sp;
    const ids: Array<string | null> = [...sp.tabGroups.map((g) => g.id), null];
    const at = ids.indexOf(tab.groupId);
    const next = ids[(at + 1) % ids.length];
    return { ...sp, tabs: sp.tabs.map((t) => (t.id === tabId ? { ...t, groupId: next } : t)) };
  });
}

export function toggleTabGroup(groupId: string) {
  mutateSpace((sp) => ({
    ...sp,
    tabGroups: sp.tabGroups.map((g) => (g.id === groupId ? { ...g, collapsed: !g.collapsed } : g)),
  }));
}

export function archiveTab(tabId: string) {
  mutateSpace((sp) => ({
    ...sp,
    tabs: sp.tabs.map((t) => {
      if (t.id !== tabId) return t;
      if (t.pinned && t.content.kind === "page" && t.content.page === "library") return t;
      return { ...t, archivedAt: new Date().toISOString() };
    }),
  }));
}

export function restoreTab(tabId: string) {
  mutateSpace((sp) => ({
    ...sp,
    tabs: sp.tabs.map((t) => (t.id === tabId ? { ...t, archivedAt: undefined } : t)),
  }));
}

/** Archives tabs that have not been visited for more than the given days. */
export function autoArchiveTabs(days = 14): number {
  const cutoff = Date.now() - days * 24 * 3600 * 1000;
  const history = browserState().history;
  let archived = 0;
  mutateSpace((sp) => {
    if (sp.tabs.length <= 1) return sp;
    const tabs = sp.tabs.map((t) => {
      if (t.content.kind !== "web" || t.id === sp.activeTabId || t.pinned || t.archivedAt) return t;
      const last = history.find((h) => h.url === tabTarget(t))?.visitedAt ?? "";
      const at = last ? Date.parse(last) : 0;
      if (!last || at < cutoff) {
        archived += 1;
        return { ...t, archivedAt: new Date().toISOString() };
      }
      return t;
    });
    return { ...sp, tabs };
  });
  return archived;
}

export function setSplitTheme(theme: string | null) {
  mutateSpace((sp) => ({ ...sp, split: { ...sp.split, theme } }));
}

export function setVaultPath(path: string) {
  mutateSpace((sp) => ({ ...sp, vaultPath: path.trim() || undefined }));
}

export function setSidebarWidth(width: number) {
  sidebarWidth.set(Math.min(360, Math.max(200, Math.round(width))));
}

export function toggleSidebar() {
  sidebarVisible.update((v) => !v);
}

export function removeHistory(url: string) {
  mutate((s) => ({ ...s, history: s.history.filter((h) => h.url !== url) }));
}

export function clearHistory() {
  mutate((s) => ({ ...s, history: [] }));
}
