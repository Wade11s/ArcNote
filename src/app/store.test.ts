import { expect, test } from "nsh/test";

import { activePane, initialState, tabKind, tabTarget } from "./model";
import {
  activeTab,
  addChatTab,
  addKindPane,
  addNoteTab,
  addPane,
  addSpace,
  addTab,
  archiveTab,
  autoArchiveTabs,
  browserState,
  closePane,
  closeTab,
  commandPane,
  deleteSpace,
  navigate,
  openActiveChatTab,
  openLibraryTab,
  openPageTab,
  openSourcesTab,
  openWikiPageTab,
  restoreTab,
  setActivePane,
  setActiveTab,
  setLayout,
  setSpaceChangeHandler,
  space,
  startNewChat,
  switchSpace,
  updateNav,
} from "./store";

function reset() {
  browserState.set(initialState());
}

function addWeb(url = "https://example.com") {
  addTab(url);
  return activeTab();
}

function nav(url: string) {
  return { url, title: url, loading: false, canGoBack: false, canGoForward: false };
}

test("initial state opens a pinned Library tab and the Home page", () => {
  reset();
  expect(space().tabs.map(tabKind)).toEqual(["page", "page"]);
  const home = activeTab().content;
  expect(home.kind === "page" ? home.page : "").toBe("home");
  expect(activePane(space()).kind).toBe("page");
  expect(activePane(space()).target).toBe("home");
  expect(space().tabs[0].pinned).toBe(true);
});

test("Note and Chat tabs deduplicate and select their pane-0 content", () => {
  reset();
  const webId = addWeb().id;
  addNoteTab("notes/idea.md", "Idea");
  addNoteTab("notes/idea.md", "Idea again");
  expect(space().tabs.filter((t) => t.content.kind === "note").length).toBe(1);
  expect(tabKind(activeTab())).toBe("note");
  expect(activePane(space()).kind).toBe("note");
  expect(activePane(space()).target).toBe("notes/idea.md");

  const chatId = startNewChat("Research");
  addChatTab(chatId, "Research");
  addChatTab(chatId, "Research");
  expect(space().tabs.filter((t) => t.content.kind === "chat").length).toBe(1);
  expect(tabKind(activeTab())).toBe("chat");
  expect(activePane(space()).kind).toBe("chat");
  expect(activePane(space()).target).toBe(chatId);
  expect(space().activeChatId).toBe(chatId);

  setActiveTab(webId);
  expect(tabKind(activeTab())).toBe("web");
  expect(activePane(space()).kind).toBe("web");
  expect(activePane(space()).target).toBe("https://example.com");
});

test("page tabs deduplicate, encode their target, and never add a pane", () => {
  reset();
  const panesBefore = space().split.panes.length;
  openWikiPageTab("wiki/example.md", "Example");
  openWikiPageTab("wiki/example.md", "Example");
  expect(space().tabs.filter((t) => t.content.kind === "page" && t.content.page === "wiki-page").length).toBe(1);
  expect(tabKind(activeTab())).toBe("page");
  expect(activePane(space()).kind).toBe("page");
  expect(activePane(space()).target).toBe("wiki-page:wiki/example.md");
  expect(space().split.panes.length).toBe(panesBefore);

  openSourcesTab("raw/a.md");
  openSourcesTab("raw/b.md");
  expect(space().tabs.filter((t) => t.content.kind === "page" && t.content.page === "sources").length).toBe(1);
  expect(activePane(space()).target).toBe("sources:raw/b.md");
  expect(space().split.panes.length).toBe(panesBefore);

  openLibraryTab();
  const library = activeTab().content;
  expect(library.kind === "page" ? library.page : "").toBe("library");
  expect(space().split.panes.length).toBe(panesBefore);
});

test("opening a page does not split a Space that has one pane", () => {
  reset();
  openPageTab("lint", "", "Lint");
  expect(space().split.panes.length).toBe(1);
  expect(activePane(space()).kind).toBe("page");
  expect(activePane(space()).target).toBe("lint");
});

test("selecting a Note tab reuses its existing pane and layout entry", () => {
  reset();
  addWeb();
  expect(addKindPane("note", "notes/idea.md")).toBe(true);
  const notePaneId = space().split.panes[1].id;
  setLayout([0.25, 0.75]);

  addNoteTab("notes/idea.md", "Idea");

  expect(space().split.panes.length).toBe(2);
  expect(activePane(space()).id).toBe(notePaneId);
  expect(activePane(space()).kind).toBe("note");
  expect(space().split.layout).toEqual([0.75, 0.25]);
});

test("only pane 0 navigation rewrites the active Web tab", () => {
  reset();
  addWeb();
  expect(addPane("https://second.test")).toBe(true);
  const firstPaneId = space().split.panes[0].id;
  const secondPaneId = space().split.panes[1].id;

  navigate("https://nonfirst.test", secondPaneId);
  expect(tabTarget(activeTab())).toBe("https://example.com");
  expect(space().split.panes[1].target).toBe("https://nonfirst.test");

  updateNav(secondPaneId, nav("https://reported.test"));
  expect(tabTarget(activeTab())).toBe("https://example.com");
  expect(activePane(space()).target).toBe("https://example.com");
  expect(space().split.panes[1].target).toBe("https://reported.test");

  navigate("https://first.test");
  expect(tabTarget(activeTab())).toBe("https://first.test");
  expect(activePane(space()).target).toBe("https://first.test");
  expect(space().split.panes[1].target).toBe("https://reported.test");

  closePane(firstPaneId);
  expect(activePane(space()).id).toBe(secondPaneId);
  expect(activePane(space()).target).toBe("https://first.test");
  expect(tabTarget(activeTab())).toBe("https://first.test");
});

