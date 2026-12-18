import { computed, effect, Scroll, signal, Text, View } from "nsh";
import { Button, Dialog, DialogContent, Icon, Input, Pressable, type IconNode } from "shadcn-nsh";

import { decodePageTarget, activePane, type PageKind, type Pane, type Tab } from "./model";
import {
  addChatTab,
  addContextChip,
  addKindPane,
  addNoteTab,
  addPane,
  autoArchiveTabs,
  browserState,
  deleteSplit,
  downloads,
  gatherContextChips,
  openChatListTab,
  openDownloadsTab,
  openGraphTab,
  openLintTab,
  openNotesTab,
  openRecentsTab,
  openSettingsTab,
  openSourcesTab,
  openSplitsTab,
  openWikiIndexTab,
  openWikiPageTab,
  openWebTab,
  openSplit,
  removeContextChip,
  renameSplit,
  saveSplit,
  setActivePane,
  setSpaceAccent,
  setSplitTheme,
  setThemeMode,
  space,
  startNewChat,
  themeMode,
  type ThemeMode,
} from "./store";
import {
  activeNotePath,
  activeWikiPath,
  createPage,
  lintItems,
  loadNote,
  loadWikiPage,
  notes,
  runLint,
  sources,
  vaultRoot,
  wikiPages,
} from "../wiki/vaultStore";
import { openSettings } from "./SettingsDialog";
import { openGallery } from "../ui/GalleryDialog";
import { libraryGrid } from "../ui/variant";
import { diagMarker, diagPageSwitch } from "../ui/diag";
import { chatInput, sendChat } from "../chat/ChatPane";
import { WikiPane } from "../wiki/WikiPane";
import { SourcesPane } from "../wiki/SourcesPane";
import { LintPane } from "../wiki/LintPane";
import { GraphPane } from "../wiki/GraphPane";
import { PaneShell } from "../ui/PaneShell";
import { llmSettings } from "../llm/settings";
import { Card, EmptyState, ListRow, Notice, PageScroll, PageTitle, SectionLabel, TextButton } from "../ui/controls";
import { SPACE_ACCENTS, canonicalSpaceAccent, spaceGradient, tokens } from "../ui/tokens";
import {
  BookOpen,
  Download,
  FileText,
  History,
  Inbox,
  Layers,
  MessageSquare,
  Settings,
  SquareSplitHorizontal,
  Share2,
  ListChecks,
  Save,
  X,
} from "../ui/icons";

const THEME_OPTIONS: Array<[ThemeMode, string]> = [
  ["system", "System"],
  ["light", "Light"],
  ["dark", "Dark"],
];

function homeChoiceLabel(tab: Tab): string {
  const content = tab.content;
  if (content.kind === "web") return content.title || "Web page";
  if (content.kind === "note") return content.title || "Note";
  return content.title;
}

const homePrompt = signal("");
const homeMenuOpen = signal("");
const splitRenameOpen = signal(false);
const splitRenameDraft = signal("");
const settingsNotice = signal("");
const selectedDownloadId = signal<string | null>(null);

export function PageHost(props: { paneId: string; canClose: boolean }) {
  const pane = computed<Pane>(() => space().split.panes.find((p) => p.id === props.paneId) ?? activePane(space()));
  const parsed = computed(() => decodePageTarget(pane().target));
  let lastPage = "";
  effect(() => {
    const current = parsed();
    if (current.page === "wiki-page" && current.target && activeWikiPath() !== current.target) {
      loadWikiPage(current.target);
    }
    if (current.page !== lastPage) {
      lastPage = current.page;
      diagPageSwitch(current.page);
      diagMarker(`page:${current.page}`);
    }
  });
  return (
    <View class="flex-1" style={{ minWidth: 0, minHeight: 0 }}>
      <If when={parsed().page === "home"}><HomePage paneId={props.paneId} canClose={props.canClose} /></If>
      <If when={parsed().page === "library"}><LibraryPage paneId={props.paneId} canClose={props.canClose} /></If>
      <If when={parsed().page === "wiki-index"}><WikiIndexPage paneId={props.paneId} canClose={props.canClose} /></If>
      <If when={parsed().page === "wiki-page"}><WikiPane paneId={props.paneId} canClose={props.canClose} /></If>
      <If when={parsed().page === "sources"}><SourcesPage paneId={props.paneId} canClose={props.canClose} selectedPath={parsed().target} /></If>
      <If when={parsed().page === "lint"}><LintPage paneId={props.paneId} canClose={props.canClose} /></If>
      <If when={parsed().page === "graph"}><GraphPage paneId={props.paneId} canClose={props.canClose} /></If>
      <If when={parsed().page === "notes"}><NotesIndexPage paneId={props.paneId} canClose={props.canClose} /></If>
      <If when={parsed().page === "chat-list"}><ChatListPage paneId={props.paneId} canClose={props.canClose} /></If>
      <If when={parsed().page === "splits"}><SplitsPage paneId={props.paneId} canClose={props.canClose} /></If>
      <If when={parsed().page === "recents"}><RecentsPage paneId={props.paneId} canClose={props.canClose} /></If>
      <If when={parsed().page === "downloads"}><DownloadsPage paneId={props.paneId} canClose={props.canClose} /></If>
      <If when={parsed().page === "settings"}><SettingsPage paneId={props.paneId} canClose={props.canClose} /></If>
    </View>
  );
}

