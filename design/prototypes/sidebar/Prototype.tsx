// Throwaway NSH prototype for the Phase 3 sidebar navigation experiment.
// Variants: Current (stacked baseline), A Pages menu, B Library tab, C Command-first.
// The prototype is not production code. It uses the app theme tokens and real NSH controls.
import { computed, keymap, mount, reduceMotion, Scroll, setColorScheme, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Icon, Input, Pressable, type IconNode } from "shadcn-nsh";

import "../../../src/theme/dia";
import { spaceSidebarFill, tokens } from "../../../src/ui/tokens";
import {
  BookOpen,
  ChevronDown,
  Download,
  FileText,
  Globe,
  History,
  Layers,
  ListChecks,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Settings,
  Share2,
  SquareSplitHorizontal,
  Trash2,
  X,
} from "../../../src/ui/icons";

type Variant = "current" | "pages" | "library" | "command";
type SpaceStyle = "row" | "menu";

interface WikiDoc {
  path: string;
  title: string;
  type: string;
  body: string;
}

interface NoteDoc {
  path: string;
  title: string;
  body: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatThread {
  id: string;
  title: string;
  messages: ChatMessage[];
}

interface SourceDoc {
  path: string;
  title: string;
  status: "inbox" | "ingested";
}

interface HistoryDoc {
  title: string;
  url: string;
}

interface DownloadDoc {
  filename: string;
  state: string;
}

interface SavedSplit {
  id: string;
  name: string;
  panes: number;
}

interface PTab {
  id: string;
  kind: "web" | "note" | "chat" | "page";
  title: string;
  page?: string;
  target?: string;
  url?: string;
  archived?: string;
  pinned?: boolean;
}

interface PSpace {
  id: string;
  name: string;
  accent: string;
  tabs: PTab[];
  activeTabId: string;
  splitName: string;
  panes: number;
  savedSplits: SavedSplit[];
  wiki: WikiDoc[];
  notes: NoteDoc[];
  chats: ChatThread[];
  sources: SourceDoc[];
  lint: string[];
  recents: HistoryDoc[];
  downloads: DownloadDoc[];
}

interface PaneOverride {
  page: string;
  title: string;
  target?: string;
}

let idCounter = 100;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

const variant = signal<Variant>("current");
const showBrand = signal(true);
const compactDensity = signal(false);
const spaceStyle = signal<SpaceStyle>("row");
const sidebarVisible = signal(true);
const activeSpaceId = signal("space-work");
const spaces = signal<PSpace[]>([]);
const paneOverride = signal<PaneOverride | null>(null);
const selectedSourcePath = signal("");
const captured = signal<{ title: string; path: string } | null>({
  title: "Example Domain",
  path: "vault/raw/example-domain-20261217T040000Z.md",
});
const captureError = signal("");
const captureCardVisible = signal(false);
const pagesMenuOpen = signal(false);
const spaceMenuOpen = signal(false);
const addMenuOpen = signal(false);
const paletteOpen = signal(false);
const commandQuery = signal("");
const settingsModalOpen = signal(false);
const splitRenameOpen = signal(false);
const splitRenameDraft = signal("");
const spaceRenameOpen = signal(false);
const spaceRenameDraft = signal("");
const themeMode = signal<"system" | "light" | "dark">("light");
const splitTheme = signal<string | null>(null);
const noteDraftPath = signal("");
const noteDraftTitle = signal("");
const noteDraftBody = signal("");
const noteSaved = signal("");
const chatDraft = signal("");
const chatSent = signal("");
const downloadNotice = signal("");
const shortcutsReady = signal(false);
const actionsLog = signal<string>("");

function workSpace(withLibrary: boolean): PSpace {
  const tabs: PTab[] = [];
  if (withLibrary) tabs.push({ id: "tab-library-work", kind: "page", page: "library", title: "Library", pinned: true });
  tabs.push(
    { id: "tab-web-example", kind: "web", title: "Example Domain", url: "https://example.com/" },
    { id: "tab-web-webkit", kind: "web", title: "WebKit - Wikipedia", url: "https://en.wikipedia.org/wiki/WebKit" },
    { id: "tab-chat-webkit", kind: "chat", title: "WebKit notes", target: "chat-webkit" },
    { id: "tab-note-field", kind: "note", title: "Field notes", target: "notes/field-notes.md" },
  );
  return {
    id: "space-work",
    name: "Work",
    accent: "browser-add",
    tabs,
    activeTabId: "tab-web-example",
    splitName: "Research split",
    panes: 2,
    savedSplits: [
      { id: "split-reading", name: "Reading", panes: 3 },
      { id: "split-research", name: "Research split", panes: 2 },
    ],
    wiki: [
      { path: "wiki/reserved-documentation-domains.md", title: "Reserved Documentation Domains", type: "concept", body: "example.com, example.org, and example.net are reserved for documentation examples. The page states they are not services and should not be used for testing or monitoring." },
      { path: "wiki/example-domain.md", title: "Example Domain", type: "source", body: "Example Domain is the IANA-reserved documentation domain. It exists for examples without permission and is explicitly not a service." },
      { path: "wiki/placeholder-host.md", title: "Placeholder Host or Dependency", type: "synthesis", body: "A synthesis of where a placeholder host belongs in docs and where it does not belong in tests or monitoring." },
    ],
    notes: [
      { path: "notes/field-notes.md", title: "Field notes", body: "# Field notes\n\nOpen questions about WebKit and the graph." },
      { path: "notes/reading-list.md", title: "Reading list", body: "# Reading list\n\n- WebKit architecture\n- Wiki graph layout" },
    ],
    chats: [
      { id: "chat-webkit", title: "WebKit notes", messages: [{ role: "user", content: "What does the page say?" }, { role: "assistant", content: "WebKit is the browser engine used by Safari." }] },
      { id: "chat-example", title: "Example domain summary", messages: [{ role: "user", content: "Summarize Example Domain." }, { role: "assistant", content: "example.com is reserved for documentation examples." }] },
    ],
    sources: [
      { path: "vault/raw/example-domain-20261217T040000Z.md", title: "Example Domain", status: "ingested" },
      { path: "vault/raw/webkit-wikipedia-20261217T040100Z.md", title: "WebKit - Wikipedia", status: "inbox" },
    ],
    lint: ["orphan wiki/example-domain.md has no incoming links", "missing page Index linked from wiki/example-domain.md", "stale claim in wiki/placeholder-host.md"],
    recents: [
      { title: "Example Domain", url: "https://example.com/" },
      { title: "WebKit - Wikipedia", url: "https://en.wikipedia.org/wiki/WebKit" },
      { title: "MDN Web Docs", url: "https://developer.mozilla.org/" },
      { title: "Hacker News", url: "https://news.ycombinator.com/" },
    ],
    downloads: [
      { filename: "webkit-notes.pdf", state: "finished" },
      { filename: "graph.json", state: "finished" },
    ],
  };
}

function researchSpace(withLibrary: boolean): PSpace {
  const tabs: PTab[] = [];
  if (withLibrary) tabs.push({ id: "tab-library-research", kind: "page", page: "library", title: "Library", pinned: true });
  tabs.push(
    { id: "tab-research-web", kind: "web", title: "Example Domain", url: "https://example.com/" },
    { id: "tab-research-note", kind: "note", title: "Research log", target: "notes/research-log.md" },
    { id: "tab-research-chat", kind: "chat", title: "Paper chat", target: "chat-paper" },
  );
  return {
    id: "space-research",
    name: "Research",
    accent: "chart-4",
    tabs,
    activeTabId: "tab-research-web",
    splitName: "Split 1",
    panes: 1,
    savedSplits: [],
    wiki: [
      { path: "wiki/graph-memory.md", title: "Graph Memory", type: "concept", body: "Graph memory connects pages through links and context chips." },
      { path: "wiki/dia-sidebar.md", title: "Dia Sidebar Study", type: "source", body: "Dia keeps a compact tab list and switches Spaces with a horizontal swipe over the sidebar." },
    ],
    notes: [{ path: "notes/research-log.md", title: "Research log", body: "# Research log\n\nSpace switching notes." }],
    chats: [{ id: "chat-paper", title: "Paper chat", messages: [{ role: "user", content: "What is graph memory?" }, { role: "assistant", content: "Graph memory links pages through references." }] }],
    sources: [{ path: "vault/raw/graph-memory-paper.md", title: "Graph Memory Paper", status: "inbox" }],
    lint: ["orphan wiki/graph-memory.md has no links"],
    recents: [{ title: "Graph Memory Paper", url: "https://example.org/paper" }],
    downloads: [{ filename: "paper.pdf", state: "finished" }],
  };
}

function resetState(nextVariant: Variant = variant()) {
  variant.set(nextVariant);
  const withLibrary = nextVariant === "library";
  spaces.set([workSpace(withLibrary), researchSpace(withLibrary)]);
  activeSpaceId.set("space-work");
  paneOverride.set(null);
  selectedSourcePath.set("vault/raw/example-domain-20261217T040000Z.md");
  captured.set({ title: "Example Domain", path: "vault/raw/example-domain-20261217T040000Z.md" });
  captureError.set("");
  captureCardVisible.set(false);
  pagesMenuOpen.set(false);
  spaceMenuOpen.set(false);
  addMenuOpen.set(false);
  paletteOpen.set(false);
  commandQuery.set("");
  settingsModalOpen.set(false);
  splitRenameOpen.set(false);
  spaceRenameOpen.set(false);
  splitTheme.set(null);
  noteDraftPath.set("");
  noteSaved.set("");
  chatDraft.set("");
  chatSent.set("");
  downloadNotice.set("");
  actionsLog.set("");
  themeMode.set("light");
  idCounter = 100;
}

resetState("current");

const activeSpace = computed(() => spaces().find((s) => s.id === activeSpaceId()) ?? spaces()[0]);
const activeTab = computed(() => {
  const sp = activeSpace();
  return sp.tabs.find((t) => t.id === sp.activeTabId) ?? sp.tabs[0];
});
const visibleTabs = computed(() => {
  const sp = activeSpace();
  if (variant() === "library") return sp.tabs;
  return sp.tabs.filter((t) => t.page !== "library");
});
const compact = () => compactDensity();
const rowHeight = () => (compact() ? 28 : 32);
const sidebarWidth = () => (compact() ? 200 : 220);

function mutateActiveSpace(fn: (sp: PSpace) => PSpace) {
  spaces.update((list) => list.map((sp) => (sp.id === activeSpaceId() ? fn(sp) : sp)));
}

function activateTab(tabId: string) {
  mutateActiveSpace((sp) => ({ ...sp, activeTabId: tabId }));
  paneOverride.set(null);
}

function openPageTab(page: string, title: string, target = "") {
  if (variant() === "current" && page !== "note" && page !== "chat" && page !== "web") {
    paneOverride.set({ page, title, target });
    return;
  }
  mutateActiveSpace((sp) => {
    const existing = sp.tabs.find((t) => t.kind === "page" && t.page === page && (t.target ?? "") === target);
    if (existing) return { ...sp, activeTabId: existing.id };
    const tab: PTab = { id: nextId("tab"), kind: "page", page, target, title };
    return { ...sp, tabs: [...sp.tabs, tab], activeTabId: tab.id };
  });
  paneOverride.set(null);
}

function openWebTab(title: string, url: string) {
  mutateActiveSpace((sp) => {
    const existing = sp.tabs.find((t) => t.kind === "web" && t.url === url);
    if (existing) return { ...sp, activeTabId: existing.id };
    const tab: PTab = { id: nextId("tab"), kind: "web", title, url };
    return { ...sp, tabs: [...sp.tabs, tab], activeTabId: tab.id };
  });
  paneOverride.set(null);
}

function openNoteTab(path: string, title: string) {
  mutateActiveSpace((sp) => {
    const existing = sp.tabs.find((t) => t.kind === "note" && t.target === path);
    if (existing) return { ...sp, activeTabId: existing.id };
    const tab: PTab = { id: nextId("tab"), kind: "note", title, target: path };
    return { ...sp, tabs: [...sp.tabs, tab], activeTabId: tab.id };
  });
  paneOverride.set(null);
}

function openChatTab(threadId: string, title: string) {
  mutateActiveSpace((sp) => {
    const existing = sp.tabs.find((t) => t.kind === "chat" && t.target === threadId);
    if (existing) return { ...sp, activeTabId: existing.id };
    const tab: PTab = { id: nextId("tab"), kind: "chat", title, target: threadId };
    return { ...sp, tabs: [...sp.tabs, tab], activeTabId: tab.id };
  });
  paneOverride.set(null);
}

function openWikiIndex() {
  openPageTab("wiki-index", "Wiki");
}

function openWikiPage(path: string) {
  const page = activeSpace().wiki.find((p) => p.path === path);
  if (!page) return;
  if (variant() === "current") {
    paneOverride.set({ page: "wiki-page", title: page.title, target: path });
    return;
  }
  openPageTab("wiki-page", page.title, path);
}

function openSources(selected = selectedSourcePath()) {
  selectedSourcePath.set(selected);
  if (variant() === "current") {
    paneOverride.set({ page: "sources", title: "Sources", target: selected });
    return;
  }
  openPageTab("sources", "Sources");
}

function openLint() {
  if (variant() === "current") {
    paneOverride.set({ page: "lint", title: "Lint" });
    return;
  }
  openPageTab("lint", "Lint");
}

function openGraph() {
  if (variant() === "current") {
    paneOverride.set({ page: "graph", title: "Graph" });
    return;
  }
  openPageTab("graph", "Graph");
}

function openSplits() {
  openPageTab("splits", "Splits");
}

function openRecents() {
  openPageTab("recents", "Recents");
}

function openDownloads() {
  openPageTab("downloads", "Downloads");
}

function openNotesIndex() {
  openPageTab("notes-index", "Notes");
}

function openChatList() {
  openPageTab("chat-list", "Chat");
}

function openSettings() {
  if (variant() === "current") {
    settingsModalOpen.set(true);
    return;
  }
  openPageTab("settings", "Settings");
}

function openLibrary() {
  const sp = activeSpace();
  const lib = sp.tabs.find((t) => t.page === "library");
  if (lib) {
    activateTab(lib.id);
  } else {
    openPageTab("library", "Library");
  }
}

function newWebTab() {
  const tab: PTab = { id: nextId("tab"), kind: "web", title: "New tab", url: "https://example.com/" };
  mutateActiveSpace((sp) => ({ ...sp, tabs: [...sp.tabs, tab], activeTabId: tab.id }));
  paneOverride.set(null);
}

function newNote() {
  const path = `notes/new-note-${nextId("n")}.md`;
  const title = "New note";
  mutateActiveSpace((sp) => ({ ...sp, notes: [...sp.notes, { path, title, body: "# New note\n" }] }));
  openNoteTab(path, title);
}

function newChat() {
  const id = nextId("chat");
  const thread: ChatThread = { id, title: "New chat", messages: [] };
  mutateActiveSpace((sp) => ({ ...sp, chats: [...sp.chats, thread] }));
  openChatTab(id, "New chat");
}

function addPane() {
  mutateActiveSpace((sp) => ({ ...sp, panes: Math.min(4, sp.panes + 1) }));
}

function closeTab(tabId: string) {
  mutateActiveSpace((sp) => {
    const tab = sp.tabs.find((t) => t.id === tabId);
    if (!tab || tab.page === "library" || sp.tabs.length <= 1) return sp;
    const idx = sp.tabs.findIndex((t) => t.id === tabId);
    const remaining = sp.tabs.filter((t) => t.id !== tabId);
    const nextActive = sp.activeTabId === tabId ? remaining[Math.min(idx, remaining.length - 1)].id : sp.activeTabId;
    return { ...sp, tabs: remaining, activeTabId: nextActive };
  });
  paneOverride.set(null);
}

function toggleArchive(tabId: string) {
  mutateActiveSpace((sp) => ({
    ...sp,
    tabs: sp.tabs.map((t) => (t.id === tabId ? { ...t, archived: t.archived ? undefined : new Date().toISOString() } : t)),
  }));
}

function saveSplit() {
  mutateActiveSpace((sp) => {
    const existing = sp.savedSplits.find((s) => s.name === sp.splitName);
    const saved: SavedSplit = { id: existing?.id ?? nextId("split"), name: sp.splitName, panes: sp.panes };
    return {
      ...sp,
      savedSplits: existing ? sp.savedSplits.map((s) => (s.id === existing.id ? saved : s)) : [...sp.savedSplits, saved],
    };
  });
}

function openSavedSplit(id: string) {
  mutateActiveSpace((sp) => {
    const target = sp.savedSplits.find((s) => s.id === id);
    if (!target) return sp;
    const previous: SavedSplit = { id: target.id, name: sp.splitName, panes: sp.panes };
    return {
      ...sp,
      splitName: target.name,
      panes: target.panes,
      savedSplits: sp.savedSplits.map((s) => (s.id === id ? previous : s)),
    };
  });
}

function deleteSavedSplit(id: string) {
  mutateActiveSpace((sp) => ({ ...sp, savedSplits: sp.savedSplits.filter((s) => s.id !== id) }));
}

function renameSplit(name: string) {
  mutateActiveSpace((sp) => ({ ...sp, splitName: name.trim() || sp.splitName }));
}

function switchSpace(id: string) {
  if (!spaces().some((s) => s.id === id)) return;
  activeSpaceId.set(id);
  paneOverride.set(null);
  spaceMenuOpen.set(false);
  pagesMenuOpen.set(false);
  addMenuOpen.set(false);
  noteDraftPath.set("");
  noteSaved.set("");
  chatSent.set("");
  downloadNotice.set("");
}

function addSpace() {
  const count = spaces().length + 1;
  const sp: PSpace = {
    id: nextId("space"),
    name: `Space ${count}`,
    accent: "success",
    tabs: [{ id: nextId("tab"), kind: "web", title: "New tab", url: "https://example.com/" }],
    activeTabId: "",
    splitName: "Split 1",
    panes: 1,
    savedSplits: [],
    wiki: [],
    notes: [],
    chats: [],
    sources: [],
    lint: [],
    recents: [],
    downloads: [],
  };
  sp.activeTabId = sp.tabs[0].id;
  spaces.update((list) => [...list, sp]);
  activeSpaceId.set(sp.id);
  spaceMenuOpen.set(false);
}

function deleteActiveSpace() {
  if (spaces().length <= 1) return;
  const remaining = spaces().filter((s) => s.id !== activeSpaceId());
  spaces.set(remaining);
  activeSpaceId.set(remaining[0].id);
  spaceMenuOpen.set(false);
}

function renameActiveSpace(name: string) {
  mutateActiveSpace((sp) => ({ ...sp, name: name.trim() || sp.name }));
}

function capturePage() {
  const tab = activeTab();
  const title = tab.kind === "web" ? tab.title : "Example Domain";
  const path = `vault/raw/${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${nextId("cap")}.md`;
  mutateActiveSpace((sp) => {
    const exists = sp.sources.some((s) => s.path === path);
    return exists ? sp : { ...sp, sources: [...sp.sources, { path, title, status: "inbox" }] };
  });
  captured.set({ title, path });
  selectedSourcePath.set(path);
  captureError.set("");
  captureCardVisible.set(true);
}

function openPalette() {
  paletteOpen.set(true);
  commandQuery.set("");
  pagesMenuOpen.set(false);
  spaceMenuOpen.set(false);
  addMenuOpen.set(false);
}

interface CommandItem {
  id: string;
  label: string;
  run: () => void;
}

const commands = computed<CommandItem[]>(() => {
  const sp = activeSpace();
  const out: CommandItem[] = [
    { id: "open-wiki", label: "Open Wiki", run: () => openWikiIndex() },
    { id: "open-notes", label: "Open Notes", run: () => openNotesIndex() },
    { id: "open-chat", label: "Open Chat", run: () => openChatList() },
    { id: "open-splits", label: "Open Splits", run: () => openSplits() },
    { id: "open-recents", label: "Open Recents", run: () => openRecents() },
    { id: "open-downloads", label: "Open Downloads", run: () => openDownloads() },
    { id: "open-sources", label: "Open Sources", run: () => openSources() },
    { id: "open-lint", label: "Open Lint", run: () => openLint() },
    { id: "open-graph", label: "Open Graph", run: () => openGraph() },
    { id: "open-settings", label: "Open Settings", run: () => openSettings() },
  ];
  for (const page of sp.wiki) out.push({ id: `wiki-${page.path}`, label: `Open Wiki page ${page.title}`, run: () => openWikiPage(page.path) });
  for (const note of sp.notes) out.push({ id: `note-${note.path}`, label: `Open Note ${note.title}`, run: () => openNoteTab(note.path, note.title) });
  for (const chat of sp.chats) out.push({ id: `chat-${chat.id}`, label: `Open Chat ${chat.title}`, run: () => openChatTab(chat.id, chat.title) });
  for (const s of spaces()) out.push({ id: `space-${s.id}`, label: `Switch to ${s.name}`, run: () => switchSpace(s.id) });
  out.push({ id: "theme-system", label: "Theme System", run: () => setTheme("system") });
  out.push({ id: "theme-light", label: "Theme Light", run: () => setTheme("light") });
  out.push({ id: "theme-dark", label: "Theme Dark", run: () => setTheme("dark") });
  out.push({ id: "new-tab", label: "New tab", run: () => newWebTab() });
  out.push({ id: "new-note", label: "New note", run: () => newNote() });
  out.push({ id: "new-chat", label: "New chat", run: () => newChat() });
  out.push({ id: "new-split", label: "New Split", run: () => addPane() });
  out.push({ id: "capture", label: "Capture page", run: () => capturePage() });
  return out;
});

const filteredCommands = computed(() => {
  const q = commandQuery().trim().toLowerCase();
  if (!q) return commands();
  return commands().filter((c) => c.label.toLowerCase().includes(q));
});

function runCommand(item: CommandItem) {
  paletteOpen.set(false);
  commandQuery.set("");
  item.run();
}

function setTheme(mode: "system" | "light" | "dark") {
  themeMode.set(mode);
  setColorScheme(mode);
}

if (!shortcutsReady()) {
  shortcutsReady.set(true);
  keymap.bind("mod+k", () => {
    if (paletteOpen()) paletteOpen.set(false);
    else openPalette();
  });
  keymap.bind("escape", () => {
    paletteOpen.set(false);
    pagesMenuOpen.set(false);
    spaceMenuOpen.set(false);
    addMenuOpen.set(false);
    settingsModalOpen.set(false);
    splitRenameOpen.set(false);
    spaceRenameOpen.set(false);
  });
  keymap.bind("mod+t", () => newWebTab());
  keymap.bind("mod+1", () => switchSpace("space-work"));
  keymap.bind("mod+2", () => switchSpace("space-research"));
}

function focusRing() {
  return {
    outlineWidth: 3,
    outlineColor: tokens().ring,
    outlineStyle: "solid" as const,
    outlineOffset: 1,
  };
}

function Btn(props: {
  text: string;
  label?: string;
  onPress: () => void;
  primary?: boolean;
  selected?: boolean;
  disabled?: boolean;
  testID?: string;
  destructive?: boolean;
  small?: boolean;
}) {
  const bg = () => (props.destructive ? tokens().destructive : props.primary ? tokens().primary : props.selected ? tokens().accent : tokens().secondary);
  const ink = () => (props.destructive || props.primary ? tokens()["primary-foreground"] : tokens().foreground);
  return (
    <Pressable
      testID={props.testID}
      accessibilityLabel={props.label ?? props.text}
      accessibilityState={{ selected: !!props.selected, disabled: !!props.disabled }}
      disabled={!!props.disabled}
      onPress={props.onPress}
      class="items-center justify-center px-2"
      style={{
        minHeight: props.small ? 24 : 28,
        borderRadius: 6,
        backgroundColor: bg(),
        opacity: props.disabled ? 0.45 : 1,
        flexShrink: 0,
      }}
      hoverStyle={props.disabled ? {} : { opacity: 0.88 }}
      activeStyle={props.disabled ? {} : { opacity: 0.75, scale: reduceMotion() ? 1 : 0.97 }}
      focusVisibleStyle={focusRing()}
    >
      <Text style={{ color: ink(), fontSize: 12, fontWeight: 600, numberOfLines: 1 }}>{props.text}</Text>
    </Pressable>
  );
}

function IconBtn(props: { icon: IconNode; label: string; onPress: () => void; testID?: string; tint?: string }) {
  return (
    <Pressable
      testID={props.testID}
      accessibilityLabel={props.label}
      onPress={props.onPress}
      class="items-center justify-center"
      style={{ width: 24, height: 28, borderRadius: 6, flexShrink: 0 }}
      hoverStyle={{ backgroundColor: tokens()["browser-sidebar-hover"] }}
      activeStyle={{ backgroundColor: tokens()["browser-sidebar-hover"], opacity: 0.8 }}
      focusVisibleStyle={focusRing()}
    >
      <Icon icon={props.icon} size={13} tint={props.tint ?? tokens()["browser-sidebar-muted"]} />
    </Pressable>
  );
}

function Row(props: {
  label: string;
  accessibilityLabel?: string;
  detail?: string;
  icon?: IconNode;
  selected?: boolean;
  onPress?: () => void;
  testID?: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityState={{ selected: !!props.selected, disabled: !!props.disabled }}
      onPress={props.onPress}
      disabled={!!props.disabled}
      class="flex-row items-center gap-2 px-2"
      style={{
        minHeight: rowHeight(),
        borderRadius: 8,
        backgroundColor: props.selected ? tokens()["browser-sidebar-selected"] : "transparent",
        opacity: props.disabled ? 0.5 : 1,
      }}
      hoverStyle={{ backgroundColor: props.selected ? tokens()["browser-sidebar-selected"] : tokens()["browser-sidebar-hover"] }}
      activeStyle={{ backgroundColor: tokens()["browser-sidebar-hover"], opacity: 0.85 }}
      focusVisibleStyle={focusRing()}
    >
      {props.icon ? (
        <View class="items-center justify-center" style={{ width: 16, height: 16 }}>
          <Icon icon={props.icon} size={15} tint={props.selected ? tokens()["browser-sidebar-selected-foreground"] : tokens()["browser-sidebar-foreground"]} />
        </View>
      ) : null}
      <Text
        class="flex-1"
        style={{
          color: props.selected ? tokens()["browser-sidebar-selected-foreground"] : tokens()["browser-sidebar-foreground"],
          fontSize: 14,
          numberOfLines: 1,
          textOverflow: "ellipsis",
          minWidth: 0,
        }}
      >
        {props.label}
      </Text>
      {props.detail ? (
        <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 12, flexShrink: 0 }}>{props.detail}</Text>
      ) : null}
    </Pressable>
  );
}

