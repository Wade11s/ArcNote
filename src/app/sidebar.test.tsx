import { expect, open, test } from "nsh/test";

async function openSidebar(reducedMotion = false) {
  const app = await open("../../App.tsx", { width: 1280, height: 820, reducedMotion });
  await app.wait(400);
  return app;
}

test("sidebar New Split adds a pane without adding a tab", async () => {
  const app = await openSidebar();
  expect(app.texts()).toContain("1 tab");
  expect(app.texts()).toContain("1 of 4 panes");
  expect(app.texts()).not.toContain("No pinned tabs");
  expect(app.accessibility("id:current-split")?.role).toBe("text");

  await app.press("label:New Split");

  expect(app.texts()).toContain("1 tab");
  expect(app.texts()).toContain("2 of 4 panes");
  expect(app.texts()).not.toContain("2 tabs");
});

test("Space menu keeps navigation fixed and dismisses with Escape", async () => {
  const app = await openSidebar();
  const quickLink = app.layout("id:quick-link-search");

  await app.press("label:Switch Space");
  await app.waitFor("label:New Space");
  expect(app.layout("id:quick-link-search")).toEqual(quickLink);

  await app.keyboard.press("escape");
  await app.waitFor("label:New Space", { state: "gone" });

  await app.press("label:Switch Space");
  await app.press("label:New Space");
  expect(app.texts()).toContain("Space 2");
  await app.press("label:Switch Space");
  await app.press("label:Switch to Work");
  expect(app.texts()).toContain("Work");
});

test("Space and Split colors have distinct human names and selected states", async () => {
  const app = await openSidebar(true);
  expect(app.accessibility("label:Accent Blue")?.selected).toBe(true);
  expect(app.layout("label:Split theme Blue")?.height).toBe(24);
  expect(app.shows("label:Accent browser-add")).toBe(false);

  await app.press("label:Accent Rose");
  expect(app.accessibility("label:Accent Rose")?.selected).toBe(true);
  expect(app.accessibility("label:Accent Blue")?.selected).toBe(false);

  await app.press("label:Split theme Violet");
  expect(app.accessibility("label:Split theme Violet")?.selected).toBe(true);
});

test("sidebar scroll region ends at its own footer", async () => {
  const app = await openSidebar();
  const scroll = app.layout("id:sidebar-scroll");
  const footer = app.layout("id:sidebar-footer");
  expect(scroll).not.toBeNull();
  expect(footer).not.toBeNull();
  expect(scroll!.y + scroll!.height <= footer!.y).toBe(true);
  expect(app.viewStyle("id:sidebar-footer")?.backgroundColor).not.toBeNull();
  expect(app.shows("label:Sidebar navigation scrollbar")).toBe(true);
  const scrollbar = app.layout("label:Sidebar navigation scrollbar");
  expect(scrollbar!.x).toBeGreaterThan(200);
  expect(scrollbar!.height).toBeGreaterThan(100);

  await app.scroll("id:sidebar-scroll", 1200);
  const scrolled = app.layout("id:sidebar-scroll");
  const scrolledFooter = app.layout("id:sidebar-footer");
  expect(scrolled!.y + scrolled!.height <= scrolledFooter!.y).toBe(true);
});

test("Note and Chat navigation rows do not repeat their section names", async () => {
  const app = await openSidebar();
  await app.press("label:New note");
  await app.press("label:New chat");
  expect(app.texts()).not.toContain("Note New note");
  expect(app.texts()).not.toContain("Chat New chat");
});
