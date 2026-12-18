// Real macOS proof for the deepened Phase 3 sidebar navigation model.
// Covers the Home page, top Space switcher and gradients, Tabs-only sidebar, Library pages,
// page Tabs instead of splits, all Phase 0-3 flows, Light/Dark, reduced motion, and 720 x 480.
import { expect, open, test } from "nsh/test";

const SHOTS = "design/screenshots/sidebar-navigation";

type App = Awaited<ReturnType<typeof open>>;

function text(app: App): string {
  return app.texts().join(" | ");
}

function findLabel(node: any, match: (label: string) => boolean): string | null {
  if (!node) return null;
  const label = typeof node.label === "string" ? node.label : "";
  if (label && match(label)) return label;
  for (const child of node.children ?? []) {
    const hit = findLabel(child, match);
    if (hit) return hit;
  }
  return null;
}

function findNamed(node: any, label: string): any {
  if (!node) return null;
  if (node.label === label) return node;
  for (const child of node.children ?? []) {
    const match = findNamed(child, label);
    if (match) return match;
  }
  return null;
}

function namedNode(app: App, label: string): any {
  return findNamed(app.accessibility(), label);
}

async function waitText(app: App, needle: string, timeout = 8000) {
  await app.waitUntil(() => text(app).includes(needle), { timeout });
}

async function openMenu(app: App, trigger: string, item: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    await app.press(trigger);
    try {
      await app.waitFor(item, { timeout: 5000 });
      return;
    } catch (e) {
      console.log(`MENU ${trigger} -> ${item}: attempt ${attempt + 1} failed: ${String(e).slice(0, 180)}`);
      if (attempt === 2) throw e;
      await app.keyboard.press("escape");
      await app.wait(200);
    }
  }
}

async function menuItem(app: App, trigger: string, item: string) {
  await openMenu(app, trigger, item);
  await app.press(item);
}

async function switchSpace(app: App, name: string) {
  await menuItem(app, "label:Switch Space", `label:Switch to ${name}`);
  await waitText(app, name);
  await app.wait(300);
}