function SectionLabel(props: { label: string }) {
  return (
    <Text role="header" class="px-2 pt-3 pb-1" style={{ color: tokens()["browser-sidebar-muted"], fontSize: 12, fontWeight: 600, letterSpacing: 0.4 }}>
      {props.label.toUpperCase()}
    </Text>
  );
}

function PanelRow(props: { label: string; accessibilityLabel?: string; onPress: () => void; icon?: IconNode; selected?: boolean }) {
  return (
    <Pressable
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityState={{ selected: !!props.selected }}
      onPress={props.onPress}
      class="flex-row items-center gap-2 px-2"
      style={{ minHeight: 32, borderRadius: 6, backgroundColor: props.selected ? tokens().accent : "transparent" }}
      hoverStyle={{ backgroundColor: tokens().accent }}
      activeStyle={{ backgroundColor: tokens().accent, opacity: 0.8 }}
      focusVisibleStyle={focusRing()}
    >
      {props.icon ? <Icon icon={props.icon} size={14} tint={tokens()["muted-foreground"]} /> : null}
      <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 13, numberOfLines: 1 }}>{props.label}</Text>
    </Pressable>
  );
}

function tabIcon(tab: PTab): IconNode {
  if (tab.kind === "web") return Globe;
  if (tab.kind === "note") return FileText;
  if (tab.kind === "chat") return MessageSquare;
  if (tab.page === "library") return Layers;
  if (tab.page === "settings") return Settings;
  if (tab.page === "downloads") return Download;
  if (tab.page === "recents") return History;
  if (tab.page === "splits") return SquareSplitHorizontal;
  if (tab.page === "lint") return ListChecks;
  if (tab.page === "graph") return Share2;
  if (tab.page === "notes-index" || tab.page === "note") return FileText;
  if (tab.page === "chat-list" || tab.page === "chat") return MessageSquare;
  return BookOpen;
}