function HomeAction(props: { icon: IconNode; label: string; accessibilityLabel?: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onPress={props.onPress}
      class="items-center gap-1"
      style={{ width: 72, paddingVertical: 6, borderRadius: 12, flexShrink: 0 }}
      hoverStyle={{ backgroundColor: tokens().accent }}
      activeStyle={{ backgroundColor: tokens().accent, opacity: 0.85 }}
      focusVisibleStyle={{ outlineWidth: 3, outlineColor: tokens().ring, outlineStyle: "solid", outlineOffset: 2 }}
    >
      <View
        class="items-center justify-center"
        style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: tokens().card, borderWidth: 1, borderColor: tokens().input }}
      >
        <Icon icon={props.icon} size={20} tint={tokens().foreground} />
      </View>
      <Text style={{ color: tokens().foreground, fontSize: 12 }}>{props.label}</Text>
    </Pressable>
  );
}

function HomePage(props: { paneId: string; canClose: boolean }) {
  const sp = computed(() => space());
  const tabChoices = computed(() =>
    sp().tabs.filter((t) => t.content.kind === "web" || t.content.kind === "note").slice(0, 8),
  );
  function startChat() {
    const id = startNewChat("New chat");
    addChatTab(id, "New chat");
  }
  function startNote() {
    const path = createPage("note", "New note", "# New note");
    if (path) {
      loadNote(path);
      addNoteTab(path, "New note");
    }
  }
  function submitPrompt() {
    const question = homePrompt().trim();
    if (!question) return;
    const title = question.slice(0, 40);
    const id = startNewChat(title);
    addChatTab(id, title);
    chatInput.set(question);
    homePrompt.set("");
    homeMenuOpen.set("");
    void sendChat();
  }
  return (
    <PaneShell paneId={props.paneId} title="Home" canClose={props.canClose}>
      <View class="flex-1 items-center justify-center px-3" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
        <View class="items-center gap-4" style={{ width: "100%", maxWidth: 720 }}>
          <View class="items-center justify-center" style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: tokens()["browser-add"] }}>
            <Icon icon={BookOpen} size={26} tint={tokens()["browser-add-foreground"]} />
          </View>
          <View class="gap-2 rounded-2xl border p-3" style={{ width: "100%", backgroundColor: tokens().card, borderColor: tokens().input }}>
            <Input
              accessibilityLabel="Ask anything"
              onFocus={() => diagMarker("focus:Ask anything")}
              placeholder="Ask anything..."
              value={homePrompt()}
              onValueChange={(v: string) => homePrompt.set(v)}
              onSubmit={() => submitPrompt()}
            />
            <If when={sp().contextChips.length > 0}>
              <View class="flex-row flex-wrap gap-1">
                <Each of={sp().contextChips}>
                  {(chip) => (
                    <Pressable
                      accessibilityLabel={`Remove context ${chip().label}`}
                      onPress={() => removeContextChip(chip())}
                      class="flex-row items-center gap-1 rounded-full px-2"
                      style={{ minHeight: 26, backgroundColor: tokens()["wiki-tag"] }}
                      hoverStyle={{ backgroundColor: tokens().accent }}
                      focusVisibleStyle={{ outlineWidth: 3, outlineColor: tokens().ring, outlineStyle: "solid", outlineOffset: 1 }}
                    >
                      <Text style={{ color: tokens().foreground, fontSize: 12 }}>{chip().label}</Text>
                      <Icon icon={X} size={12} tint={tokens()["muted-foreground"]} />
                    </Pressable>
                  )}
                </Each>
              </View>
            </If>
            <View class="flex-row items-center gap-2">
              <TextButton
                label="Add tabs or files"
                text="+ Add tabs or files"
                selected={homeMenuOpen() === "open"}
                onPress={() => homeMenuOpen.update((v) => (v === "open" ? "" : "open"))}
              />
              <View class="flex-1" />
              <TextButton label="Send prompt" text="Ask" primary onPress={() => submitPrompt()} />
            </View>
            <If when={homeMenuOpen() === "open"}>
              <View class="gap-1 rounded-xl border p-1" style={{ maxHeight: 220, backgroundColor: tokens().popover, borderColor: tokens().border }}>
                <Scroll class="flex-1" contentClass="gap-1">
                  <Each of={tabChoices()} key={(tab) => tab.id}>
                    {(tab) => (
                      <ListRow
                        label={homeChoiceLabel(tab())}
                        accessibilityLabel={`Add tab ${tab().id}`}
                        icon={tab().content.kind === "web" ? Layers : FileText}
                        onPress={() => {
                          const content = tab().content;
                          if (content.kind === "web") {
                            addContextChip({ kind: "page", target: content.url, label: content.title || content.url });
                          } else if (content.kind === "note") {
                            addContextChip({ kind: "note", target: content.notePath, label: content.title || "Note" });
                          }
                          homeMenuOpen.set("");
                        }}
                      />
                    )}
                  </Each>
                  <Each of={wikiPages()}>
                    {(page) => (
                      <ListRow
                        label={page().title}
                        accessibilityLabel={`Add Wiki page ${page().title}`}
                        icon={BookOpen}
                        onPress={() => {
                          addContextChip({ kind: "wiki", target: page().path, label: page().title });
                          homeMenuOpen.set("");
                        }}
                      />
                    )}
                  </Each>
                  <Each of={notes()}>
                    {(note) => (
                      <ListRow
                        label={note().title}
                        accessibilityLabel={`Add Note ${note().title}`}
                        icon={FileText}
                        onPress={() => {
                          addContextChip({ kind: "note", target: note().path, label: note().title });
                          homeMenuOpen.set("");
                        }}
                      />
                    )}
                  </Each>
                  <Each of={sources()}>
                    {(source) => (
                      <ListRow
                        label={source().title}
                        accessibilityLabel={`Add Source ${source().title}`}
                        icon={Inbox}
                        onPress={() => {
                          addContextChip({ kind: "source", target: source().id, label: source().title });
                          homeMenuOpen.set("");
                        }}
                      />
                    )}
                  </Each>
                </Scroll>
              </View>
            </If>
          </View>
          <Scroll horizontal scrollbar={false} contentClass="flex-row items-center gap-2" style={{ flexGrow: 0, flexShrink: 0 }}>
            <HomeAction icon={MessageSquare} label="Chat" accessibilityLabel="New chat" onPress={startChat} />
            <HomeAction icon={FileText} label="Note" accessibilityLabel="New note" onPress={startNote} />
            <HomeAction icon={BookOpen} label="Wiki" accessibilityLabel="Open Wiki" onPress={() => openWikiIndexTab()} />
            <HomeAction icon={Inbox} label="Sources" accessibilityLabel="Open Sources" onPress={() => openSourcesTab()} />
          </Scroll>
        </View>
      </View>
    </PaneShell>
  );
}