test("page commands follow the selected pane without rewriting the active tab", () => {
  reset();
  addWeb();
  expect(addPane("https://second.test")).toBe(true);
  const first = space().split.panes[0];
  const second = space().split.panes[1];

  setActivePane(second.id);
  navigate("https://selected.test");

  expect(commandPane().id).toBe(second.id);
  expect(space().split.panes[1].target).toBe("https://selected.test");
  expect(space().split.panes[0].target).toBe(first.target);
  expect(tabTarget(activeTab())).toBe(first.target);

  setActiveTab(activeTab().id);
  expect(commandPane().id).toBe(first.id);
});

test("auto-archive skips Note, Chat, and page tabs", () => {
  reset();
  const webId = addWeb().id;
  addNoteTab("notes/idea.md", "Idea");
  const noteId = activeTab().id;
  const chatId = startNewChat("Research");
  addChatTab(chatId, "Research");
  const chatTabId = activeTab().id;
  openSourcesTab();
  const pageId = activeTab().id;
  setActiveTab(webId);

  expect(autoArchiveTabs(14)).toBe(0);
  expect(space().tabs.find((t) => t.id === noteId)?.archivedAt).toBe(undefined);
  expect(space().tabs.find((t) => t.id === chatTabId)?.archivedAt).toBe(undefined);
  expect(space().tabs.find((t) => t.id === pageId)?.archivedAt).toBe(undefined);
});

test("Library tab cannot be closed or archived and the last tab stays", () => {
  reset();
  const library = space().tabs[0];
  expect(library.pinned).toBe(true);
  archiveTab(library.id);
  expect(space().tabs[0].archivedAt).toBe(undefined);
  closeTab(library.id);
  expect(space().tabs.some((t) => t.id === library.id)).toBe(true);

  const home = activeTab();
  closeTab(home.id);
  expect(space().tabs.length).toBe(1);
  expect(activeTab().id).toBe(library.id);
  closeTab(library.id);
  expect(space().tabs.length).toBe(1);
});

test("closing an active tab selects the next content", () => {
  reset();
  addWeb();
  addNoteTab("notes/idea.md", "Idea");
  const webId = space().tabs.find((t) => t.content.kind === "web")!.id;
  const noteId = activeTab().id;

  closeTab(noteId);
  expect(activeTab().id).toBe(webId);
  expect(activePane(space()).kind).toBe("web");
  expect(activePane(space()).target).toBe("https://example.com");

  closeTab(webId);
  expect(activeTab().content.kind).toBe("page");
  expect(activePane(space()).kind).toBe("page");
});

test("closing a background tab does not change the active content", () => {
  reset();
  addTab("https://background.test");
  addNoteTab("notes/idea.md", "Idea");
  const noteId = activeTab().id;
  const backgroundId = space().tabs.find((t) => t.content.kind === "web" && t.content.url === "https://background.test")!.id;

  closeTab(backgroundId);

  expect(space().tabs.some((t) => t.id === backgroundId)).toBe(false);
  expect(activeTab().id).toBe(noteId);
  expect(tabKind(activeTab())).toBe("note");
  expect(activePane(space()).target).toBe("notes/idea.md");
});

test("navigating from a Note opens a Web tab instead of rewriting the Note", () => {
  reset();
  addNoteTab("notes/idea.md", "Idea");
  const noteId = activeTab().id;
  const before = space().tabs.length;

  navigate("https://web.test");

  expect(space().tabs.length).toBe(before + 1);
  const note = space().tabs.find((t) => t.id === noteId);
  expect(note?.id).toBe(noteId);
  expect(note && tabTarget(note)).toBe("notes/idea.md");
  expect(tabKind(activeTab())).toBe("web");
  expect(tabTarget(activeTab())).toBe("https://web.test");
  expect(activePane(space()).kind).toBe("web");
});

test("openActiveChatTab reuses the active conversation instead of adding empty tabs", () => {
  reset();
  openActiveChatTab();
  const first = activeTab();
  const threadId = space().activeChatId;
  openActiveChatTab();
  expect(space().tabs.filter((t) => t.content.kind === "chat").length).toBe(1);
  expect(activeTab().id).toBe(first.id);
  expect(space().activeChatId).toBe(threadId);
  expect(space().chatThreads.length).toBe(1);
});

test("deleting the first Space preserves the survivor's Vault path", () => {
  reset();
  const first = space().id;
  addSpace("Research");
  const second = space().id;
  switchSpace(first);
  deleteSpace(first);
  expect(space().id).toBe(second);
  expect(space().vaultPath).toBe(`vault/${second}`);
  expect(browserState().spaces.length).toBe(1);
});

test("Space actions notify the Vault layer", () => {
  reset();
  let calls = 0;
  setSpaceChangeHandler(() => { calls += 1; });
  switchSpace(space().id);
  expect(calls).toBe(1);
  addSpace("Research");
  expect(calls).toBe(2);
  const research = space().id;
  switchSpace(browserState().spaces[0].id);
  expect(calls).toBe(3);
  deleteSpace(research);
  expect(calls).toBe(4);
  setSpaceChangeHandler(() => {});
});