function SidebarHeader() {
  return (
    <View
      testID="sidebar-header"
      class="flex-row items-center gap-2 px-3"
      style={{ height: 36, borderBottomWidth: 1, borderBottomColor: tokens().border, flexShrink: 0 }}
    >
      <If when={showBrand()}>
        <Text style={{ color: tokens()["browser-sidebar-foreground"], fontSize: 14, fontWeight: 600 }}>ArcNote</Text>
      </If>
      <View class="flex-1" />
      <If when={variant() === "pages"}>
        <Btn
          text="Pages"
          label="Pages"
          small
          selected={pagesMenuOpen()}
          onPress={() => {
            pagesMenuOpen.update((v) => !v);
            spaceMenuOpen.set(false);
            addMenuOpen.set(false);
          }}
        />
      </If>
      <If when={variant() === "command"}>
        <IconBtn icon={Search} label="Search commands" onPress={() => openPalette()} />
      </If>
      <If when={spaceStyle() === "menu"}>
        <Btn text={activeSpace().name} label="Switch Space" small selected={spaceMenuOpen()} onPress={() => spaceMenuOpen.update((v) => !v)} />
      </If>
      <IconBtn icon={SquareSplitHorizontal} label="Toggle sidebar" onPress={() => sidebarVisible.update((v) => !v)} tint={tokens()["browser-sidebar-foreground"]} />
    </View>
  );
}

