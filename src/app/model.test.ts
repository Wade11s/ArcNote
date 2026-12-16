import { expect, test } from "nsh/test";

import { initialState, parseState, tabKind, tabTarget, tabTitle } from "./model";

test("parseState lifts legacy Web tabs and drops unknown fields", () => {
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
  const tab = parsed?.spaces[0].tabs[0];
  expect(tab?.id).toBe("legacy-tab");
  expect(tab?.content).toEqual({
    kind: "web",
    url: "https://example.com/legacy",
    title: "Legacy page",
    favicon: "legacy-icon",
  });
  expect(tab && "url" in tab).toBe(false);
  expect(tab && "unknown" in tab).toBe(false);
});

test("parseState aligns pane 0 with the active Web tab after a legacy Note pane", () => {
  const state = initialState();
  const raw = JSON.parse(JSON.stringify(state));
  raw.spaces[0].split.panes[0].kind = "note";
  raw.spaces[0].split.panes[0].target = "notes/legacy.md";
  raw.spaces[0].tabs[0].content.url = "https://example.com/active";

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

  const tabs = parseState(JSON.stringify(raw))?.spaces[0].tabs ?? [];
  expect(tabs.length).toBe(2);
  expect(tabs.map(tabKind)).toEqual(["note", "chat"]);
  expect(tabs.map(tabTarget)).toEqual(["notes/idea.md", "chat-1"]);
  expect(tabs.map(tabTitle)).toEqual(["Idea", "Research"]);
});

test("parseState keeps at least one tab when saved tabs are invalid", () => {
  const state = initialState();
  const raw = JSON.parse(JSON.stringify(state));
  raw.spaces[0].tabs = [{ id: "broken", content: { kind: "unknown" } }];
  raw.spaces[0].activeTabId = "broken";

  const parsed = parseState(JSON.stringify(raw));
  expect(parsed?.spaces[0].tabs.length).toBe(1);
  expect(parsed?.spaces[0].tabs[0].content.kind).toBe("web");
  expect(parsed?.spaces[0].activeTabId).toBe(parsed?.spaces[0].tabs[0].id);
});