function LibraryGrid() {
  const sp = computed(() => space());
  return (
    <View class="flex-row flex-wrap gap-2 pb-2">
      <HomeAction icon={BookOpen} label="Wiki" accessibilityLabel="Library Wiki" onPress={() => openWikiIndexTab()} />
      <HomeAction icon={Inbox} label="Sources" accessibilityLabel="Library Sources" onPress={() => openSourcesTab()} />
      <HomeAction icon={ListChecks} label="Lint" accessibilityLabel="Library Lint" onPress={() => { runLint(); openLintTab(); }} />
      <HomeAction icon={Share2} label="Graph" accessibilityLabel="Library Graph" onPress={() => openGraphTab()} />
      <HomeAction icon={FileText} label="Note" accessibilityLabel="Library New note" onPress={() => { const path = createPage("note", "New note", "# New note"); if (path) { loadNote(path); addNoteTab(path, "New note"); } }} />
      <HomeAction icon={MessageSquare} label="Chat" accessibilityLabel="Library New chat" onPress={() => { const id = startNewChat("New chat"); addChatTab(id, "New chat"); }} />
      <HomeAction icon={SquareSplitHorizontal} label="Splits" accessibilityLabel="Library Splits page" onPress={() => openSplitsTab()} />
      <HomeAction icon={Save} label="Save Split" accessibilityLabel="Library Save Split" onPress={() => saveSplit(sp().split.name)} />
      <HomeAction icon={History} label="Recents" accessibilityLabel="Library Recents" onPress={() => openRecentsTab()} />
      <HomeAction icon={Download} label="Downloads" accessibilityLabel="Library Downloads" onPress={() => openDownloadsTab()} />
      <HomeAction icon={Settings} label="Settings" accessibilityLabel="Library Settings" onPress={() => openSettingsTab()} />
    </View>
  );
}