function SpaceMenuPanel() {
  return (
    <View
      testID="space-menu"
      class="gap-1 rounded-lg border border-border p-1"
      style={{ marginHorizontal: 8, marginTop: 4, backgroundColor: tokens().popover, borderColor: tokens().border, zIndex: 20 }}
    >
      <Each of={spaces()}>
        {(s) => (
          <PanelRow
            label={s().name}
            accessibilityLabel={`Switch to ${s().name}`}
            icon={Layers}
            selected={s().id === activeSpaceId()}
            onPress={() => switchSpace(s().id)}
          />
        )}
      </Each>
      <PanelRow
        label="Rename this Space"
        accessibilityLabel={`Rename ${activeSpace().name}`}
        icon={Pencil}
        onPress={() => {
          spaceRenameDraft.set(activeSpace().name);
          spaceRenameOpen.set(true);
          spaceMenuOpen.set(false);
        }}
      />
      <PanelRow label="New Space" icon={Plus} onPress={() => addSpace()} />
      <If when={spaces().length > 1}>
        <PanelRow label="Delete this Space" icon={Trash2} onPress={() => deleteActiveSpace()} />
      </If>
    </View>
  );
}

function SpaceSwitcher() {
  const sp = computed(() => activeSpace());
  return (
    <View>
      <If when={spaceStyle() === "row"}>
        <View class="px-2 pt-1">
          <Pressable
            accessibilityLabel="Switch Space"
            accessibilityState={{ expanded: spaceMenuOpen() }}
            onPress={() => {
              spaceMenuOpen.update((v) => !v);
              pagesMenuOpen.set(false);
            }}
            class="flex-row items-center gap-2 px-2"
            style={{ height: 36, borderRadius: 10, backgroundColor: tokens()["browser-sidebar-selected"] }}
            hoverStyle={{ backgroundColor: tokens()["browser-sidebar-hover"] }}
            activeStyle={{ backgroundColor: tokens()["browser-sidebar-hover"], opacity: 0.85 }}
            focusVisibleStyle={focusRing()}
          >
            <View style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: tokens()[sp().accent] ?? tokens()["browser-add"] }} />
            <Text class="flex-1" style={{ color: tokens()["browser-sidebar-selected-foreground"], fontSize: 14, fontWeight: 600, numberOfLines: 1 }}>
              {sp().name}
            </Text>
            <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 12 }}>{`${sp().tabs.length} ${sp().tabs.length === 1 ? "tab" : "tabs"}`}</Text>
            <Icon icon={ChevronDown} size={13} tint={tokens()["browser-sidebar-muted"]} />
          </Pressable>
        </View>
      </If>
      <If when={spaceMenuOpen()}>
        <SpaceMenuPanel />
      </If>
      <If when={spaceRenameOpen()}>
        <View class="gap-2 px-3 py-2" style={{ backgroundColor: tokens().popover, marginHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: tokens().border }}>
          <Text style={{ color: tokens().foreground, fontSize: 12 }}>Rename Space</Text>
          <Input
            autoFocus
            accessibilityLabel="Space name"
            value={spaceRenameDraft()}
            onValueChange={(v: string) => spaceRenameDraft.set(v)}
            onSubmit={(e: { text: string }) => {
              renameActiveSpace(e.text);
              spaceRenameOpen.set(false);
            }}
          />
          <View class="flex-row justify-end gap-2">
            <Btn text="Cancel" label="Cancel rename" onPress={() => spaceRenameOpen.set(false)} />
            <Btn
              text="Save"
              label="Save name"
              primary
              onPress={() => {
                renameActiveSpace(spaceRenameDraft());
                spaceRenameOpen.set(false);
              }}
            />
          </View>
        </View>
      </If>
    </View>
  );
}

function PagesMenuPanel() {
  const pages: Array<[string, string, () => void]> = [
    ["Wiki", "wiki-index", () => openWikiIndex()],
    ["Notes", "notes-index", () => openNotesIndex()],
    ["Chat", "chat-list", () => openChatList()],
    ["Splits", "splits", () => openSplits()],
    ["Recents", "recents", () => openRecents()],
    ["Downloads", "downloads", () => openDownloads()],
    ["Sources", "sources", () => openSources()],
    ["Lint", "lint", () => openLint()],
    ["Graph", "graph", () => openGraph()],
    ["Settings", "settings", () => openSettings()],
  ];
  return (
    <View
      testID="pages-menu"
      class="gap-1 rounded-lg border p-1"
      style={{ marginHorizontal: 8, marginTop: 4, backgroundColor: tokens().popover, borderColor: tokens().border, zIndex: 20 }}
    >
      <Each of={pages}>
        {(item) => (
          <PanelRow
            label={item()[0]}
            accessibilityLabel={`Pages menu ${item()[0]}`}
            icon={BookOpen}
            onPress={() => {
              pagesMenuOpen.set(false);
              item()[2]();
            }}
          />
        )}
      </Each>
    </View>
  );
}

function TabsList() {
  return (
    <View class="px-2">
      <If when={variant() === "current"}>
        <View class="flex-row items-center gap-1 px-2 pb-1">
          <SectionLabel label="Tabs" />
          <View class="flex-1" />
          <Btn text="Auto-archive" label="Auto-archive old tabs" small onPress={() => actionsLog.set("auto-archive")} />
        </View>
      </If>
      <If when={variant() !== "current"}>
        <Text role="header" class="px-2 pt-2 pb-1" style={{ color: tokens()["browser-sidebar-muted"], fontSize: 12, fontWeight: 600, letterSpacing: 0.4 }}>TABS</Text>
      </If>
      <Each of={visibleTabs()} key={(tab) => tab.id}>
        {(tab, index) => (
          <View class="flex-row items-center gap-1">
            <View class="flex-1" style={{ minWidth: 0 }}>
              <Row
                testID={`tab-${index()}`}
                label={tab().title}
                detail={tab().archived ? "archived" : tab().pinned ? "pinned" : undefined}
                icon={tabIcon(tab())}
                selected={activeTab().id === tab().id}
                onPress={() => activateTab(tab().id)}
              />
            </View>
            <If when={tab().page !== "library"}>
              <IconBtn
                testID={`archive-tab-${index()}`}
                icon={tab().archived ? History : Download}
                label={tab().archived ? `Restore ${tab().title}` : `Archive ${tab().title}`}
                onPress={() => toggleArchive(tab().id)}
              />
              <IconBtn
                testID={`close-tab-${index()}`}
                icon={X}
                label={`Close ${tab().title}`}
                onPress={() => closeTab(tab().id)}
              />
            </If>
          </View>
        )}
      </Each>
    </View>
  );
}

