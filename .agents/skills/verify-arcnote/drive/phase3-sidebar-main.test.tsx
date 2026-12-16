import { expect, open, test } from "nsh/test";

const EVIDENCE = ".pstack/verify-arcnote/last-run";
const SHOTS = "design/screenshots/phase3/sidebar";

async function proveSidebar(scheme: "light" | "dark") {
  const app = await open("../../../../App.tsx", {
    width: 1280,
    height: 820,
    colorScheme: scheme,
    reducedMotion: scheme === "dark",
  });
  await app.wait(600);
  console.log(`${scheme.toUpperCase()} BEFORE:`, app.texts().join(" | "));
  expect(app.texts()).toContain("1 of 4 panes");
  expect(app.texts()).not.toContain("No pinned tabs");
  expect(app.accessibility("id:current-split")?.role).toBe("text");
  expect(app.layout("label:Split theme Blue")?.height).toBe(24);
  expect(app.shows("label:Sidebar navigation scrollbar")).toBe(true);
  const scrollbar = app.layout("label:Sidebar navigation scrollbar");
  console.log(`${scheme.toUpperCase()} SCROLLBAR:`, scrollbar);
  expect(scrollbar!.x).toBeGreaterThan(200);
  expect(scrollbar!.height).toBeGreaterThan(100);
  await app.screenshot(`${SHOTS}/${scheme}-01-top.png`);

  for (let i = 0; i < 4; i++) {
    await app.keyboard.press("tab");
    await app.wait(120);
  }
  await app.screenshot(`${SHOTS}/${scheme}-02-focus.png`);

  const quickLink = app.layout("id:quick-link-search");
  await app.press("label:Switch Space");
  await app.waitFor("label:New Space");
  expect(app.layout("id:quick-link-search")).toEqual(quickLink);
  console.log(`${scheme.toUpperCase()} SPACE MENU:`, app.texts().join(" | "));
  await app.screenshot(`${SHOTS}/${scheme}-03-space-menu.png`);
  await app.keyboard.press("escape");
  await app.waitFor("label:New Space", { state: "gone" });

  await app.press("label:Switch Space");
  await app.press("label:New Space");
  expect(app.texts()).toContain("Space 2");
  await app.wait(250);
  await app.screenshot(`${SHOTS}/${scheme}-04-space-switch.png`);
  await app.press("label:Switch Space");
  await app.press("label:Switch to Work");
  expect(app.texts()).toContain("Work");

  await app.press("label:New Split");
  expect(app.texts()).toContain("2 of 4 panes");
  expect(app.texts()).toContain("1 tab");
  expect(app.texts()).not.toContain("2 tabs");
  await app.screenshot(`${SHOTS}/${scheme}-05-new-split.png`);

  await app.press("label:New note");
  await app.press("label:New chat");
  expect(app.texts()).not.toContain("Note New note");
  expect(app.texts()).not.toContain("Chat New chat");
  await app.scroll("id:sidebar-scroll", -2400);
  await app.wait(250);
  await app.screenshot(`${SHOTS}/${scheme}-06-tabs.png`);

  await app.scroll("id:sidebar-scroll", 2400);
  await app.wait(300);
  const scroll = app.layout("id:sidebar-scroll");
  const footer = app.layout("id:sidebar-footer");
  expect(scroll).not.toBeNull();
  expect(footer).not.toBeNull();
  expect(scroll!.y + scroll!.height <= footer!.y).toBe(true);
  expect(app.viewStyle("id:sidebar-footer")?.backgroundColor).not.toBeNull();
  await app.screenshot(`${SHOTS}/${scheme}-07-bottom.png`);

  await app.press("label:Accent Rose");
  await app.press("label:Split theme Violet");
  expect(app.accessibility("label:Accent Rose")?.selected).toBe(true);
  expect(app.accessibility("label:Accent Blue")?.selected).toBe(false);
  expect(app.accessibility("label:Split theme Violet")?.selected).toBe(true);
  await app.screenshot(`${SHOTS}/${scheme}-08-colors.png`);

  await app.press("label:Toggle sidebar");
  await app.waitFor("id:sidebar", { state: "gone" });
  await app.keyboard.press("mod+\\");
  await app.waitFor("id:sidebar");
  console.log(`${scheme.toUpperCase()} AFTER:`, app.texts().join(" | "));
  console.log(`${scheme.toUpperCase()} REDUCED MOTION:`, scheme === "dark" ? "enabled" : "system default");
  console.log("Outside menu press is not automated: nsh/test rejects presses covered by the menu backdrop.");
  await app.screenshot(`${SHOTS}/${scheme}-09-final.png`);
  await app.screenshot(`${EVIDENCE}/${scheme}-sidebar-final.png`);
}

test("Phase 3 sidebar fixed paths in Light", async () => {
  await proveSidebar("light");
}, 90000);

test("Phase 3 sidebar fixed paths in Dark with reduced motion", async () => {
  await proveSidebar("dark");
}, 90000);
