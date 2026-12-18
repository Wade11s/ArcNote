import { expect, open, test } from "nsh/test";

const EVIDENCE = ".pstack/verify-arcnote/last-run";
const SHOTS = "design/screenshots/phase3/sidebar";

type App = Awaited<ReturnType<typeof open>>;

async function add(app: App, item: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await app.press("label:Add");
      await app.waitFor("label:Webpage", { timeout: 5000 });
      await app.press(`label:${item}`);
      await app.wait(300);
      return;
    } catch (error) {
      await app.keyboard.press("escape");
      await app.wait(200);
      if (attempt === 3) throw error;
    }
  }
}

async function runCommand(app: App, label: string) {
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.type("text:Search commands, tabs and Spaces", label);
  await app.waitFor(`role:option[${label}]`);
  await app.keyboard.press("enter");
  await app.waitFor("role:dialog", { state: "gone" });
}

async function spaceItem(app: App, item: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await app.press("label:Switch Space");
      await app.waitFor(`label:${item}`, { timeout: 5000 });
      await app.press(`label:${item}`);
      return;
    } catch (error) {
      await app.keyboard.press("escape");
      await app.wait(200);
      if (attempt === 3) throw error;
    }
  }
}

async function proveSidebar(scheme: "light" | "dark") {
  const app = await open("../../../../App.tsx", {
    width: 1280,
    height: 820,
    colorScheme: scheme,
    reducedMotion: scheme === "dark",
  });
  await app.waitFor("label:Ask anything", { timeout: 15000 });
  expect(app.texts()).toContain("Pane 1 of 1");
  expect(app.texts()).not.toContain("No pinned tabs");
  expect(app.shows("id:sidebar-footer")).toBe(false);
  expect(app.shows("label:Sidebar navigation scrollbar")).toBe(true);
  const scrollbar = app.layout("label:Sidebar navigation scrollbar");
  expect(scrollbar!.x).toBeGreaterThan(200);
  expect(scrollbar!.height).toBeGreaterThan(100);
  await app.screenshot(`${SHOTS}/${scheme}-01-top.png`);

  for (let i = 0; i < 4; i++) {
    await app.keyboard.press("tab");
    await app.wait(120);
  }
  await app.screenshot(`${SHOTS}/${scheme}-02-focus.png`);

  await spaceItem(app, "New Space");
  expect(app.texts()).toContain("Space 2");
  await app.wait(250);
  await app.screenshot(`${SHOTS}/${scheme}-04-space-switch.png`);
  await spaceItem(app, "Switch to Work");
  expect(app.texts()).toContain("Work");

  await add(app, "New Split");
  expect(app.texts()).toContain("Pane 1 of 2");
  expect(app.shows("id:web-tab-strip")).toBe(false);
  await app.screenshot(`${SHOTS}/${scheme}-05-new-split.png`);

  await add(app, "Add Note");
  expect(app.texts()).toContain("Note · New note");
  await add(app, "Add Chat");
  expect(app.texts()).toContain("Chat · New chat");
  await app.scroll("id:sidebar-scroll", -2400);
  await app.wait(250);
  await app.screenshot(`${SHOTS}/${scheme}-06-tabs.png`);
  expect(app.shows("id:sidebar-footer")).toBe(false);

  await runCommand(app, "Settings");
  await app.press("label:Space color Rose");
  expect(app.accessibility("label:Space color Rose")?.selected).toBe(true);
  expect(app.accessibility("label:Space color Blue")?.selected).toBe(false);
  await runCommand(app, "Open Splits");
  await app.press("label:Split theme Violet");
  expect(app.accessibility("label:Split theme Violet")?.selected).toBe(true);
  expect(app.layout("label:Split theme Violet")?.height).toBe(28);
  await app.screenshot(`${SHOTS}/${scheme}-08-colors.png`);

  await app.press("label:Toggle sidebar");
  await app.waitFor("id:sidebar", { state: "gone" });
  await app.keyboard.press("mod+\\");
  await app.waitFor("id:sidebar");
  console.log(`${scheme.toUpperCase()} AFTER:`, app.texts().join(" | "));
  console.log(`${scheme.toUpperCase()} REDUCED MOTION:`, scheme === "dark" ? "enabled" : "system default");
  await app.screenshot(`${SHOTS}/${scheme}-09-final.png`);
  await app.screenshot(`${EVIDENCE}/${scheme}-sidebar-final.png`);
}

test("Phase 3 sidebar fixed paths in Light", async () => {
  await proveSidebar("light");
}, 90000);

test("Phase 3 sidebar fixed paths in Dark with reduced motion", async () => {
  await proveSidebar("dark");
}, 90000);
