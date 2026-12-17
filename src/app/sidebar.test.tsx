import { expect, open, test } from "nsh/test";

async function openSidebar(reducedMotion = false) {
  const app = await open("../../App.tsx", { width: 1280, height: 820, reducedMotion });
  await app.wait(400);
  return app;
}

test("sidebar shows the Space name next to the toggle and only Tabs", async () => {
  const app = await openSidebar();
  expect(app.shows("id:sidebar")).toBe(true);
  expect(app.shows("label:Toggle sidebar")).toBe(true);
  expect(app.shows("label:Switch Space")).toBe(true);
  expect(app.shows("id:tab-0")).toBe(true);
  expect(app.shows("id:tab-1")).toBe(true);
  expect(app.shows("id:sidebar-footer")).toBe(false);
  expect(app.shows("label:Open new tab")).toBe(false);
  expect(app.shows("label:Auto-archive old tabs")).toBe(false);
  expect(app.shows("label:Theme Dark")).toBe(false);
  expect(app.shows("label:New Space")).toBe(false);
  const toggle = app.layout("label:Toggle sidebar");
  const space = app.layout("label:Switch Space");
  expect(toggle).not.toBeNull();
  expect(space).not.toBeNull();
  expect(toggle!.x).toBeLessThan(space!.x);
  expect(Math.abs(toggle!.y - space!.y)).toBeLessThan(8);
});

test("Space menu keeps navigation fixed and dismisses with Escape", async () => {
  const app = await openSidebar();
  const sidebar = app.layout("id:sidebar");

  await app.press("label:Switch Space");
  await app.waitFor("label:New Space");
  expect(app.layout("id:sidebar")).toEqual(sidebar);

  await app.keyboard.press("escape");
  await app.waitFor("label:New Space", { state: "gone" });

  await app.press("label:Switch Space");
  await app.press("label:New Space");
  await app.wait(300);
  expect(app.texts()).toContain("Space 2");
  expect(app.viewStyle("id:sidebar")?.backgroundColor).toBe("#f4a7b9ff");
  await app.press("label:Switch Space");
  await app.press("label:Switch to Work");
  await app.wait(300);
  expect(app.texts()).toContain("Work");
  expect(app.viewStyle("id:sidebar")?.backgroundColor).toBe("#78b4f2ff");
});

test("Space color and Split theme controls live in their pages", async () => {
  const app = await openSidebar(true);
  await app.press("id:tab-0");
  await app.wait(250);
  await app.press("label:Library Settings");
  await app.waitFor("label:Space color Rose");
  expect(app.accessibility("label:Space color Blue")?.selected).toBe(true);
  await app.press("label:Space color Rose");
  await app.wait(250);
  expect(app.accessibility("label:Space color Rose")?.selected).toBe(true);
  expect(app.accessibility("label:Space color Blue")?.selected).toBe(false);
  expect(app.viewStyle("id:sidebar")?.backgroundColor).toBe("#f4a7b9ff");

  await app.press("id:tab-0");
  await app.wait(200);
  await app.press("label:Library Splits page");
  await app.waitFor("label:Split theme Violet");
  await app.press("label:Split theme Violet");
  expect(app.accessibility("label:Split theme Violet")?.selected).toBe(true);
});

test("sidebar scroll region fills the sidebar with no footer", async () => {
  const app = await openSidebar();
  const scroll = app.layout("id:sidebar-scroll");
  expect(scroll).not.toBeNull();
  expect(scroll!.height).toBeGreaterThan(300);
  expect(app.shows("label:Sidebar navigation scrollbar")).toBe(true);
  const scrollbar = app.layout("label:Sidebar navigation scrollbar");
  expect(scrollbar!.x).toBeGreaterThan(200);
  expect(scrollbar!.height).toBeGreaterThan(100);
  expect(app.shows("id:sidebar-footer")).toBe(false);
});

test("Home quick actions open a Chat tab without repeating the section name", async () => {
  const app = await openSidebar();
  await app.press("label:New chat");
  await app.waitFor("label:Chat message");
  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  expect(app.texts()).not.toContain("Chat New chat");
});

test("Library opens the Splits page and deletes a saved Split directly", async () => {
  const app = await openSidebar();
  await app.press("id:tab-0");
  await app.waitFor("label:Library Splits page");
  await app.press("label:Library Splits page");
  await app.waitFor("label:Save Split");
  await app.press("label:Save Split");
  await app.waitFor("label:Saved Split Split 1");
  await app.press("label:Delete Split Split 1");
  await app.wait(250);
  expect(app.shows("label:Saved Split Split 1")).toBe(false);
});