function LibraryPage(props: { paneId: string; canClose: boolean }) {
  const sp = computed(() => space());
  const history = computed(() => browserState().history);
  const downloadList = computed(() => downloads());
  return (
    <PaneShell paneId={props.paneId} title="Library" canClose={props.canClose}>
      <PageScroll testID="library-scroll">
        <PageTitle title="Library" detail={`${sp().name} Space`} />
        <If when={libraryGrid()}><LibraryGrid /></If>

        <SectionLabel label="Wiki" count={wikiPages().length} />
        <If when={!libraryGrid()}>
        <View class="flex-row flex-wrap gap-2">
          <TextButton label="Library Wiki" text="Index" onPress={() => openWikiIndexTab()} />
          <TextButton label="Library Sources" text={`Sources ${sources().length}`} onPress={() => openSourcesTab()} />
          <TextButton label="Library Lint" text={`Lint ${lintItems().length}`} onPress={() => { runLint(); openLintTab(); }} />
          <TextButton label="Library Graph" text="Graph" onPress={() => openGraphTab()} />
        </View>
        </If>
        <Each of={wikiPages().slice(0, 5)}>
          {(page) => (
            <ListRow
              label={page().title}
              accessibilityLabel={`Library Wiki page ${page().title}`}
              icon={BookOpen}
              onPress={() => { loadWikiPage(page().path); openWikiPageTab(page().path, page().title); }}
            />
          )}
        </Each>

        <SectionLabel label="Notes" count={notes().length} />
        <If when={!libraryGrid()}>
        <View class="flex-row gap-2">
          <TextButton
            label="Library New note"
            text="New note"
            onPress={() => {
              const path = createPage("note", "New note", "# New note");
              if (path) { loadNote(path); addNoteTab(path, "New note"); }
            }}
          />
        </View>
        </If>
        <Each of={notes().slice(0, 5)}>
          {(note) => (
            <ListRow
              label={note().title}
              accessibilityLabel={`Library Note ${note().title}`}
              icon={FileText}
              onPress={() => { loadNote(note().path); addNoteTab(note().path, note().title); }}
            />
          )}
        </Each>

        <SectionLabel label="Chat" count={sp().chatThreads.length} />
        <If when={!libraryGrid()}>
        <View class="flex-row gap-2">
          <TextButton
            label="Library New chat"
            text="New chat"
            onPress={() => { const id = startNewChat("New chat"); addChatTab(id, "New chat"); }}
          />
        </View>
        </If>
        <Each of={sp().chatThreads.slice(0, 5)}>
          {(thread) => (
            <ListRow
              label={thread().title}
              accessibilityLabel={`Library Chat ${thread().title}`}
              detail={String(thread().messages.length)}
              icon={MessageSquare}
              onPress={() => addChatTab(thread().id, thread().title)}
            />
          )}
        </Each>

        <SectionLabel label="Splits" count={sp().savedSplits.length} />
        <If when={!libraryGrid()}>
        <View class="flex-row flex-wrap gap-2">
          <TextButton label="Library Splits page" text="Open Splits" onPress={() => openSplitsTab()} />
          <TextButton label="Library Save Split" text="Save Split" onPress={() => saveSplit(sp().split.name)} />
        </View>
        </If>
        <Each of={sp().savedSplits}>
          {(saved) => (
            <View class="flex-row items-center gap-2">
              <View class="flex-1">
                <ListRow
                  label={`Saved Split ${saved().name}`}
                  accessibilityLabel={`Library Saved Split ${saved().name}`}
                  detail={`${saved().panes.length} ${saved().panes.length === 1 ? "pane" : "panes"}`}
                  icon={SquareSplitHorizontal}
                  onPress={() => openSplit(saved().id)}
                />
              </View>
              <Button accessibilityLabel={`Delete Split ${saved().name}`} variant="destructive" size="sm" onPress={() => deleteSplit(saved().id)}>
                Delete
              </Button>
            </View>
          )}
        </Each>

        <SectionLabel label="Recents" count={history().length} />
        <If when={!libraryGrid()}>
        <View class="flex-row gap-2">
          <TextButton label="Library Recents" text={`Recents ${history().length}`} onPress={() => openRecentsTab()} />
        </View>
        </If>
        <Each of={history().slice(0, 6)}>
          {(entry) => (
            <ListRow
              label={entry().title || entry().url}
              accessibilityLabel={`Library Recent ${entry().title || entry().url}`}
              icon={History}
              onPress={() => openWebTab(entry().url, entry().title)}
            />
          )}
        </Each>

        <SectionLabel label="Downloads" count={downloadList().length} />
        <If when={!libraryGrid()}>
        <View class="flex-row gap-2">
          <TextButton label="Library Downloads" text={`Downloads ${downloadList().length}`} onPress={() => openDownloadsTab()} />
        </View>
        </If>
        <Each of={downloadList().slice(0, 3)}>
          {(item) => (
            <ListRow
              label={item().filename}
              accessibilityLabel={`Library Download ${item().filename}`}
              detail={item().state}
              icon={Download}
              onPress={() => openDownloadsTab()}
            />
          )}
        </Each>

        <If when={!libraryGrid()}>
          <SectionLabel label="Settings" />
          <ListRow label="Settings and appearance" accessibilityLabel="Library Settings" icon={Settings} onPress={() => openSettingsTab()} />
        </If>
      </PageScroll>
    </PaneShell>
  );
}