function CurrentSidebarBlocks() {
  const sp = computed(() => activeSpace());
  return (
    <View class="px-2">
      <View class="flex-row gap-2 px-3 pt-3">
        <Btn text="Search" label="Search" testID="quick-search" small onPress={() => openPalette()} />
        <Btn text="New tab" label="Open new tab" testID="quick-new-tab" small onPress={() => newWebTab()} />
        <Btn text="Split" label="New Split" testID="quick-new-split" small onPress={() => addPane()} />
        <Btn text="Capture" label="Capture" testID="quick-capture" small onPress={() => capturePage()} />
      </View>

      <TabsList />

      <If when={sp().recents.length > 0}>
        <SectionLabel label="Recents" />
        <Each of={sp().recents.slice(0, 4)}>
          {(h, index) => <Row testID={`recent-${index()}`} accessibilityLabel={`Recent ${h().title}`} label={h().title} icon={History} onPress={() => openWebTab(h().title, h().url)} />}
        </Each>
      </If>

      <SectionLabel label="Splits" />
      <View testID="current-split" role="text" accessibilityLabel={`Current Split ${sp().splitName}`} class="flex-row items-center gap-2 px-2" style={{ minHeight: rowHeight() }}>
        <Icon icon={SquareSplitHorizontal} size={15} tint={tokens()["browser-sidebar-foreground"]} />
        <Text class="flex-1" style={{ color: tokens()["browser-sidebar-foreground"], fontSize: 14, numberOfLines: 1 }}>{sp().splitName}</Text>
      </View>
      <View class="flex-row flex-wrap gap-1 px-2 pb-1">
        <Btn text="Save Split" label="Save Split" small onPress={() => saveSplit()} />
        <Btn text="Gather context" label="Gather Split context" small onPress={() => actionsLog.set("gather-context")} />
        <Btn
          text="Rename Split"
          label="Rename Split"
          small
          onPress={() => {
            splitRenameDraft.set(sp().splitName);
            splitRenameOpen.set(true);
          }}
        />
      </View>
      <Each of={sp().savedSplits}>
        {(saved, index) => (
          <View class="flex-row items-center gap-1 px-2">
            <View class="flex-1">
              <Row
                testID={`sidebar-saved-split-${index()}`}
                label={`Saved Split ${saved().name}`}
                detail={`${saved().panes} ${saved().panes === 1 ? "pane" : "panes"}`}
                icon={SquareSplitHorizontal}
                onPress={() => openSavedSplit(saved().id)}
              />
            </View>
            <IconBtn icon={X} label={`Delete Split ${saved().name}`} onPress={() => deleteSavedSplit(saved().id)} />
          </View>
        )}
      </Each>
      <View class="flex-row gap-2 px-2 py-1">
        <Each of={["Blue", "Rose", "Violet", "Green"]}>
          {(name) => (
            <Btn
              text={name()}
              label={`Split theme ${name()}`}
              small
              selected={splitTheme() === name().toLowerCase()}
              onPress={() => splitTheme.set(splitTheme() === name().toLowerCase() ? null : name().toLowerCase())}
            />
          )}
        </Each>
      </View>

      <SectionLabel label="Wiki" />
      <Row label="Index" icon={BookOpen} onPress={() => openWikiIndex()} />
      <Row label="Sources" detail={String(sp().sources.length)} icon={FileText} onPress={() => openSources()} />
      <Row label="Lint" detail={String(sp().lint.length)} icon={ListChecks} onPress={() => openLint()} />
      <Row label="Graph" icon={Share2} onPress={() => openGraph()} />
      <Each of={sp().wiki.slice(0, 6)}>
        {(p, index) => <Row testID={`sidebar-wiki-${index()}`} label={p().title} icon={BookOpen} onPress={() => openWikiPage(p().path)} />}
      </Each>

      <SectionLabel label="Notes" />
      <Row testID="sidebar-new-note" label="New note" icon={Plus} onPress={() => newNote()} />
      <Each of={sp().notes}>
        {(n, index) => <Row testID={`sidebar-note-${index()}`} label={n().title} icon={FileText} onPress={() => openNoteTab(n().path, n().title)} />}
      </Each>

      <SectionLabel label="Chat" />
      <Row testID="sidebar-new-chat" label="New chat" icon={MessageSquare} onPress={() => newChat()} />
      <Each of={sp().chats.slice(-5).reverse()}>
        {(t, index) => <Row testID={`sidebar-chat-${index()}`} label={t().title} detail={String(t().messages.length)} icon={MessageSquare} onPress={() => openChatTab(t().id, t().title)} />}
      </Each>

      <If when={captured() != null}>
        <SectionLabel label="Captured" />
        <Row
          testID="captured-source"
          label={captured()?.title ?? ""}
          detail={captured()?.path?.split("/").pop()}
          icon={FileText}
          onPress={() => openSources(captured()?.path ?? "")}
        />
      </If>

      <If when={sp().downloads.length > 0}>
        <SectionLabel label="Downloads" />
        <Each of={sp().downloads.slice(0, 3)}>
          {(d, index) => <Row testID={`sidebar-download-${index()}`} label={d().filename} detail={d().state} icon={Download} onPress={() => {}} />}
        </Each>
      </If>

      <SectionLabel label="Space accent" />
      <View class="flex-row gap-2 px-2 py-1">
        <Each of={["browser-add", "chart-2", "chart-4", "success"]}>
          {(accent) => (
            <Btn
              text={accent().replace("browser-", "").replace("chart-", "")}
              label={`Accent ${accent()}`}
              small
              selected={sp().accent === accent()}
              onPress={() => mutateActiveSpace((cur) => ({ ...cur, accent: accent() }))}
            />
          )}
        </Each>
      </View>
    </View>
  );
}

function SidebarFooter() {
  const sp = computed(() => activeSpace());
  return (
    <View testID="sidebar-footer" class="px-3 py-2 gap-2" style={{ borderTopWidth: 1, borderTopColor: tokens().border, flexShrink: 0 }}>
      <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 12 }}>{`${sp().panes} of 4 panes`}</Text>
      <View class="flex-row gap-1">
        <Each of={["system", "light", "dark"]}>
          {(mode) => (
            <Btn
              text={mode() === "system" ? "System" : mode() === "light" ? "Light" : "Dark"}
              label={`Theme ${mode() === "system" ? "System" : mode() === "light" ? "Light" : "Dark"}`}
              small
              selected={themeMode() === mode()}
              onPress={() => setTheme(mode() as "system" | "light" | "dark")}
            />
          )}
        </Each>
      </View>
      <Row label="Settings" icon={Settings} onPress={() => openSettings()} />
    </View>
  );
}

function Sidebar() {
  return (
    <View
      testID="sidebar"
      class="flex-col"
      style={{ ...spaceSidebarFill("chart-1"), width: sidebarWidth(), flexShrink: 0, paddingTop: 8 }}
    >
      <SidebarHeader />
      <If when={variant() === "pages" && pagesMenuOpen()}>
        <PagesMenuPanel />
      </If>
      <Scroll testID="sidebar-scroll" class="flex-1" contentClass="pb-3">
        <SpaceSwitcher />
        <If when={variant() === "current"}>
          <CurrentSidebarBlocks />
        </If>
        <If when={variant() !== "current"}>
          <TabsList />
        </If>
      </Scroll>
      <If when={variant() === "current"}>
        <SidebarFooter />
      </If>
      <If when={splitRenameOpen()}>
        <View class="gap-2 p-3" style={{ margin: 8, backgroundColor: tokens().popover, borderRadius: 8, borderWidth: 1, borderColor: tokens().border }}>
          <Text style={{ color: tokens().foreground, fontSize: 12 }}>Rename Split</Text>
          <Input
            autoFocus
            accessibilityLabel="Split name"
            value={splitRenameDraft()}
            onValueChange={(v: string) => splitRenameDraft.set(v)}
            onSubmit={(e: { text: string }) => {
              renameSplit(e.text);
              splitRenameOpen.set(false);
            }}
          />
          <View class="flex-row justify-end gap-2">
            <Btn text="Cancel" label="Cancel split rename" onPress={() => splitRenameOpen.set(false)} />
            <Btn
              text="Save"
              label="Save split name"
              primary
              onPress={() => {
                renameSplit(splitRenameDraft());
                splitRenameOpen.set(false);
              }}
            />
          </View>
        </View>
      </If>
    </View>
  );
}

function currentShown() {
  const o = paneOverride();
  if (o) return { kind: "page" as const, page: o.page, title: o.title, target: o.target ?? "" };
  const t = activeTab();
  if (t.kind === "web") return { kind: "web" as const, page: "", title: t.title, target: t.id, url: t.url ?? "" };
  if (t.kind === "note") return { kind: "note" as const, page: "", title: t.title, target: t.target ?? "", url: "" };
  if (t.kind === "chat") return { kind: "chat" as const, page: "", title: t.title, target: t.target ?? "", url: "" };
  return { kind: "page" as const, page: t.page ?? "wiki-index", title: t.title, target: t.target ?? "", url: "" };
}

