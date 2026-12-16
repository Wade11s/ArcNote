// The address bar's rules: which rows a draft offers and what Enter commits to. The views read
// these, so a change to the list's order or to the commit rule fails here first.
import { expect, test } from "nsh/test";

import { resolveDraft, suggestionRows, type Suggestion } from "./suggest";

const tabs = [
  { id: "tab-1", label: "Example Domain", target: "https://example.com/" },
  { id: "tab-2", label: "Reading notes", target: "notes/reading.md" },
];

const history = [
  { url: "https://example.com/", title: "Example Domain" },
  { url: "https://docs.example.org/guide", title: "Guide" },
];

const rows = (draft: string) => suggestionRows({ draft, tabs, history });

test("an empty draft lists open tabs, then history, and no search row", () => {
  const list = rows("");
  expect(list.map((r) => r.kind)).toEqual(["tab", "tab", "history"]);
  expect(list.map((r) => r.id)).toEqual(["tab:tab-1", "tab:tab-2", "url:https://docs.example.org/guide"]);
});

test("a history entry an open tab already shows is not repeated", () => {
  expect(rows("").filter((r) => r.detail === "https://example.com/").length).toBe(1);
});

test("a draft that has words adds one search row last", () => {
  const list = rows("unmatched words");
  const last = list[list.length - 1];
  expect(last.kind).toBe("search");
  expect(last.id).toBe("search:unmatched words");
  expect(last.label).toBe("Search for \u201cunmatched words\u201d");
  expect(last.detail).toContain("unmatched");
});

test("a draft matches a tab's title and a history entry's address", () => {
  expect(rows("reading").map((r) => r.id)).toEqual(["tab:tab-2", "search:reading"]);
  expect(rows("docs.example.org").map((r) => r.id)).toEqual(["url:https://docs.example.org/guide", "search:docs.example.org"]);
});

test("the list stops at its limit even with a search row", () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ id: `tab-${i}`, label: `Page ${i}`, target: `https://p${i}.test/` }));
  const list = suggestionRows({ draft: "page", tabs: many, history: [], limit: 3 });
  expect(list.length).toBe(3);
});

test("Enter commits to the row a typed title names", () => {
  const list = rows("");
  const commit = resolveDraft("Reading notes", list);
  expect(commit.kind).toBe("row");
  expect((commit as { row: Suggestion }).row.id).toBe("tab:tab-2");
});

test("Enter commits to the row a typed address names, so a known address opens once", () => {
  const commit = resolveDraft("https://docs.example.org/guide", rows(""));
  expect(commit.kind).toBe("row");
  expect((commit as { row: Suggestion }).row.id).toBe("url:https://docs.example.org/guide");
});

test("Enter on a new address navigates to it as typed", () => {
  const commit = resolveDraft("  example.net/new  ", rows("example.net"));
  expect(commit).toEqual({ kind: "navigate", address: "example.net/new" });
});

test("Enter on a blank draft does nothing", () => {
  expect(resolveDraft("   ", rows(""))).toEqual({ kind: "idle" });
});

test("the search row is never a commit target", () => {
  const list = rows("example.net");
  const search = list.find((r) => r.kind === "search") as Suggestion;
  const commit = resolveDraft(search.label, list);
  expect(commit.kind).toBe("navigate");
});