function WikiIndexPage(props: { paneId: string; canClose: boolean }) {
  const sp = computed(() => space());
  return (
    <PaneShell paneId={props.paneId} title="Wiki" canClose={props.canClose}>
      <View class="flex-1 flex-col gap-2 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
        <PageTitle title={`Wiki · ${sp().name}`} detail={`${wikiPages().length} pages in this Space`} />
        <View class="flex-row flex-wrap gap-2">
          <TextButton label="Wiki Sources" text={`Sources ${sources().length}`} onPress={() => openSourcesTab()} />
          <TextButton label="Wiki Lint" text={`Lint ${lintItems().length}`} onPress={() => { runLint(); openLintTab(); }} />
          <TextButton label="Wiki Graph" text="Graph" onPress={() => openGraphTab()} />
        </View>
        <Scroll class="flex-1" contentClass="gap-1 p-1">
          <Each of={wikiPages()}>
            {(page) => (
              <ListRow
                label={page().title}
                accessibilityLabel={`Open Wiki page ${page().title}`}
                icon={BookOpen}
                onPress={() => { loadWikiPage(page().path); openWikiPageTab(page().path, page().title); }}
              />
            )}
          </Each>
          <If when={wikiPages().length === 0}>
            <EmptyState icon={BookOpen} title="No Wiki pages yet" body="Capture a page, then ingest it from Sources." actionLabel="Open Sources" onAction={() => openSourcesTab()} />
          </If>
        </Scroll>
      </View>
    </PaneShell>
  );
}

function SourcesPage(props: { paneId: string; canClose: boolean; selectedPath: string }) {
  return <SourcesPane paneId={props.paneId} canClose={props.canClose} selectedPath={props.selectedPath} />;
}

function LintPage(props: { paneId: string; canClose: boolean }) {
  return <LintPane paneId={props.paneId} canClose={props.canClose} />;
}

function GraphPage(props: { paneId: string; canClose: boolean }) {
  return <GraphPane paneId={props.paneId} canClose={props.canClose} />;
}