function Toolbar() {
  const sp = computed(() => activeSpace());
  const shown = computed(() => currentShown());
  return (
    <View class="flex-row items-center gap-2 px-3" style={{ height: 52, backgroundColor: tokens()["browser-chrome"], flexShrink: 0, zIndex: 15 }}>
      <Text accessibilityLabel="Active pane 1" style={{ color: tokens()["browser-chrome-muted"], fontSize: 12 }}>{`Pane 1 of ${sp().panes}`}</Text>
      <View
        accessibilityLabel="Address bar"
        class="flex-1 flex-row items-center gap-2 px-3"
        style={{ height: 32, borderRadius: 8, backgroundColor: tokens()["browser-address"], minWidth: 0 }}
      >
        <Text style={{ color: tokens()["browser-address-foreground"], fontSize: 13, numberOfLines: 1 }}>{shown().url ? ((shown().url ?? "").replace(/^https?:\/\//, "").split("/")[0] ?? "") : sp().splitName}</Text>
        <Text class="flex-1" style={{ color: tokens()["browser-chrome-muted"], fontSize: 12, numberOfLines: 1, textOverflow: "ellipsis" }}>{shown().title}</Text>
      </View>
      <Btn text="Capture" label="Capture page" small onPress={() => capturePage()} />
      <View style={{ position: "relative" }}>
        <Pressable
          accessibilityLabel="Add"
          onPress={() => {
            addMenuOpen.update((v) => !v);
            pagesMenuOpen.set(false);
            spaceMenuOpen.set(false);
          }}
          class="flex-row items-center gap-1"
          style={{ height: 32, borderRadius: 999, backgroundColor: tokens()["browser-add"], paddingHorizontal: 12 }}
          hoverStyle={{ opacity: 0.9 }}
          activeStyle={{ opacity: 0.8 }}
          focusVisibleStyle={focusRing()}
        >
          <Icon icon={Plus} size={14} tint={tokens()["browser-add-foreground"]} />
          <Text style={{ color: tokens()["browser-add-foreground"], fontSize: 13, fontWeight: 600 }}>Add</Text>
        </Pressable>
      </View>
    </View>
  );
}

function AddMenuPanel() {
  const addItems: Array<[string, string, () => void]> = [
    ["Webpage", "Add Webpage", () => addPane()],
    ["Chat", "Add Chat", () => newChat()],
    ["Note", "Add Note", () => newNote()],
    ["Wiki page", "Add Wiki page", () => openWikiIndex()],
    ["Sources", "Add Sources", () => openSources()],
    ["Lint", "Add Lint", () => openLint()],
    ["Graph", "Add Graph", () => openGraph()],
    ["New tab", "Add a tab", () => newWebTab()],
    ["New Space", "Add a Space", () => addSpace()],
  ];
  return (
    <If when={addMenuOpen()}>
      <View
        testID="add-menu"
        class="gap-1 rounded-lg border p-1"
        style={{ margin: 8, backgroundColor: tokens().popover, borderColor: tokens().border }}
      >
        <Each of={addItems}>
          {(item) => (
            <PanelRow
              label={item()[0]}
              accessibilityLabel={item()[1]}
              onPress={() => {
                addMenuOpen.set(false);
                item()[2]();
              }}
            />
          )}
        </Each>
      </View>
    </If>
  );
}

function WebPage(props: { title: string; url: string }) {
  return (
    <View class="flex-1 flex-col gap-3 p-6" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <Text style={{ color: tokens().foreground, fontSize: 24, fontWeight: 700 }}>{props.title}</Text>
      <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{props.url}</Text>
      <View class="gap-2 rounded-lg border p-4" style={{ backgroundColor: tokens().card, borderColor: tokens().border }}>
        <Text style={{ color: tokens().foreground, fontSize: 15, lineHeight: 24 }}>
          This is a representative web page in the prototype. The real page content is replaced by a short summary so navigation tasks stay identical across variants.
        </Text>
        <Text style={{ color: tokens()["muted-foreground"], fontSize: 13, lineHeight: 20 }}>
          Capture reads the active page and writes it to raw/. Wiki pages, Notes, and Chat threads are seeded with real content from the research scene.
        </Text>
      </View>
    </View>
  );
}

function NotePage(props: { path: string; title: string }) {
  const sp = computed(() => activeSpace());
  const note = computed(() => sp().notes.find((n) => n.path === props.path) ?? null);
  return (
    <View class="flex-1 flex-col gap-3 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <If when={noteDraftPath() !== props.path}>
        <LoadNoteDraft path={props.path} />
      </If>
      <Text style={{ color: tokens().foreground, fontSize: 20, fontWeight: 600 }}>{note()?.title ?? props.title}</Text>
      <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Title</Text>
      <Input accessibilityLabel="Note title" value={noteDraftTitle()} onValueChange={(v: string) => noteDraftTitle.set(v)} />
      <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Markdown body</Text>
      <Input accessibilityLabel="Note body" value={noteDraftBody()} onValueChange={(v: string) => noteDraftBody.set(v)} />
      <View class="flex-row items-center gap-2">
        <Btn
          text="Save"
          label="Save note"
          primary
          onPress={() => {
            const title = noteDraftTitle();
            const body = noteDraftBody();
            mutateActiveSpace((cur) => ({
              ...cur,
              notes: cur.notes.map((n) => (n.path === props.path ? { ...n, title, body } : n)),
              tabs: cur.tabs.map((t) => (t.kind === "note" && t.target === props.path ? { ...t, title } : t)),
            }));
            noteSaved.set("Saved");
          }}
        />
        <If when={noteSaved() !== ""}>
          <Text style={{ color: tokens().success, fontSize: 12 }}>{noteSaved()}</Text>
        </If>
      </View>
      <Scroll class="flex-1" contentClass="p-2">
        <Text style={{ color: tokens().foreground, fontSize: 14, lineHeight: 22 }}>{noteDraftBody()}</Text>
      </Scroll>
    </View>
  );
}

function LoadNoteDraft(props: { path: string }) {
  const sp = activeSpace();
  const note = sp.notes.find((n) => n.path === props.path);
  if (note && noteDraftPath() !== props.path) {
    noteDraftPath.set(props.path);
    noteDraftTitle.set(note.title);
    noteDraftBody.set(note.body);
    noteSaved.set("");
  }
  return <View />;
}

function ChatPage(props: { threadId: string; title: string }) {
  const sp = computed(() => activeSpace());
  const thread = computed(() => sp().chats.find((c) => c.id === props.threadId) ?? null);
  return (
    <View class="flex-1 flex-col gap-3 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <Text style={{ color: tokens().foreground, fontSize: 20, fontWeight: 600 }}>{thread()?.title ?? props.title}</Text>
      <Scroll class="flex-1" contentClass="gap-2 p-2">
        <Each of={thread()?.messages ?? []}>
          {(m) => (
            <View class="rounded-lg border p-2" style={{ backgroundColor: m().role === "user" ? tokens()["chat-user"] : tokens()["chat-assistant"], borderColor: tokens()["chat-assistant-border"] }}>
              <Text style={{ color: tokens().foreground, fontSize: 13 }}>{m().content}</Text>
            </View>
          )}
        </Each>
      </Scroll>
      <View class="flex-row items-center gap-2">
        <View class="flex-1">
          <Input accessibilityLabel="Chat message" placeholder="Ask the Wiki…" value={chatDraft()} onValueChange={(v: string) => chatDraft.set(v)} />
        </View>
        <Btn
          text="Send"
          label="Send chat message"
          primary
          onPress={() => {
            const message = chatDraft().trim();
            if (!message) return;
            mutateActiveSpace((cur) => ({
              ...cur,
              chats: cur.chats.map((c) =>
                c.id === props.threadId
                  ? {
                      ...c,
                      title: c.title === "New chat" ? message.slice(0, 24) : c.title,
                      messages: [...c.messages, { role: "user" as const, content: message }, { role: "assistant" as const, content: "Answer from the Wiki: example.com is reserved for documentation examples." }],
                    }
                  : c,
              ),
              tabs: cur.tabs.map((t) => (t.kind === "chat" && t.target === props.threadId && t.title === "New chat" ? { ...t, title: message.slice(0, 24) } : t)),
            }));
            chatDraft.set("");
            chatSent.set("Sent");
          }}
        />
      </View>
      <If when={chatSent() !== ""}>
        <Text style={{ color: tokens().success, fontSize: 12 }}>{chatSent()}</Text>
      </If>
    </View>
  );
}

function WikiIndexPage() {
  const sp = computed(() => activeSpace());
  return (
    <View class="flex-1 flex-col gap-2 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <Text style={{ color: tokens().foreground, fontSize: 20, fontWeight: 600 }}>Wiki · {sp().name}</Text>
      <View class="flex-row gap-2">
        <Btn text="Sources" label="Wiki Sources" small onPress={() => openSources()} />
        <Btn text="Lint" label="Wiki Lint" small onPress={() => openLint()} />
        <Btn text="Graph" label="Wiki Graph" small onPress={() => openGraph()} />
      </View>
      <Scroll class="flex-1" contentClass="gap-1 p-1">
        <Each of={sp().wiki}>
          {(p) => (
            <PanelRow label={p().title} accessibilityLabel={`Open Wiki page ${p().title}`} icon={BookOpen} onPress={() => openWikiPage(p().path)} />
          )}
        </Each>
        <If when={sp().wiki.length === 0}>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>No Wiki pages yet.</Text>
        </If>
      </Scroll>
    </View>
  );
}

function WikiPageView(props: { path: string; title: string }) {
  const sp = computed(() => activeSpace());
  const page = computed(() => sp().wiki.find((p) => p.path === props.path) ?? null);
  return (
    <View class="flex-1 flex-col gap-3 p-6" style={{ backgroundColor: tokens()["wiki-paper"], minHeight: 0 }}>
      <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{`Wiki / ${page()?.type ?? "concept"} / ${page()?.title ?? props.title}`}</Text>
      <Text style={{ color: tokens().foreground, fontSize: 24, fontWeight: 700 }}>{page()?.title ?? props.title}</Text>
      <View class="flex-row gap-2">
        <Btn text="Back to Wiki" label="Back to Wiki" small onPress={() => openWikiIndex()} />
        <Btn text="Sources" label="Open Sources from Wiki" small onPress={() => openSources()} />
      </View>
      <Scroll class="flex-1" contentClass="p-1">
        <Text style={{ color: tokens().foreground, fontSize: 15, lineHeight: 24 }}>{page()?.body ?? ""}</Text>
      </Scroll>
    </View>
  );
}

function SourcesPage() {
  const sp = computed(() => activeSpace());
  return (
    <View class="flex-1 flex-col gap-2 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <View class="flex-row items-center gap-2">
        <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 20, fontWeight: 600 }}>{`Sources · ${sp().sources.length}`}</Text>
        <Btn text="Capture" label="Capture page to raw" small onPress={() => capturePage()} />
      </View>
      <If when={captureError() !== ""}>
        <Text style={{ color: tokens().destructive, fontSize: 12 }}>{captureError()}</Text>
      </If>
      <Scroll class="flex-1" contentClass="gap-2 p-1">
        <Each of={sp().sources}>
          {(s) => (
            <View class="gap-1 rounded-lg border p-2" style={{ backgroundColor: tokens().card, borderColor: selectedSourcePath() === s().path ? tokens().primary : tokens().border }}>
              <Text style={{ color: tokens().foreground, fontSize: 13, fontWeight: 600 }}>{s().title}</Text>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{`${s().status} · ${s().path.split("/").pop()}`}</Text>
              <View class="flex-row gap-2 pt-1">
                <Btn text="Select" label={`Source ${s().title}`} small selected={selectedSourcePath() === s().path} onPress={() => selectedSourcePath.set(s().path)} />
                <Btn
                  text={s().status === "ingested" ? "Ingested" : "Ingest to Wiki"}
                  label={`Ingest ${s().title}`}
                  small
                  disabled={s().status === "ingested"}
                  onPress={() => mutateActiveSpace((cur) => ({ ...cur, sources: cur.sources.map((x) => (x.path === s().path ? { ...x, status: "ingested" } : x)) }))}
                />
              </View>
            </View>
          )}
        </Each>
      </Scroll>
    </View>
  );
}

function LintPage() {
  const sp = computed(() => activeSpace());
  return (
    <View class="flex-1 flex-col gap-2 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <Text style={{ color: tokens().foreground, fontSize: 20, fontWeight: 600 }}>{`Lint · ${sp().lint.length} issues`}</Text>
      <Scroll class="flex-1" contentClass="gap-2 p-1">
        <Each of={sp().lint}>
          {(item, index) => (
            <View class="flex-row items-center gap-2 rounded-lg border p-2" style={{ backgroundColor: tokens().card, borderColor: tokens().border }}>
              <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 12 }}>{item()}</Text>
              <Btn
                text="One-click fix"
                label={`Fix lint-${index() + 1}`}
                small
                primary
                onPress={() => mutateActiveSpace((cur) => ({ ...cur, lint: cur.lint.filter((_, i) => i !== index()) }))}
              />
            </View>
          )}
        </Each>
        <If when={sp().lint.length === 0}>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>No Lint issues.</Text>
        </If>
      </Scroll>
    </View>
  );
}

