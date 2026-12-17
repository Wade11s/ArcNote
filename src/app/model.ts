// ArcNote Phase 0 browser state: the shapes documented in docs/ARCHITECTURE.md.
// BrowserState is the single source of truth; every mutation goes through src/app/store.ts.

export type PaneKind = "web" | "chat" | "note" | "page" | "wiki" | "graph" | "sources" | "lint" | "brief";

export type PageKind =
  | "home"
  | "library"
  | "wiki-index"
  | "wiki-page"
  | "sources"
  | "lint"
  | "graph"
  | "notes"
  | "chat-list"
  | "splits"
  | "recents"
  | "downloads"
  | "settings";

export interface PaneState {
  scroll: number;
  canGoBack: boolean;
  canGoForward: boolean;
}

export interface Pane {
  id: string;
  kind: PaneKind;
  target: string;
  state: PaneState;
}

export interface Split {
  id: string;
  name: string;
  theme: string | null;
  layout: number[];
  panes: Pane[];
}

export type TabContent =
  | { kind: "web"; url: string; title: string; favicon: string }
  | { kind: "note"; notePath: string; title: string }
  | { kind: "chat"; conversationId: string; title: string }
  | { kind: "page"; page: PageKind; target: string; title: string };

export interface Tab {
  id: string;
  content: TabContent;
  groupId: string | null;
  pinned: boolean;
  splitId: string;
  paneId: string;
  archivedAt?: string;
}

export interface TabGroup {
  id: string;
  name: string;
  color: string;
  parentId: string | null;
  collapsed: boolean;
}

export interface ChatCitation {
  kind: "wiki" | "source" | "web";
  target: string;
  verified?: boolean;
}

export interface ContextChip {
  kind: "page" | "wiki" | "note" | "source" | "selection";
  target: string;
  label: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations: ChatCitation[];
  contextChips: ContextChip[];
  createdAt: string;
}

