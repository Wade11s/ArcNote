// What the toolbar's page controls show for the active pane: a loading page, a failed one, or a
// pane that holds no page at all.
import { expect, test } from "nsh/test";

import { canCapturePage, canReload, activePageControls, pageControls, paneStatus, reloadControl, clearPaneStatus, setPaneStatus } from "./status";
import { addKindPane, addNoteTab, addTab, browserState, setActivePane, space } from "../app/store";
import { initialState } from "../app/model";

test("a web pane that is loading reloads nothing and captures its page", () => {
  const controls = pageControls("web", { loading: true, error: "" });
  expect(controls).toEqual({ web: true, loading: true, failed: false });
  expect(reloadControl(controls)).toBe("stop");
  expect(canReload(controls)).toBe(false);
  expect(canCapturePage(controls)).toBe(true);
});

test("a web pane showing a page reloads it and captures it", () => {
  const controls = pageControls("web", { loading: false, error: "" });
  expect(reloadControl(controls)).toBe("reload");
  expect(canReload(controls)).toBe(true);
  expect(canCapturePage(controls)).toBe(true);
});

test("a failed page offers a retry and no capture", () => {
  const controls = pageControls("web", { loading: false, error: "The network is offline" });
  expect(controls.failed).toBe(true);
  expect(reloadControl(controls)).toBe("reload");
  expect(canCapturePage(controls)).toBe(false);
});

test("a Note or Chat pane has no page controls", () => {
  for (const kind of ["note", "chat", "wiki", "sources", "lint", "graph"]) {
    const controls = pageControls(kind, { loading: true, error: "stale" });
    expect(controls.web).toBe(false);
    expect(reloadControl(controls)).toBe("none");
    expect(canReload(controls)).toBe(false);
    expect(canCapturePage(controls)).toBe(false);
  }
});

test("active page controls ignore a Web pane beside the active Note", () => {
  browserState.set(initialState());
  addTab("https://example.com");
  expect(addKindPane("note", "notes/new-note.md")).toBe(true);
  addNoteTab("notes/new-note.md", "New note");
  expect(space().split.panes.map((p) => p.kind)).toEqual(["note", "web"]);
  const controls = activePageControls();
  expect(controls.web).toBe(false);
  expect(canCapturePage(controls)).toBe(false);

  setActivePane(space().split.panes[1].id);
  const selected = activePageControls();
  expect(selected.web).toBe(true);
  expect(canCapturePage(selected)).toBe(true);
});

test("a pane that stopped reporting reads as an idle web page", () => {
  expect(paneStatus("pane-gone")).toEqual({ loading: false, error: "" });
});

test("the status of one pane does not reach another, and a cleared pane is forgotten", () => {
  setPaneStatus("pane-a", { loading: true });
  setPaneStatus("pane-b", { error: "Boom" });
  expect(paneStatus("pane-a")).toEqual({ loading: true, error: "" });
  expect(paneStatus("pane-b")).toEqual({ loading: false, error: "Boom" });
  setPaneStatus("pane-a", { error: "Later" });
  expect(paneStatus("pane-a")).toEqual({ loading: true, error: "Later" });
  clearPaneStatus("pane-a");
  expect(paneStatus("pane-a")).toEqual({ loading: false, error: "" });
  clearPaneStatus("pane-b");
  expect(paneStatus("pane-b")).toEqual({ loading: false, error: "" });
});