function GraphPage() {
  const sp = computed(() => activeSpace());
  return (
    <View class="flex-1 flex-col gap-3 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <Text style={{ color: tokens().foreground, fontSize: 20, fontWeight: 600 }}>{`Wiki Graph · ${sp().wiki.length} pages`}</Text>
      <View class="flex-row flex-wrap gap-2">
        <Each of={sp().wiki}>
          {(p) => (
            <Pressable
              accessibilityLabel={`Graph node ${p().title}`}
              onPress={() => openWikiPage(p().path)}
              class="rounded-lg border px-3 py-2"
              style={{ backgroundColor: tokens().card, borderColor: tokens()["graph-edge"] }}
              hoverStyle={{ borderColor: tokens()["graph-node"] }}
              activeStyle={{ opacity: 0.8 }}
              focusVisibleStyle={focusRing()}
            >
              <Text style={{ color: tokens().foreground, fontSize: 12 }}>{p().title}</Text>
            </Pressable>
          )}
        </Each>
      </View>
      <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Links: {sp().wiki.length} pages, {Math.max(0, sp().wiki.length - 1)} links</Text>
    </View>
  );
}

function NotesIndexPage() {
  const sp = computed(() => activeSpace());
  return (
    <View class="flex-1 flex-col gap-2 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <View class="flex-row items-center gap-2">
        <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 20, fontWeight: 600 }}>Notes</Text>
        <Btn text="New note" label="New note" small primary onPress={() => newNote()} />
      </View>
      <Scroll class="flex-1" contentClass="gap-1 p-1">
        <Each of={sp().notes}>
          {(n) => <PanelRow label={n().title} accessibilityLabel={`Open Note ${n().title}`} icon={FileText} onPress={() => openNoteTab(n().path, n().title)} />}
        </Each>
      </Scroll>
    </View>
  );
}

function ChatListPage() {
  const sp = computed(() => activeSpace());
  return (
    <View class="flex-1 flex-col gap-2 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <View class="flex-row items-center gap-2">
        <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 20, fontWeight: 600 }}>Chat</Text>
        <Btn text="New chat" label="New chat" small primary onPress={() => newChat()} />
      </View>
      <Scroll class="flex-1" contentClass="gap-1 p-1">
        <Each of={sp().chats}>
          {(c) => <PanelRow label={c().title} accessibilityLabel={`Open Chat ${c().title}`} icon={MessageSquare} onPress={() => openChatTab(c().id, c().title)} />}
        </Each>
      </Scroll>
    </View>
  );
}

function SplitsPage() {
  const sp = computed(() => activeSpace());
  return (
    <View class="flex-1 flex-col gap-2 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <Text style={{ color: tokens().foreground, fontSize: 20, fontWeight: 600 }}>{`Splits · ${sp().splitName}`}</Text>
      <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{`${sp().panes} of 4 panes`}</Text>
      <View class="flex-row flex-wrap gap-2">
        <Btn text="Save Split" label="Save Split" small onPress={() => saveSplit()} />
        <Btn text="Gather context" label="Gather Split context" small onPress={() => actionsLog.set("gather-context")} />
        <Btn
          text="Rename Split"
          label="Rename Split"
          small
          onPress={() => {
            splitRenameDraft.set(sp().splitName);
            splitRenameOpen.set(true);
          }}
        />
      </View>
      <View class="flex-row gap-2">
        <Each of={["Blue", "Rose", "Violet", "Green"]}>
          {(name) => (
            <Btn
              text={name()}
              label={`Split theme ${name()}`}
              small
              selected={splitTheme() === name().toLowerCase()}
              onPress={() => splitTheme.set(splitTheme() === name().toLowerCase() ? null : name().toLowerCase())}
            />
          )}
        </Each>
      </View>
      <Text role="header" style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>SAVED SPLITS</Text>
      <Scroll class="flex-1" contentClass="gap-1 p-1">
        <Each of={sp().savedSplits}>
          {(saved) => (
            <View class="flex-row items-center gap-2">
              <View class="flex-1">
                <PanelRow
                  label={`Saved Split ${saved().name}`}
                  accessibilityLabel={`Saved Split ${saved().name}`}
                  icon={SquareSplitHorizontal}
                  onPress={() => openSavedSplit(saved().id)}
                />
              </View>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{`${saved().panes} panes`}</Text>
              <Btn text="Delete" label={`Delete Split ${saved().name}`} small destructive onPress={() => deleteSavedSplit(saved().id)} />
            </View>
          )}
        </Each>
        <If when={sp().savedSplits.length === 0}>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>No saved Splits.</Text>
        </If>
      </Scroll>
    </View>
  );
}

function RecentsPage() {
  const sp = computed(() => activeSpace());
  return (
    <View class="flex-1 flex-col gap-2 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <Text style={{ color: tokens().foreground, fontSize: 20, fontWeight: 600 }}>Recents</Text>
      <Scroll class="flex-1" contentClass="gap-1 p-1">
        <Each of={sp().recents}>
          {(h) => <PanelRow label={h().title} accessibilityLabel={`Recent ${h().title}`} icon={History} onPress={() => openWebTab(h().title, h().url)} />}
        </Each>
      </Scroll>
    </View>
  );
}

function DownloadsPage() {
  const sp = computed(() => activeSpace());
  return (
    <View class="flex-1 flex-col gap-2 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <Text style={{ color: tokens().foreground, fontSize: 20, fontWeight: 600 }}>Downloads</Text>
      <Scroll class="flex-1" contentClass="gap-1 p-1">
        <Each of={sp().downloads}>
          {(d) => (
            <PanelRow
              label={`${d().filename} · ${d().state}`}
              accessibilityLabel={`Download ${d().filename}`}
              icon={Download}
              onPress={() => downloadNotice.set(`Selected ${d().filename}`)}
            />
          )}
        </Each>
      </Scroll>
      <If when={downloadNotice() !== ""}>
        <Text style={{ color: tokens().success, fontSize: 12 }}>{downloadNotice()}</Text>
      </If>
    </View>
  );
}

function SettingsPage() {
  return (
    <View class="flex-1 flex-col gap-3 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <Text style={{ color: tokens().foreground, fontSize: 20, fontWeight: 600 }}>Settings</Text>
      <Text role="header" style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>APPEARANCE</Text>
      <View class="flex-row gap-2">
        <Each of={["system", "light", "dark"]}>
          {(mode) => (
            <Btn
              text={mode() === "system" ? "System" : mode() === "light" ? "Light" : "Dark"}
              label={`Settings Theme ${mode() === "system" ? "System" : mode() === "light" ? "Light" : "Dark"}`}
              selected={themeMode() === mode()}
              onPress={() => setTheme(mode() as "system" | "light" | "dark")}
            />
          )}
        </Each>
      </View>
      <Text role="header" style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>TABS</Text>
      <View class="flex-row gap-2">
        <Btn text="Auto-archive old tabs" label="Auto-archive old tabs" small onPress={() => actionsLog.set("auto-archive")} />
      </View>
      <Text role="header" style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>VAULT</Text>
      <Text style={{ color: tokens().foreground, fontSize: 13 }}>Vault folder for this Space: vault/</Text>
      <Text role="header" style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>LLM</Text>
      <Text style={{ color: tokens().foreground, fontSize: 13 }}>Provider: pi</Text>
    </View>
  );
}