test("sidebar navigation core loop in Light", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: "light" });
  const shot = (name: string) => app.screenshot(`${SHOTS}/light-${name}.png`);
  await app.waitFor("label:Ask anything", { timeout: 15000 });
  await app.wait(500);
  console.log("LIGHT START:", text(app));
  await shot("01-home");

  expect(app.shows("id:sidebar")).toBe(true);
  expect(app.shows("id:sidebar-footer")).toBe(false);
  expect(app.shows("label:Open new tab")).toBe(false);
  expect(app.shows("label:Auto-archive old tabs")).toBe(false);
  expect(app.shows("label:Theme Dark")).toBe(false);
  expect(app.shows("label:Toggle sidebar")).toBe(true);
  expect(app.shows("label:Switch Space")).toBe(true);
  expect(app.shows("id:tab-0")).toBe(true);
  expect(app.shows("id:tab-1")).toBe(true);
  expect(app.layout("id:sidebar")?.width).toBe(220);
  expect(app.layout("id:tab-0")?.height).toBe(32);
  const toggle = app.layout("label:Toggle sidebar");
  const space = app.layout("label:Switch Space");
  expect(toggle!.x).toBeLessThan(space!.x);
  expect(Math.abs(toggle!.y - space!.y)).toBeLessThan(8);
  expect(app.shows("label:New chat")).toBe(true);
  expect(app.shows("label:New note")).toBe(true);
  expect(app.shows("label:Open Wiki")).toBe(true);
  expect(app.shows("label:Open Sources")).toBe(true);
  expect(text(app)).not.toContain("Schedule");
  expect(text(app)).not.toContain("Autopilot");

  const workColor = app.viewStyle("id:sidebar")?.backgroundColor;
  expect(workColor).toBe("#78b4f2ff");

  // Space switcher, Space options box, and per-Space gradients.
  await menuItem(app, "label:Switch Space", "label:New Space");
  await waitText(app, "Space 2");
  await app.wait(350);
  const space2Color = app.viewStyle("id:sidebar")?.backgroundColor;
  console.log("SPACE COLORS:", workColor, space2Color);
  expect(space2Color).not.toBe(workColor);
  await shot("03-space-2");
  await switchSpace(app, "Work");
  expect(app.viewStyle("id:sidebar")?.backgroundColor).toBe(workColor);

  // Library page and page Tabs.
  await app.press("id:tab-0");
  await app.waitFor("label:Library Wiki");
  await app.wait(300);
  console.log("LIBRARY:", text(app));
  await shot("04-library");
  expect(app.shows("label:Library Settings")).toBe(true);
  expect(text(app)).not.toContain("CAPTURED");

  await app.press("label:Library Wiki");
  await waitText(app, "Wiki · Work");
  expect(text(app)).toContain("Pane 1 of 1");
  await shot("05-wiki-index");

  await app.press("id:tab-0");
  await app.waitFor("label:Library Sources");
  await app.press("label:Library Sources");
  await waitText(app, "Sources · 0");
  expect(text(app)).toContain("Pane 1 of 1");

  await app.press("id:tab-0");
  await app.waitFor("label:Library Splits page");
  await app.press("label:Library Splits page");
  await waitText(app, "Splits · Split 1");
  await app.press("label:Split theme Violet");
  expect(app.accessibility("label:Split theme Violet")?.selected).toBe(true);
  await app.press("label:Save Split");
  await app.waitFor("label:Saved Split Split 1");
  await shot("06-splits");
  await app.press("label:Delete Split Split 1");
  await app.wait(250);
  expect(app.shows("label:Saved Split Split 1")).toBe(false);
  expect(text(app)).toContain("Pane 1 of 1");

  // Home -> Webpage -> Capture -> Sources -> Ingest.
  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  await menuItem(app, "label:Add", "label:Webpage");
  await app.waitFor("text:Example Domain", { timeout: 20000 });
  expect(text(app)).toContain("Pane 1 of 1");
  await app.press("label:Capture page");
  await app.waitFor("label:Capture result", { timeout: 15000 });
  await waitText(app, "Captured Example Domain");
  await shot("07-captured");
  await app.press("label:Show captured Sources");
  await waitText(app, "Sources · 1");
  expect(text(app)).toContain("Pane 1 of 1");
  await shot("08-sources");
  await app.press("label:Ingest Example Domain");
  await app.waitFor("text:Ingest plan", { timeout: 120000 });
  await app.press("label:Confirm ingest");
  await app.waitFor("text:ingested", { timeout: 30000 });
  await app.wait(300);
  await shot("09-ingested");

  // Wiki page opens as a page Tab, not a split.
  await app.press("id:tab-0");
  await app.waitFor("label:Library Wiki page Example Domain", { timeout: 5000 });
  await app.press("label:Library Wiki page Example Domain");
  await waitText(app, "Wiki · Example Domain");
  expect(text(app)).toContain("Pane 1 of 1");
  await shot("10-wiki-page");

  // Note edit and title sync.
  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  await app.press("label:New note");
  await app.waitFor("label:Note title");
  await app.clear("label:Note title");
  await app.type("label:Note title", "Field notes");
  await app.clear("label:Note body");
  await app.type("label:Note body", "# Field notes\n\nOpen questions about WebKit and the graph.");
  await app.press("label:Save note");
  await waitText(app, "Last Note change");
  await app.press("label:Read mode");
  await app.wait(250);
  expect(text(app)).toContain("Field notes");
  expect(app.accessibility("label:Field notes")?.selected).toBe(true);
  await shot("11-note");

  // Chat cited question and filing.
  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  await app.press("label:New chat");
  await app.waitFor("label:Chat message");
  await app.press("label:Add current Wiki page to context");
  await app.type("label:Chat message", "What does this page say? Cite it.");
  await app.press("label:Send chat message");
  await app.waitFor("text:File to Wiki", { timeout: 180000 });
  expect(app.accessibility("label:What does this page say? Cite it.")?.selected).toBe(true);
  await shot("12-chat-answer");
  await app.press("label:File answer to Wiki");
  await app.waitUntil(() => text(app).includes("Filed ") && text(app).includes("Open page"), { timeout: 180000 });
  await app.press("label:Open filed page");
  await waitText(app, "Wiki · ");
  expect(text(app)).toContain("Pane 1 of 1");
  await shot("13-chat-filed");

  // Lint, Graph, Recents, Downloads, Settings pages.
  await app.press("id:tab-0");
  await app.waitFor("label:Library Lint");
  await app.press("label:Library Lint");
  await waitText(app, "Lint ·");
  await shot("14-lint");
  await app.press("id:tab-0");
  await app.waitFor("label:Library Graph");
  await app.press("label:Library Graph");
  await waitText(app, "Wiki Graph ·");
  await shot("15-graph");
  await app.press("id:tab-0");
  await app.waitFor("label:Library Recents");
  await app.press("label:Library Recents");
  await waitText(app, "Recents");
  expect(text(app)).toContain("Example Domain");
  await app.press("label:Recent Example Domain");
  await waitText(app, "Pane 1 of 1");
  await app.press("id:tab-0");
  await app.waitFor("label:Library Downloads");
  await app.press("label:Library Downloads");
  await waitText(app, "Downloads");
  expect(text(app)).toContain("No downloads yet");
  await shot("16-downloads");

  await app.press("id:tab-0");
  await app.waitFor("label:Library Settings");
  await app.press("label:Library Settings");
  await app.waitFor("label:Space color Violet");
  await app.press("label:Space color Violet");
  await app.wait(300);
  expect(app.viewStyle("id:sidebar")?.backgroundColor).toBe("#c7a6f2ff");
  await app.press("label:Theme Dark");
  await app.wait(400);
  expect(app.viewStyle("id:sidebar")?.backgroundColor).toBe("#231b2eff");
  await shot("17-settings-dark");
  await app.press("label:Theme Light");
  await app.wait(400);
  await app.press("label:Space color Blue");
  await app.wait(300);

  // Explicit New Split adds a pane without adding a tab.
  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  const tabsBefore = app.texts().filter((line) => /^(Library|Home|Field notes|Chat|Wiki|Sources|Splits|Recents|Downloads|Settings)$/.test(line)).length;
  await menuItem(app, "label:Add", "label:New Split");
  await app.wait(300);
  expect(text(app)).toContain("Pane 1 of 2");
  const tabsAfter = app.texts().filter((line) => /^(Library|Home|Field notes|Chat|Wiki|Sources|Splits|Recents|Downloads|Settings)$/.test(line)).length;
  expect(tabsAfter).toBe(tabsBefore);
  expect(app.shows("id:web-pane-header")).toBe(true);
  await shot("18-split");

  // The second pane receives navigation and Capture without rewriting the active Home tab.
  await app.press("id:pane-frame-1", { position: { x: 20, y: 12 } });
  expect(namedNode(app, "Active pane 2")).not.toBeNull();
  await app.keyboard.press("mod+l");
  await app.waitFor("label:Address");
  await app.clear("label:Address");
  await app.type("label:Address", "https://example.org/");
  await app.keyboard.press("enter");
  await app.waitUntil(() => text(app).includes("example.org"), { timeout: 20000 });
  expect(namedNode(app, "Active pane 2")).not.toBeNull();
  expect(app.accessibility("id:tab-1")?.selected).toBe(true);
  await shot("18b-second-pane");
  await app.keyboard.press("mod+shift+a");
  await app.waitFor("label:Capture result", { timeout: 15000 });
  await app.press("label:Show captured Sources");
  await waitText(app, "Sources · 2");
  expect(text(app)).toContain("Pane 1 of 2");
  await shot("18c-second-pane-source");

  // Archive and restore a tab. Tab actions show on row hover, so hover the Home row first.
  await app.hover("id:tab-1");
  const archiveLabel = findLabel(app.accessibility(), (label) => label.startsWith("Archive "));
  expect(archiveLabel).not.toBeNull();
  await app.press(`label:${archiveLabel}`);
  await app.waitFor("text:archived");
  const restoreLabel = findLabel(app.accessibility(), (label) => label.startsWith("Restore "));
  expect(restoreLabel).not.toBeNull();
  await app.press(`label:${restoreLabel}`);
  await app.wait(200);
  expect(text(app)).not.toContain("archived");

  // Home prompt and Add tabs or files start a Chat.
  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  await app.press("label:Add tabs or files");
  await app.waitFor("label:Add Wiki page Example Domain");
  await app.press("label:Add Wiki page Example Domain");
  await app.wait(200);
  await shot("19-home-context");
  await app.type("label:Ask anything", "What does Example Domain say?");
  await app.press("label:Send prompt");
  await app.waitFor("label:Chat message", { timeout: 5000 });
  await waitText(app, "What does Example Domain say?");
  await shot("20-home-prompt-chat");
  await app.wait(600);
  console.log("LIGHT CORE LOOP DONE");
}, 900000);