function NotesIndexPage(props: { paneId: string; canClose: boolean }) {
  return (
    <PaneShell paneId={props.paneId} title="Notes" canClose={props.canClose}>
      <View class="flex-1 flex-col gap-2 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
        <View class="flex-row items-center gap-2">
          <PageTitle title="Notes" fill />
          <TextButton
            label="New note"
            text="New note"
            primary
            onPress={() => {
              const path = createPage("note", "New note", "# New note");
              if (path) { loadNote(path); addNoteTab(path, "New note"); }
            }}
          />
        </View>
        <Scroll class="flex-1" contentClass="gap-1 p-1">
          <Each of={notes()}>
            {(note) => (
              <ListRow
                label={note().title}
                accessibilityLabel={`Open Note ${note().title}`}
                icon={FileText}
                onPress={() => { loadNote(note().path); addNoteTab(note().path, note().title); }}
              />
            )}
          </Each>
          <If when={notes().length === 0}>
            <EmptyState icon={FileText} title="No Notes yet" body="Create a Note to draft beside your research." actionLabel="New note" onAction={() => { const path = createPage("note", "New note", "# New note"); if (path) { loadNote(path); addNoteTab(path, "New note"); } }} />
          </If>
        </Scroll>
      </View>
    </PaneShell>
  );
}

function ChatListPage(props: { paneId: string; canClose: boolean }) {
  const sp = computed(() => space());
  return (
    <PaneShell paneId={props.paneId} title="Chat" canClose={props.canClose}>
      <View class="flex-1 flex-col gap-2 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
        <View class="flex-row items-center gap-2">
          <PageTitle title="Chat" fill />
          <TextButton
            label="New chat"
            text="New chat"
            primary
            onPress={() => { const id = startNewChat("New chat"); addChatTab(id, "New chat"); }}
          />
        </View>
        <Scroll class="flex-1" contentClass="gap-1 p-1">
          <Each of={sp().chatThreads}>
            {(thread) => (
              <ListRow
                label={thread().title}
                accessibilityLabel={`Open Chat ${thread().title}`}
                detail={String(thread().messages.length)}
                icon={MessageSquare}
                onPress={() => addChatTab(thread().id, thread().title)}
              />
            )}
          </Each>
          <If when={sp().chatThreads.length === 0}>
            <EmptyState icon={MessageSquare} title="No conversations yet" body="Ask a question with the current page or Wiki as context." actionLabel="New chat" onAction={() => { const id = startNewChat("New chat"); addChatTab(id, "New chat"); }} />
          </If>
        </Scroll>
      </View>
    </PaneShell>
  );
}