export interface ChatThread {
  id: string;
  title: string;
  spaceId: string;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface Space {
  id: string;
  name: string;
  accent: string;
  intensity: number;
  tabs: Tab[];
  activeTabId: string;
  split: Split;
  vaultPath?: string;
  contextChips: ContextChip[];
  chat: ChatMessage[];
  chatThreads: ChatThread[];
  activeChatId: string | null;
  savedSplits: Split[];
  tabGroups: TabGroup[];
}

export interface HistoryEntry {
  url: string;
  title: string;
  visitedAt: string;
}

export interface BrowserState {
  version: 1;
  activeSpaceId: string;
  spaces: Space[];
  history: HistoryEntry[];
}

export const MAX_WEBVIEWS_PER_SPLIT = 4;
export const MAX_SPACES = 9;

export const PAGE_KINDS: PageKind[] = [
  "home",
  "library",
  "wiki-index",
  "wiki-page",
  "sources",
  "lint",
  "graph",
  "notes",
  "chat-list",
  "splits",
  "recents",
  "downloads",
  "settings",
];

export function encodePageTarget(page: PageKind, target = ""): string {
  return target ? `${page}:${target}` : page;
}

export function decodePageTarget(target: string): { page: PageKind; target: string } {
  const at = target.indexOf(":");
  const raw = at >= 0 ? target.slice(0, at) : target;
  const rest = at >= 0 ? target.slice(at + 1) : "";
  const page = PAGE_KINDS.includes(raw as PageKind) ? (raw as PageKind) : "home";
  return { page, target: rest };
}

export function pageTitle(page: PageKind, target = ""): string {
  switch (page) {
    case "home": return "Home";
    case "library": return "Library";
    case "wiki-index": return "Wiki";
    case "wiki-page": return target.split("/").pop()?.replace(/\.md$/, "") || "Wiki page";
    case "sources": return "Sources";
    case "lint": return "Lint";
    case "graph": return "Graph";
    case "notes": return "Notes";
    case "chat-list": return "Chat";
    case "splits": return "Splits";
    case "recents": return "Recents";
    case "downloads": return "Downloads";
    case "settings": return "Settings";
  }
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export function newPane(id: string, url: string, kind: PaneKind = "web", target?: string): Pane {
  return { id, kind, target: target ?? url, state: { scroll: 0, canGoBack: false, canGoForward: false } };
}

export function newTab(id: string, url: string, splitId: string, paneId: string): Tab {
  return {
    id,
    content: { kind: "web", url, title: "", favicon: "" },
    groupId: null,
    pinned: false,
    splitId,
    paneId,
  };
}

export function newPageTab(id: string, page: PageKind, target: string, title: string, splitId: string, paneId: string, pinned = false): Tab {
  return {
    id,
    content: { kind: "page", page, target, title },
    groupId: null,
    pinned,
    splitId,
    paneId,
  };
}

export function newSpace(id: string, name: string, accent: string): Space {
  const splitId = newId("split");
  const pane = newPane(newId("pane"), "", "page", encodePageTarget("home"));
  const library = newPageTab(newId("tab"), "library", "", "Library", splitId, pane.id, true);
  const home = newPageTab(newId("tab"), "home", "", "Home", splitId, pane.id);
  return {
    id,
    name,
    accent,
    intensity: 0.5,
    tabs: [library, home],
    activeTabId: home.id,
    split: { id: splitId, name: "Split 1", theme: null, layout: [1], panes: [pane] },
    contextChips: [],
    chat: [],
    chatThreads: [],
    activeChatId: null,
    savedSplits: [],
    tabGroups: [],
  };
}

export function initialState(): BrowserState {
  const space = newSpace(newId("space"), "Work", "chart-1");
  return { version: 1, activeSpaceId: space.id, spaces: [space], history: [] };
}

export function activeSpace(state: BrowserState): Space {
  return state.spaces.find((s) => s.id === state.activeSpaceId) ?? state.spaces[0];
}

export function activePane(space: Space): Pane {
  return space.split.panes[0];
}

export function activeTab(space: Space): Tab {
  return space.tabs.find((t) => t.id === space.activeTabId) ?? space.tabs[0];
}

export function tabKind(tab: Tab): TabContent["kind"] {
  return tab.content.kind;
}

export function tabTarget(tab: Tab): string {
  switch (tab.content.kind) {
    case "web": return tab.content.url;
    case "note": return tab.content.notePath;
    case "chat": return tab.content.conversationId;
    case "page": return encodePageTarget(tab.content.page, tab.content.target);
  }
}

export function tabTitle(tab: Tab): string {
  switch (tab.content.kind) {
    case "web": return tab.content.title || domainOf(tab.content.url);
    case "note": return tab.content.title || tab.content.notePath.split("/").pop()?.replace(/\.md$/, "") || "Note";
    case "chat": return tab.content.title || "Chat";
    case "page": return tab.content.title || pageTitle(tab.content.page, tab.content.target);
  }
}

export function isUrl(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (/^https?:\/\/[^\s]+\.[^\s]+/i.test(t)) return true;
  return /^localhost(:\d+)?(\/|$)/i.test(t);
}

export function normalizeUrl(text: string): string {
  const t = text.trim();
  if (/^https?:\/\//i.test(t)) return t;
  if (/^localhost(:\d+)?(\/|$)/i.test(t)) return `http://${t}`;
  return `https://${t}`;
}

export function searchUrl(query: string): string {
  return `https://duckduckgo.com/?q=${encodeURIComponent(query)}`;
}

export function domainOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\//, "").split("/")[0];
  }
}

const PANE_KINDS: PaneKind[] = ["web", "chat", "note", "page", "wiki", "graph", "sources", "lint", "brief"];

function parsePane(raw: Partial<Pane>): Pane | null {
  if (!raw || typeof raw.id !== "string" || typeof raw.target !== "string") return null;
  const kind = PANE_KINDS.includes(raw.kind as PaneKind) ? (raw.kind as PaneKind) : "web";
  return {
    id: raw.id,
    kind,
    target: raw.target,
    state: {
      scroll: Number(raw.state?.scroll) || 0,
      canGoBack: !!raw.state?.canGoBack,
      canGoForward: !!raw.state?.canGoForward,
    },
  };
}

type RawTab = Omit<Partial<Tab>, "content"> & {
  content?: {
    kind?: unknown;
    url?: unknown;
    title?: unknown;
    favicon?: unknown;
    notePath?: unknown;
    conversationId?: unknown;
    page?: unknown;
    target?: unknown;
  };
  url?: unknown;
  title?: unknown;
  favicon?: unknown;
};

function parseTab(raw: RawTab, splitId: string, paneId: string): Tab | null {
  if (!raw || typeof raw.id !== "string") return null;
  let content: TabContent;
  if (raw.content) {
    if (raw.content.kind === "web" && typeof raw.content.url === "string") {
      content = {
        kind: "web",
        url: raw.content.url,
        title: typeof raw.content.title === "string" ? raw.content.title : "",
        favicon: typeof raw.content.favicon === "string" ? raw.content.favicon : "",
      };
    } else if (raw.content.kind === "note" && typeof raw.content.notePath === "string") {
      content = {
        kind: "note",
        notePath: raw.content.notePath,
        title: typeof raw.content.title === "string" ? raw.content.title : "",
      };
    } else if (raw.content.kind === "chat" && typeof raw.content.conversationId === "string") {
      content = {
        kind: "chat",
        conversationId: raw.content.conversationId,
        title: typeof raw.content.title === "string" ? raw.content.title : "",
      };
    } else if (raw.content.kind === "page" && PAGE_KINDS.includes(raw.content.page as PageKind)) {
      const page = raw.content.page as PageKind;
      content = {
        kind: "page",
        page,
        target: typeof raw.content.target === "string" ? raw.content.target : "",
        title: typeof raw.content.title === "string" ? raw.content.title : pageTitle(page, typeof raw.content.target === "string" ? raw.content.target : ""),
      };
    } else {
      return null;
    }
  } else if (typeof raw.url === "string") {
    content = {
      kind: "web",
      url: raw.url,
      title: typeof raw.title === "string" ? raw.title : "",
      favicon: typeof raw.favicon === "string" ? raw.favicon : "",
    };
  } else {
    return null;
  }
  return {
    id: raw.id,
    content,
    groupId: typeof raw.groupId === "string" ? raw.groupId : null,
    pinned: !!raw.pinned,
    splitId: typeof raw.splitId === "string" ? raw.splitId : splitId,
    paneId: typeof raw.paneId === "string" ? raw.paneId : paneId,
    archivedAt: typeof raw.archivedAt === "string" ? raw.archivedAt : undefined,
  };
}

function parseSplit(split: Partial<Split>): Split {
  const panes = Array.isArray(split.panes) ? split.panes.map(parsePane).filter((p): p is Pane => p !== null) : [];
  return {
    id: split.id!,
    name: typeof split.name === "string" ? split.name : "Split",
    theme: typeof split.theme === "string" ? split.theme : null,
    layout: Array.isArray(split.layout) && split.layout.length === panes.length ? split.layout.map(Number) : panes.map(() => 1),
    panes,
  };
}

function parseSpace(raw: Partial<Space>): Space | null {
  if (!raw || typeof raw.id !== "string" || typeof raw.name !== "string") return null;
  const split = raw.split;
  if (!split || typeof split.id !== "string" || !Array.isArray(split.panes)) return null;
  const panes = split.panes.map(parsePane).filter((p): p is Pane => p !== null);
  if (panes.length === 0) return null;
  const tabs = Array.isArray(raw.tabs)
    ? raw.tabs.map((t) => parseTab(t, split.id, panes[0].id)).filter((t): t is Tab => t !== null)
    : [];
  if (tabs.length === 0) {
    const library = newPageTab(newId("tab"), "library", "", "Library", split.id, panes[0].id, true);
    const home = newPageTab(newId("tab"), "home", "", "Home", split.id, panes[0].id);
    tabs.push(library, home);
    raw.activeTabId = home.id;
  }
  if (!tabs.some((t) => t.content.kind === "page" && t.content.page === "library")) {
    tabs.unshift(newPageTab(newId("tab"), "library", "", "Library", split.id, panes[0].id, true));
  }
  const activeTabId = tabs.some((t) => t.id === raw.activeTabId) ? (raw.activeTabId as string) : tabs.find((t) => !(t.content.kind === "page" && t.content.page === "library"))?.id ?? tabs[0].id;
  const selected = tabs.find((t) => t.id === activeTabId)!;
  panes[0] = { ...panes[0], kind: tabKind(selected), target: tabTarget(selected) };
  const chips: ContextChip[] = Array.isArray(raw.contextChips)
    ? raw.contextChips
        .filter((c) => c && typeof c.target === "string" && typeof c.kind === "string")
        .map((c) => ({ kind: c.kind, target: c.target, label: typeof c.label === "string" ? c.label : c.target }))
    : [];
  const chat: ChatMessage[] = Array.isArray(raw.chat) ? raw.chat.filter((m) => m && typeof m.content === "string").map((m) => ({
    id: typeof m.id === "string" ? m.id : newId("msg"),
    role: m.role === "user" ? "user" : "assistant",
    content: m.content,
    citations: Array.isArray(m.citations) ? m.citations.filter((c) => c && typeof c.target === "string") : [],
    contextChips: Array.isArray(m.contextChips) ? m.contextChips : [],
    createdAt: typeof m.createdAt === "string" ? m.createdAt : "",
  })) : [];
  const chatThreads: ChatThread[] = Array.isArray(raw.chatThreads) ? raw.chatThreads.filter((t) => t && typeof t.id === "string" && Array.isArray(t.messages)).map((t) => ({
    id: t.id,
    title: typeof t.title === "string" ? t.title : "Chat",
    spaceId: typeof t.spaceId === "string" ? t.spaceId : raw.id!,
    messages: t.messages.filter((m) => m && typeof m.content === "string"),
    updatedAt: typeof t.updatedAt === "string" ? t.updatedAt : "",
  })) : [];
  return {
    id: raw.id,
    name: raw.name,
    accent: typeof raw.accent === "string" ? raw.accent : "browser-add",
    intensity: typeof raw.intensity === "number" ? Math.min(1, Math.max(0, raw.intensity)) : 0.5,
    tabs,
    activeTabId,
    vaultPath: typeof raw.vaultPath === "string" ? raw.vaultPath : undefined,
    contextChips: chips,
    chat,
    chatThreads,
    activeChatId: typeof raw.activeChatId === "string" ? raw.activeChatId : null,
    savedSplits: Array.isArray(raw.savedSplits) ? raw.savedSplits.filter((sp) => sp && typeof sp.id === "string" && Array.isArray(sp.panes)).map(parseSplit) : [],
    tabGroups: Array.isArray(raw.tabGroups) ? raw.tabGroups.filter((g) => g && typeof g.id === "string" && typeof g.name === "string").map((g) => ({ id: g.id, name: g.name, color: typeof g.color === "string" ? g.color : "primary", parentId: typeof g.parentId === "string" ? g.parentId : null, collapsed: !!g.collapsed })) : [],
    split: {
      id: split.id,
      name: typeof split.name === "string" ? split.name : "Split 1",
      theme: typeof split.theme === "string" ? split.theme : null,
      layout:
        Array.isArray(split.layout) && split.layout.length === panes.length
          ? split.layout.map(Number)
          : panes.map(() => 1),
      panes,
    },
  };
}

export function parseState(raw: string): BrowserState | null {
  try {
    const data = JSON.parse(raw) as Partial<BrowserState>;
    if (!data || data.version !== 1 || !Array.isArray(data.spaces)) return null;
    const spaces = data.spaces.map(parseSpace).filter((s): s is Space => s !== null);
    if (spaces.length === 0) return null;
    const history: HistoryEntry[] = Array.isArray(data.history)
      ? data.history
          .filter((h) => h && typeof h.url === "string")
          .map((h) => ({
            url: h.url,
            title: typeof h.title === "string" ? h.title : "",
            visitedAt: typeof h.visitedAt === "string" ? h.visitedAt : "",
          }))
      : [];
    const activeSpaceId = spaces.some((s) => s.id === data.activeSpaceId)
      ? (data.activeSpaceId as string)
      : spaces[0].id;
    return { version: 1, activeSpaceId, spaces, history };
  } catch {
    return null;
  }
}