test("sidebar navigation Dark, reduced motion, and 720 x 480", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: "dark", reducedMotion: true });
  const shot = (name: string) => app.screenshot(`${SHOTS}/dark-${name}.png`);
  await app.waitFor("label:Ask anything", { timeout: 15000 });
  await app.wait(400);
  expect(app.viewStyle("id:sidebar")?.backgroundColor).toBe("#1b2632ff");
  await shot("01-home");
  await app.press("label:Switch Space");
  await app.waitFor("label:New Space");
  await app.press("label:New Space");
  await waitText(app, "Space 2");
  await app.wait(300);
  expect(app.viewStyle("id:sidebar")?.backgroundColor).toBe("#2c1b22ff");
  await shot("02-space-2");
  await switchSpace(app, "Work");
  await app.press("id:tab-0");
  await app.waitFor("label:Library Settings");
  await shot("03-library");
  await app.setViewport(720, 480);
  await app.wait(400);
  expect(app.shows("id:sidebar")).toBe(true);
  expect(app.shows("id:workspace")).toBe(true);
  expect(app.shows("label:Ask anything") || app.shows("label:Library Settings")).toBe(true);
  await shot("04-720x480");
  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  await shot("05-720x480-home");
  console.log("DARK REDUCED MOTION DONE");
}, 120000);