function SplitsPage(props: { paneId: string; canClose: boolean }) {
  const sp = computed(() => space());
  const paneKinds: Array<[string, string, () => void]> = [
    ["Webpage", "Add Webpage pane", () => addPane()],
    ["Chat", "Add Chat pane", () => addKindPane("chat", sp().activeChatId ?? "")],
    ["Note", "Add Note pane", () => addKindPane("note", activeNotePath() ?? "")],
    ["Wiki", "Add Wiki pane", () => addKindPane("wiki", "")],
    ["Sources", "Add Sources pane", () => addKindPane("sources", "")],
    ["Lint", "Add Lint pane", () => addKindPane("lint", "")],
    ["Graph", "Add Graph pane", () => addKindPane("graph", "")],
  ];
  return (
    <PaneShell paneId={props.paneId} title={`Splits · ${sp().split.name}`} canClose={props.canClose}>
      <Scroll class="flex-1" contentClass="gap-2 p-4" style={{ backgroundColor: tokens().background }}>
        <PageTitle title={`Splits · ${sp().split.name}`} />
        <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{`${sp().split.panes.length} of 4 panes`}</Text>
        <View class="flex-row flex-wrap gap-2">
          <TextButton label="Save Split" text="Save Split" onPress={() => saveSplit(sp().split.name)} />
          <TextButton label="Gather Split context" text="Gather context" onPress={() => {
            const tab = sp().tabs.find((t) => t.id === sp().activeTabId);
            const title = tab?.content.kind === "web" ? tab.content.title : "";
            const url = tab?.content.kind === "web" ? tab.content.url : "";
            gatherContextChips(url && title ? [title] : [], url, title);
          }} />
          <TextButton label="Rename Split" text="Rename Split" onPress={() => { splitRenameDraft.set(sp().split.name); splitRenameOpen.set(true); }} />
        </View>
        <View class="flex-row gap-2">
          <Each of={SPACE_ACCENTS}>
            {(option) => (
              <TextButton
                label={`Split theme ${option().name}`}
                text={option().name}
                selected={sp().split.theme === option().token}
                onPress={() => setSplitTheme(sp().split.theme === option().token ? null : option().token)}
              />
            )}
          </Each>
        </View>
        <SectionLabel label="Panes" />
        <Each of={sp().split.panes}>
          {(pane, index) => (
            <ListRow
              label={`Pane ${index() + 1} · ${pane().kind}${pane().target ? ` · ${pane().target}` : ""}`}
              accessibilityLabel={`Pane ${index() + 1}`}
              icon={SquareSplitHorizontal}
              onPress={() => setActivePane(pane().id)}
            />
          )}
        </Each>
        <View class="flex-row flex-wrap gap-2">
          <Each of={paneKinds}>
            {(item) => <TextButton label={item()[1]} text={item()[0]} onPress={item()[2]} />}
          </Each>
        </View>
        <SectionLabel label="Saved Splits" />
        <Each of={sp().savedSplits}>
          {(saved) => (
            <View class="flex-row items-center gap-2">
              <View class="flex-1">
                <ListRow
                  label={`Saved Split ${saved().name}`}
                  accessibilityLabel={`Saved Split ${saved().name}`}
                  detail={`${saved().panes.length} ${saved().panes.length === 1 ? "pane" : "panes"}`}
                  icon={SquareSplitHorizontal}
                  onPress={() => openSplit(saved().id)}
                />
              </View>
              <Button accessibilityLabel={`Delete Split ${saved().name}`} variant="destructive" size="sm" onPress={() => deleteSplit(saved().id)}>
                Delete
              </Button>
            </View>
          )}
        </Each>
        <If when={sp().savedSplits.length === 0}>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>No saved Splits.</Text>
        </If>
      </Scroll>
      <Dialog open={splitRenameOpen()} onOpenChange={(open: boolean) => splitRenameOpen.set(open)}>
        <DialogContent width={360}>
          <View class="gap-3 p-2">
            <Text style={{ color: tokens().foreground, fontSize: 14, fontWeight: 600 }}>Rename Split</Text>
            <Input
              autoFocus
              accessibilityLabel="Split name"
              value={splitRenameDraft()}
              onValueChange={(v: string) => splitRenameDraft.set(v)}
              onSubmit={(e: { text: string }) => { renameSplit(e.text); splitRenameOpen.set(false); }}
            />
            <View class="flex-row justify-end gap-2">
              <Button accessibilityLabel="Cancel split rename" variant="secondary" onPress={() => splitRenameOpen.set(false)}>Cancel</Button>
              <Button accessibilityLabel="Save split name" onPress={() => { renameSplit(splitRenameDraft()); splitRenameOpen.set(false); }}>Save</Button>
            </View>
          </View>
        </DialogContent>
      </Dialog>
    </PaneShell>
  );
}

