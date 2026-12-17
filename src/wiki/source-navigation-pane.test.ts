import { expect, test } from "nsh/test";

import { addKindPane, browserState, captureError, commandPane, space } from "../app/store";
import { initialState } from "../app/model";
import { showSource } from "./vaultStore";

test("showSource opens a selected Sources target and reuses its pane", () => {
  browserState.set(initialState());
  expect(showSource("raw/first.md")).toBe(true);
  expect(space().split.panes.map((p) => p.kind)).toEqual(["web", "sources"]);
  expect(commandPane().kind).toBe("sources");
  expect(commandPane().target).toBe("raw/first.md");

  expect(showSource("raw/second.md")).toBe(true);
  expect(space().split.panes.length).toBe(2);
  expect(commandPane().target).toBe("raw/second.md");
});

test("showSource reports a full Split instead of losing the destination", () => {
  browserState.set(initialState());
  for (let index = 0; index < 3; index++) expect(addKindPane("web")).toBe(true);
  expect(showSource("raw/first.md")).toBe(false);
  expect(space().split.panes.some((p) => p.kind === "sources")).toBe(false);
  expect(captureError()).toContain("Close a pane");
});