function LibraryPage() {
  const sp = computed(() => activeSpace());
  return (
    <View class="flex-1" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
      <Scroll class="flex-1" contentClass="p-4 gap-3">
        <Text style={{ color: tokens().foreground, fontSize: 24, fontWeight: 700 }}>Library</Text>
        <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{`${sp().name} Space`}</Text>

        <Text role="header" style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>WIKI</Text>
        <View class="flex-row flex-wrap gap-2">
          <Btn text="Wiki index" label="Library Wiki" small onPress={() => openWikiIndex()} />
          <Btn text="Sources" label="Library Sources" small onPress={() => openSources()} />
          <Btn text="Lint" label="Library Lint" small onPress={() => openLint()} />
          <Btn text="Graph" label="Library Graph" small onPress={() => openGraph()} />
        </View>
        <Each of={sp().wiki}>
          {(p) => <PanelRow label={p().title} accessibilityLabel={`Library Wiki page ${p().title}`} icon={BookOpen} onPress={() => openWikiPage(p().path)} />}
        </Each>

        <Text role="header" style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>NOTES</Text>
        <View class="flex-row gap-2">
          <Btn text="New note" label="Library New note" small onPress={() => newNote()} />
        </View>
        <Each of={sp().notes}>
          {(n) => <PanelRow label={n().title} accessibilityLabel={`Library Note ${n().title}`} icon={FileText} onPress={() => openNoteTab(n().path, n().title)} />}
        </Each>

        <Text role="header" style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>CHAT</Text>
        <View class="flex-row gap-2">
          <Btn text="New chat" label="Library New chat" small onPress={() => newChat()} />
        </View>
        <Each of={sp().chats}>
          {(c) => <PanelRow label={c().title} accessibilityLabel={`Library Chat ${c().title}`} icon={MessageSquare} onPress={() => openChatTab(c().id, c().title)} />}
        </Each>

        <Text role="header" style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>SPLITS</Text>
        <View class="flex-row flex-wrap gap-2">
          <Btn text="Splits page" label="Library Splits page" small onPress={() => openSplits()} />
          <Btn text="Save Split" label="Library Save Split" small onPress={() => saveSplit()} />
        </View>
        <Each of={sp().savedSplits}>
          {(saved) => (
            <View class="flex-row items-center gap-2">
              <View class="flex-1">
                <PanelRow
                  label={`Saved Split ${saved().name}`}
                  accessibilityLabel={`Library Saved Split ${saved().name}`}
                  icon={SquareSplitHorizontal}
                  onPress={() => openSavedSplit(saved().id)}
                />
              </View>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{`${saved().panes} panes`}</Text>
              <Btn text="Delete" label={`Delete Split ${saved().name}`} small destructive onPress={() => deleteSavedSplit(saved().id)} />
            </View>
          )}
        </Each>

        <Text role="header" style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>RECENTS</Text>
        <Each of={sp().recents.slice(0, 4)}>
          {(h) => <PanelRow label={h().title} accessibilityLabel={`Library Recent ${h().title}`} icon={History} onPress={() => openWebTab(h().title, h().url)} />}
        </Each>

        <Text role="header" style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>CAPTURED</Text>
        <If when={captured() != null}>
          <PanelRow label={captured()?.title ?? ""} accessibilityLabel={`Library Captured ${captured()?.title ?? ""}`} icon={FileText} onPress={() => openSources(captured()?.path ?? "")} />
        </If>

        <Text role="header" style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>DOWNLOADS</Text>
        <Each of={sp().downloads}>
          {(d) => <PanelRow label={`${d().filename} · ${d().state}`} accessibilityLabel={`Library Download ${d().filename}`} icon={Download} onPress={() => openDownloads()} />}
        </Each>

        <Text role="header" style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>SETTINGS</Text>
        <PanelRow label="Settings and appearance" accessibilityLabel="Library Settings" icon={Settings} onPress={() => openSettings()} />
      </Scroll>
    </View>
  );
}

function PageContent(props: { page: string; target: string; title: string }) {
  return (
    <View class="flex-1" style={{ minHeight: 0 }}>
      <If when={props.page === "library"}><LibraryPage /></If>
      <If when={props.page === "wiki-index"}><WikiIndexPage /></If>
      <If when={props.page === "wiki-page"}><WikiPageView path={props.target} title={props.title} /></If>
      <If when={props.page === "sources"}><SourcesPage /></If>
      <If when={props.page === "lint"}><LintPage /></If>
      <If when={props.page === "graph"}><GraphPage /></If>
      <If when={props.page === "notes-index"}><NotesIndexPage /></If>
      <If when={props.page === "chat-list"}><ChatListPage /></If>
      <If when={props.page === "splits"}><SplitsPage /></If>
      <If when={props.page === "recents"}><RecentsPage /></If>
      <If when={props.page === "downloads"}><DownloadsPage /></If>
      <If when={props.page === "settings"}><SettingsPage /></If>
    </View>
  );
}

function WorkspaceContent() {
  const current = computed(() => currentShown());
  return (
    <View testID="workspace" class="flex-1" style={{ minWidth: 0, minHeight: 0, backgroundColor: tokens().background }}>
      <View class="flex-row items-center gap-2 px-3 py-1" style={{ borderBottomWidth: 1, borderBottomColor: tokens().border, flexShrink: 0 }}>
        <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{`Split · ${activeSpace().splitName}`}</Text>
        <View class="flex-1" />
        <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{`Pane 1 of ${activeSpace().panes}`}</Text>
      </View>
      <If when={current().kind === "web"}>
        <WebPage title={current().title} url={current().url ?? ""} />
      </If>
      <If when={current().kind === "note"}>
        <NotePage path={current().target} title={current().title} />
      </If>
      <If when={current().kind === "chat"}>
        <ChatPage threadId={current().target} title={current().title} />
      </If>
      <If when={current().kind === "page"}>
        <PageContent page={current().page} target={current().target} title={current().title} />
      </If>
      <If when={captured() != null && captureCardVisible()}>
        <View
          testID="capture-result"
          class="gap-2 rounded-lg border p-2"
          style={{ position: "absolute", top: 40, right: 12, width: 260, backgroundColor: tokens().popover, borderColor: tokens().border }}
        >
          <Text style={{ color: tokens().foreground, fontSize: 12, fontWeight: 600 }}>{`Captured ${captured()?.title ?? ""}`}</Text>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 11, numberOfLines: 2 }}>{captured()?.path?.split("/").pop() ?? ""}</Text>
          <View class="flex-row gap-2">
            <Btn text="Show Sources" label="Show captured Sources" small onPress={() => { captureCardVisible.set(false); openSources(captured()?.path ?? ""); }} />
            <Btn text="Dismiss" label="Dismiss capture result" small onPress={() => captureCardVisible.set(false)} />
          </View>
        </View>
      </If>
    </View>
  );
}

function CommandPalette() {
  return (
    <If when={paletteOpen()}>
      <View
        testID="command-palette"
        class="gap-2 rounded-xl border p-3"
        style={{ margin: 8, height: 360, backgroundColor: tokens().popover, borderColor: tokens().border }}
      >
        <Input
          autoFocus
          accessibilityLabel="Command search"
          placeholder="Search commands, tabs and Spaces"
          value={commandQuery()}
          onValueChange={(v: string) => commandQuery.set(v)}
          onSubmit={() => {
            const first = filteredCommands()[0];
            if (first) runCommand(first);
          }}
        />
        <Scroll class="flex-1" contentClass="gap-1" style={{ height: 280 }}>
          <Each of={filteredCommands()} key={(c) => c.id}>
            {(c) => (
              <PanelRow
                label={c().label}
                accessibilityLabel={`Command ${c().label}`}
                onPress={() => runCommand(c())}
              />
            )}
          </Each>
          <If when={filteredCommands().length === 0}>
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>No commands match.</Text>
          </If>
        </Scroll>
      </View>
    </If>
  );
}

function CurrentSettingsModal() {
  return (
    <If when={variant() === "current" && settingsModalOpen()}>
      <View
        testID="settings-dialog"
        class="gap-2 rounded-xl border p-4"
        style={{ margin: 8, backgroundColor: tokens().popover, borderColor: tokens().border }}
      >
        <Text style={{ color: tokens().foreground, fontSize: 15, fontWeight: 700 }}>Settings</Text>
        <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>LLM provider</Text>
        <Text style={{ color: tokens().foreground, fontSize: 13 }}>pi</Text>
        <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Vault folder for this Space</Text>
        <Text style={{ color: tokens().foreground, fontSize: 13 }}>vault/</Text>
        <View class="flex-row justify-end gap-2 pt-2">
          <Btn text="Close" label="Close settings" onPress={() => settingsModalOpen.set(false)} />
        </View>
      </View>
    </If>
  );
}

function PrototypeControls() {
  const variants: Array<[Variant, string]> = [
    ["current", "Current"],
    ["pages", "A Pages"],
    ["library", "B Library"],
    ["command", "C Command"],
  ];
  return (
    <View testID="prototype-controls" class="flex-row items-center gap-2 px-2" style={{ height: 30, backgroundColor: tokens()["browser-chrome"], flexShrink: 0 }}>
      <Text style={{ color: tokens()["browser-chrome-muted"], fontSize: 11 }}>PROTOTYPE</Text>
      <Each of={variants}>
        {(v) => (
          <Btn
            text={v()[1]}
            label={`Prototype variant ${v()[1]}`}
            small
            selected={variant() === v()[0]}
            onPress={() => resetState(v()[0])}
          />
        )}
      </Each>
      <View class="flex-1" />
      <Btn text={showBrand() ? "Brand on" : "Brand off"} label="Prototype brand toggle" small onPress={() => showBrand.update((v) => !v)} />
      <Btn text={compactDensity() ? "Compact" : "Standard"} label="Prototype density toggle" small onPress={() => compactDensity.update((v) => !v)} />
      <Btn text={spaceStyle() === "row" ? "Space row" : "Space menu"} label="Prototype space toggle" small onPress={() => spaceStyle.update((v) => (v === "row" ? "menu" : "row"))} />
    </View>
  );
}

function App() {
  return (
    <View testID="prototype-root" class="flex-1" style={{ backgroundColor: tokens().background }}>
      <PrototypeControls />
      <View class="flex-1" style={{ flexDirection: "row", minHeight: 0 }}>
        <If when={sidebarVisible()}>
          <Sidebar />
        </If>
        <View class="flex-1" style={{ flexDirection: "column", minWidth: 0, minHeight: 0 }}>
          <Toolbar />
          <AddMenuPanel />
          <CommandPalette />
          <CurrentSettingsModal />
          <WorkspaceContent />
        </View>
      </View>
    </View>
  );
}

mount(() => (
  <Window id="main">
    <App />
  </Window>
));