function RecentsPage(props: { paneId: string; canClose: boolean }) {
  const history = computed(() => browserState().history);
  return (
    <PaneShell paneId={props.paneId} title="Recents" canClose={props.canClose}>
      <View class="flex-1 flex-col gap-2 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
        <PageTitle title="Recents" detail={`${history().length} visited pages`} />
        <Scroll class="flex-1" contentClass="gap-1 p-1">
          <Each of={history()}>
            {(entry) => (
              <ListRow
                label={entry().title || entry().url}
                accessibilityLabel={`Recent ${entry().title || entry().url}`}
                detail={entry().url.replace(/^https?:\/\//, "").split("/")[0]}
                icon={History}
                onPress={() => openWebTab(entry().url, entry().title)}
              />
            )}
          </Each>
          <If when={history().length === 0}>
            <EmptyState icon={History} title="No recent pages" body="Pages you visit in this Space appear here." />
          </If>
        </Scroll>
      </View>
    </PaneShell>
  );
}

function DownloadsPage(props: { paneId: string; canClose: boolean }) {
  const list = computed(() => downloads());
  const selected = computed(() => list().find((item) => item.id === selectedDownloadId()) ?? null);
  return (
    <PaneShell paneId={props.paneId} title="Downloads" canClose={props.canClose}>
      <View class="flex-1 flex-col gap-2 p-4" style={{ backgroundColor: tokens().background, minHeight: 0 }}>
        <PageTitle title="Downloads" detail={`${list().length} files`} />
        <Scroll class="flex-1" contentClass="gap-1 p-1">
          <Each of={list()}>
            {(item) => (
              <ListRow
                label={item().filename}
                accessibilityLabel={`Download ${item().filename}`}
                detail={item().state}
                icon={Download}
                selected={selectedDownloadId() === item().id}
                onPress={() => selectedDownloadId.set(item().id)}
              />
            )}
          </Each>
          <If when={list().length === 0}>
            <EmptyState icon={Download} title="No downloads yet" body="Files downloaded by this Space appear here." />
          </If>
        </Scroll>
        <If when={selected() != null}>
          <View class="gap-1 border-t border-border p-3" style={{ flexShrink: 0 }}>
            <Text style={{ color: tokens().foreground, fontSize: 12, fontWeight: 600 }}>{selected()?.filename ?? ""}</Text>
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{selected()?.path || selected()?.url || ""}</Text>
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{selected()?.state ?? ""}</Text>
          </View>
        </If>
      </View>
    </PaneShell>
  );
}

function SettingsPage(props: { paneId: string; canClose: boolean }) {
  const sp = computed(() => space());
  return (
    <PaneShell paneId={props.paneId} title="Settings" canClose={props.canClose}>
      <PageScroll>
        <PageTitle title="Settings" detail="Appearance, browser behavior, Vault, and model settings" />
        <SectionLabel label="Appearance" />
        <View class="flex-row gap-2">
          <Each of={THEME_OPTIONS}>
            {(option) => (
              <TextButton
                label={`Theme ${option()[1]}`}
                text={option()[1]}
                selected={themeMode() === option()[0]}
                onPress={() => setThemeMode(option()[0])}
              />
            )}
          </Each>
        </View>
        <SectionLabel label="Space color" />
        <View class="flex-row flex-wrap gap-2">
          <Each of={SPACE_ACCENTS}>
            {(option) => (
              <Pressable
                accessibilityLabel={`Space color ${option().name}`}
                accessibilityState={{ selected: canonicalSpaceAccent(sp().accent) === option().token }}
                onPress={() => setSpaceAccent(option().token, sp().intensity)}
                class="flex-row items-center gap-2 px-2"
                style={{
                  minHeight: 32,
                  borderRadius: 8,
                  borderWidth: canonicalSpaceAccent(sp().accent) === option().token ? 2 : 1,
                  borderColor: canonicalSpaceAccent(sp().accent) === option().token ? tokens().primary : tokens().border,
                  backgroundColor: tokens().card,
                }}
                hoverStyle={{ backgroundColor: tokens().accent }}
                focusVisibleStyle={{ outlineWidth: 3, outlineColor: tokens().ring, outlineStyle: "solid", outlineOffset: 1 }}
              >
                <View style={{ width: 20, height: 20, borderRadius: 999, backgroundImage: spaceGradient(option().token) }} />
                <Text style={{ color: tokens().foreground, fontSize: 12 }}>{option().name}</Text>
              </Pressable>
            )}
          </Each>
        </View>
        <SectionLabel label="Tabs" />
        <View class="flex-row items-center gap-2">
          <TextButton
            label="Archive tabs older than 14 days"
            text="Archive tabs older than 14 days"
            onPress={() => {
              const count = autoArchiveTabs(14);
              settingsNotice.set(count === 0 ? "No old tabs to archive" : `Archived ${count} ${count === 1 ? "tab" : "tabs"}`);
            }}
          />
          <If when={settingsNotice() !== ""}>
            <Notice tone="info" text={settingsNotice()} />
          </If>
        </View>
        <Card>
          <SectionLabel label="Vault" />
          <Text style={{ color: tokens().foreground, fontSize: 12 }}>{`Vault folder: ${vaultRoot() || "vault/"}`}</Text>
        </Card>
        <Card>
          <SectionLabel label="LLM" />
          <Text style={{ color: tokens().foreground, fontSize: 12 }}>{`Provider: ${llmSettings().provider}`}</Text>
          <View class="flex-row gap-2">
            <TextButton label="LLM and Vault settings" text="LLM and Vault settings" onPress={() => openSettings()} />
            <TextButton label="Component gallery" text="Component gallery" onPress={() => openGallery()} />
          </View>
        </Card>
      </PageScroll>
    </PaneShell>
  );
}
