import { expect, test } from "nsh/test";

import { initialState, parseState, tabKind, tabTarget, tabTitle } from "./model";

test("parseState lifts legacy Web tabs, keeps a pinned Library tab, and drops unknown fields", () => {
  const state = initialState();
  const raw = JSON.parse(JSON.stringify(state));
  const splitId = raw.spaces[0].split.id;
  raw.spaces[0].tabs = [{
    id: "legacy-tab",
    url: "https://example.com/legacy",
    title: "Legacy page",
    favicon: "legacy-icon",
    splitId,
    unknown: "drop me",
  }];
  raw.spaces[0].activeTabId = "legacy-tab";

  const parsed = parseState(JSON.stringify(raw));
  const tabs = parsed?.spaces[0].tabs ?? [];
  expect(tabs.length).toBe(2);
  expect(tabs[0].content.kind).toBe("page");
  expect(tabs[0].pinned).toBe(true);
  const tab = tabs[1];
  expect(tab?.id).toBe("legacy-tab");
  expect(tab?.content).toEqual({
    kind: "web",
    url: "https://example.com/legacy",
    title: "Legacy page",
    favicon: "legacy-icon",
  });
  expect(tab && "url" in tab).toBe(false);
  expect(tab && "unknown" in tab).toBe(false);
  expect(parsed?.spaces[0].activeTabId).toBe("legacy-tab");
});

test("parseState aligns pane 0 with the active Web tab after a legacy Note pane", () => {
  const state = initialState();
  const raw = JSON.parse(JSON.stringify(state));
  raw.spaces[0].tabs = [{ id: "web-tab", content: { kind: "web", url: "https://example.com/active", title: "Active", favicon: "" } }];
  raw.spaces[0].activeTabId = "web-tab";
  raw.spaces[0].split.panes[0].kind = "note";
  raw.spaces[0].split.panes[0].target = "notes/legacy.md";

  const parsed = parseState(JSON.stringify(raw));

  expect(parsed?.spaces[0].split.panes[0].kind).toBe("web");
  expect(parsed?.spaces[0].split.panes[0].target).toBe("https://example.com/active");
});

test("parseState keeps Note and Chat content variants", () => {
  const state = initialState();
  const raw = JSON.parse(JSON.stringify(state));
  raw.spaces[0].tabs = [
    { id: "note-tab", content: { kind: "note", notePath: "notes/idea.md", title: "Idea" } },
    { id: "chat-tab", content: { kind: "chat", conversationId: "chat-1", title: "Research" } },
  ];
  raw.spaces[0].activeTabId = "chat-tab";

  const tabs = (parseState(JSON.stringify(raw))?.spaces[0].tabs ?? []).filter((tab) => tab.content.kind !== "page" || tab.content.page !== "library");
  expect(tabs.length).toBe(2);
  expect(tabs.map(tabKind)).toEqual(["note", "chat"]);
  expect(tabs.map(tabTarget)).toEqual(["notes/idea.md", "chat-1"]);
  expect(tabs.map(tabTitle)).toEqual(["Idea", "Research"]);
});

test("parseState keeps page tabs and aligns pane 0 with their encoded target", () => {
  const state = initialState();
  const raw = JSON.parse(JSON.stringify(state));
  raw.spaces[0].tabs = [{ id: "wiki-tab", content: { kind: "page", page: "wiki-page", target: "wiki/example.md", title: "Example" } }];
  raw.spaces[0].activeTabId = "wiki-tab";

  const parsed = parseState(JSON.stringify(raw));
  const tab = parsed?.spaces[0].tabs.find((item) => item.id === "wiki-tab");
  expect(tab && tabKind(tab)).toBe("page");
  expect(tab && tabTarget(tab)).toBe("wiki-page:wiki/example.md");
  expect(tab && tabTitle(tab)).toBe("Example");
  expect(parsed?.spaces[0].split.panes[0].kind).toBe("page");
  expect(parsed?.spaces[0].split.panes[0].target).toBe("wiki-page:wiki/example.md");
});

test("parseState creates Library and Home tabs when saved tabs are invalid", () => {
  const state = initialState();
  const raw = JSON.parse(JSON.stringify(state));
  raw.spaces[0].tabs = [{ id: "broken", content: { kind: "unknown" } }];
  raw.spaces[0].activeTabId = "broken";

  const parsed = parseState(JSON.stringify(raw));
  const tabs = parsed?.spaces[0].tabs ?? [];
  expect(tabs.length).toBe(2);
  expect(tabs[0].content.kind).toBe("page");
  expect(tabs[0].content.kind === "page" && tabs[0].content.page).toBe("library");
  expect(tabs[1].content.kind).toBe("page");
  expect(tabs[1].content.kind === "page" && tabs[1].content.page).toBe("home");
  expect(parsed?.spaces[0].activeTabId).toBe(tabs[1].id);
  expect(parsed?.spaces[0].split.panes[0].kind).toBe("page");
  expect(parsed?.spaces[0].split.panes[0].target).toBe("home");
});
