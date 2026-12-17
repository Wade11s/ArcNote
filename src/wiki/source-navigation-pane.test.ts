import { expect, test } from "nsh/test";

import { activeTab, addKindPane, browserState, captureError, lastCapture, space } from "../app/store";
import { activePane, initialState, tabKind, tabTarget } from "../app/model";
import { showSource } from "./vaultStore";

test("showSource opens a selected Sources page tab and reuses that tab", () => {
  browserState.set(initialState());
  expect(showSource("raw/first.md")).toBe(true);
  expect(tabKind(activeTab())).toBe("page");
  expect(tabTarget(activeTab())).toBe("sources:raw/first.md");
  expect(activePane(space()).kind).toBe("page");
  expect(activePane(space()).target).toBe("sources:raw/first.md");
  expect(space().split.panes.length).toBe(1);

  const tabsAfterFirst = space().tabs.length;
  expect(showSource("raw/second.md")).toBe(true);
  expect(space().tabs.length).toBe(tabsAfterFirst);
  expect(tabTarget(activeTab())).toBe("sources:raw/second.md");
  expect(activePane(space()).target).toBe("sources:raw/second.md");
  lastCapture.set({ path: "raw/second.md", title: "Second" });
  expect(showSource("raw/second.md")).toBe(true);
  expect(lastCapture()).toBe(null);
});

test("showSource opens a page tab even when the Split already has four panes", () => {
  browserState.set(initialState());
  for (let index = 0; index < 3; index++) expect(addKindPane("web")).toBe(true);
  expect(space().split.panes.length).toBe(4);
  expect(showSource("raw/first.md")).toBe(true);
  expect(space().split.panes.length).toBe(4);
  expect(activePane(space()).kind).toBe("page");
  expect(activePane(space()).target).toBe("sources:raw/first.md");
  expect(captureError()).toBe("");
});
