import { expect, test } from "nsh/test";

import { activePane, initialState, tabKind, tabTarget } from "./model";
import {
  activeTab,
  addChatTab,
  addKindPane,
  addNoteTab,
  addPane,
  addTab,
  autoArchiveTabs,
  browserState,
  closePane,
  closeTab,
  commandPane,
  navigate,
  setActivePane,
  setActiveTab,
  setLayout,
  space,
  startNewChat,
  updateNav,
} from "./store";

function reset() {
  browserState.set(initialState());
}

function nav(url: string) {
  return { url, title: url, loading: false, canGoBack: false, canGoForward: false };
}

test("Note and Chat tabs deduplicate and select their pane-0 content", () => {
  reset();
  const webId = activeTab().id;
  addNoteTab("notes/idea.md", "Idea");
  addNoteTab("notes/idea.md", "Idea again");
  expect(space().tabs.length).toBe(2);
  expect(tabKind(activeTab())).toBe("note");
  expect(activePane(space()).kind).toBe("note");
  expect(activePane(space()).target).toBe("notes/idea.md");

  const chatId = startNewChat("Research");
  addChatTab(chatId, "Research");
  addChatTab(chatId, "Research");
  expect(space().tabs.length).toBe(3);
  expect(tabKind(activeTab())).toBe("chat");
  expect(activePane(space()).kind).toBe("chat");
  expect(activePane(space()).target).toBe(chatId);
  expect(space().activeChatId).toBe(chatId);

  setActiveTab(webId);
  expect(tabKind(activeTab())).toBe("web");
  expect(activePane(space()).kind).toBe("web");
  expect(activePane(space()).target).toBe("https://example.com");
});

test("selecting a Note tab reuses its existing pane and layout entry", () => {
  reset();
  expect(addKindPane("note", "notes/idea.md")).toBe(true);
  const notePaneId = space().split.panes[1].id;
  setLayout([0.25, 0.75]);

  addNoteTab("notes/idea.md", "Idea");

  expect(space().tabs.length).toBe(2);
  expect(space().split.panes.length).toBe(2);
  expect(activePane(space()).id).toBe(notePaneId);
  expect(activePane(space()).kind).toBe("note");
  expect(space().split.layout).toEqual([0.75, 0.25]);
});

test("only pane 0 navigation rewrites the active Web tab", () => {
  reset();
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

test("auto-archive skips Note and Chat tabs without history URLs", () => {
  reset();
  const webId = activeTab().id;
  addNoteTab("notes/idea.md", "Idea");
  const noteId = activeTab().id;
  const chatId = startNewChat("Research");
  addChatTab(chatId, "Research");
  const chatTabId = activeTab().id;
  setActiveTab(webId);

  expect(autoArchiveTabs(14)).toBe(0);
  expect(space().tabs.find((t) => t.id === noteId)?.archivedAt).toBe(undefined);
  expect(space().tabs.find((t) => t.id === chatTabId)?.archivedAt).toBe(undefined);
});

test("closing an active tab selects the next content and keeps the last tab", () => {
  reset();
  addNoteTab("notes/idea.md", "Idea");
  const webId = space().tabs[0].id;
  const noteId = activeTab().id;

  closeTab(noteId);
  expect(space().tabs.map((t) => t.id)).toEqual([webId]);
  expect(activeTab().id).toBe(webId);
  expect(activePane(space()).kind).toBe("web");
  expect(activePane(space()).target).toBe("https://example.com");

  closeTab(webId);
  expect(space().tabs.length).toBe(1);
  expect(activeTab().id).toBe(webId);
});

test("closing a background tab does not change the active content", () => {
  reset();
  addTab("https://background.test");
  addNoteTab("notes/idea.md", "Idea");
  const noteId = activeTab().id;
  const backgroundId = space().tabs[1].id;

  closeTab(backgroundId);

  expect(space().tabs.length).toBe(2);
  expect(activeTab().id).toBe(noteId);
  expect(tabKind(activeTab())).toBe("note");
  expect(activePane(space()).target).toBe("notes/idea.md");
});

test("navigating from a Note opens a Web tab instead of rewriting the Note", () => {
  reset();
  addNoteTab("notes/idea.md", "Idea");
  const noteId = activeTab().id;

  navigate("https://web.test");

  expect(space().tabs.length).toBe(3);
  const note = space().tabs.find((t) => t.id === noteId);
  expect(note?.id).toBe(noteId);
  expect(note && tabTarget(note)).toBe("notes/idea.md");
  expect(tabKind(activeTab())).toBe("web");
  expect(tabTarget(activeTab())).toBe("https://web.test");
  expect(activePane(space()).kind).toBe("web");
});
