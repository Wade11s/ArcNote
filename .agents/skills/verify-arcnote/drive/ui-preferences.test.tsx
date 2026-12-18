// Sidebar preferences drive: the Space gradient stays, tab actions show only on row hover or
// keyboard focus-within, and a Source keeps its domain and capture year.
//
// The first test characterizes what must not change: the per-Space sidebar fill, the Archive and
// Restore actions on a tab row, Close, the pinned Library row having no actions, and the Source
// detail line. The remaining tests are the target: actions absent at rest, shown on hover, hidden
// after the pointer leaves, shown when keyboard focus enters the row, and usable from the keyboard.
import { expect, test } from "nsh/test";

import { labelsOf, menuPress, openFixture, runCommand, waitText, type App } from "./ui-helpers";

const RAW = ".pstack/ui-refactor/raw/current";

function text(app: App): string {
  return app.texts().join(" | ");
}

function sidebarLabels(app: App): string[] {
  return labelsOf(app.accessibility("id:sidebar"));
}

async function switchSpace(app: App, name: string) {
  await menuPress(app, "label:Switch Space", `label:Switch to ${name}`);
  await app.wait(300);
}

/** Tabs the keyboard until the Home row reveals its actions, and reports how many it took. */
async function tabToHomeRow(app: App, limit = 40): Promise<number> {
  for (let presses = 1; presses <= limit; presses++) {
    await app.keyboard.press("tab");
    await app.wait(80);
    if (app.shows("id:archive-tab-1")) return presses;
  }
  return -1;
}

test("preferences: characterization of gradients, tab actions, Library row, Source detail", async () => {
  const app = await openFixture({ scenario: "typical", scheme: "light" });
  await app.waitFor("id:workspace", { timeout: 15000 });
  await app.wait(300);

  // Per-Space sidebar gradient, whose resolved top stop is the recorded value.
  const workFill = app.viewStyle("id:sidebar")?.backgroundColor ?? null;
  console.log(`PREFERENCE gradient work=${workFill}`);
  expect(workFill).toBe("#78b4f2ff");
  await app.screenshot(`${RAW}/preference-rest.png`);

  await switchSpace(app, "Research");
  const researchFill = app.viewStyle("id:sidebar")?.backgroundColor ?? null;
  console.log(`PREFERENCE gradient research=${researchFill}`);
  expect(researchFill).not.toBe(workFill);
  await switchSpace(app, "Work");
  expect(app.viewStyle("id:sidebar")?.backgroundColor ?? null).toBe(workFill);

  // Archive and Restore on a tab row.
  await app.hover("id:tab-1");
  await app.press("label:Archive Home");
  await app.waitUntil(() => text(app).includes("archived"), { timeout: 5000 });
  expect(sidebarLabels(app)).toContain("Restore Home");
  await app.press("label:Restore Home");
  await app.waitUntil(() => !text(app).includes("archived"), { timeout: 5000 });
  expect(sidebarLabels(app)).toContain("Archive Home");

  // The pinned Library row keeps no actions.
  await app.hover("id:tab-0");
  expect(app.shows("id:archive-tab-0")).toBe(false);
  expect(app.shows("id:close-tab-0")).toBe(false);

  // Close removes the tab.
  await app.hover("id:tab-1");
  expect(app.shows("id:close-tab-1")).toBe(true);
  await app.press("label:Close Home");
  await app.waitUntil(() => !sidebarLabels(app).includes("Home"), { timeout: 5000 });
  expect(app.shows("label:Home")).toBe(false);

  // A Source keeps its domain and capture year.
  await runCommand(app, "Open Sources");
  await waitText(app, "Sources · ", 8000);
  await app.wait(300);
  const sources = text(app);
  console.log(`PREFERENCE source-detail ${sources.slice(0, 400)}`);
  expect(sources).toContain("fixture.local · ");
  expect(sources).toContain("2026");
  await app.screenshot(`${RAW}/preference-source-detail.png`);
}, 120000);

test("preferences: tab actions hidden at rest, shown on hover, hidden after leave", async () => {
  const app = await openFixture({ scenario: "typical", scheme: "light" });
  await app.waitFor("id:workspace", { timeout: 15000 });
  await app.wait(300);

  expect(app.shows("id:tab-1")).toBe(true);
  expect(app.shows("id:archive-tab-1")).toBe(false);
  expect(app.shows("id:close-tab-1")).toBe(false);
  console.log(`PREFERENCE rest archive=${app.shows("id:archive-tab-1")} close=${app.shows("id:close-tab-1")}`);
  await app.screenshot(`${RAW}/preference-rest.png`);

  await app.hover("id:tab-1");
  await app.waitFor("id:archive-tab-1", { timeout: 3000 });
  await app.waitFor("id:close-tab-1", { timeout: 3000 });
  console.log("PREFERENCE hover archive=true close=true");
  await app.screenshot(`${RAW}/preference-hover.png`);

  await app.hover("label:Toggle sidebar");
  await app.waitFor("id:archive-tab-1", { state: "gone", timeout: 3000 });
  await app.waitFor("id:close-tab-1", { state: "gone", timeout: 3000 });
  expect(app.shows("id:archive-tab-1")).toBe(false);
  expect(app.shows("id:close-tab-1")).toBe(false);
  console.log("PREFERENCE leave archive=false close=false");
  await app.screenshot(`${RAW}/preference-left.png`);
}, 120000);

test("preferences: keyboard focus reveals the row actions and Enter uses them", async () => {
  const app = await openFixture({ scenario: "typical", scheme: "light" });
  await app.waitFor("id:workspace", { timeout: 15000 });
  await app.wait(300);

  // Pointer away from every tab row: only the keyboard can reveal them.
  await app.hover("label:Toggle sidebar");
  expect(app.shows("id:archive-tab-1")).toBe(false);

  const presses = await tabToHomeRow(app);
  console.log(`PREFERENCE keyboard tabs-to-home-row=${presses}`);
  expect(presses).toBeGreaterThan(0);
  expect(app.shows("id:archive-tab-1")).toBe(true);
  expect(app.shows("id:close-tab-1")).toBe(true);
  await app.screenshot(`${RAW}/preference-keyboard-focus.png`);

  // The next Tab enters Archive on the same row; the row's actions stay while focus is inside.
  await app.keyboard.press("tab");
  await app.wait(120);
  expect(app.shows("id:archive-tab-1")).toBe(true);
  await app.keyboard.press("enter");
  await app.waitUntil(() => text(app).includes("archived"), { timeout: 5000 });
  expect(sidebarLabels(app)).toContain("Restore Home");
  console.log("PREFERENCE keyboard archived=true");

  await app.keyboard.press("enter");
  await app.waitUntil(() => !text(app).includes("archived"), { timeout: 5000 });
  console.log("PREFERENCE keyboard restored=true");

  // Tab from Restore to Close, then Enter: the Home tab is gone.
  await app.keyboard.press("tab");
  await app.wait(120);
  await app.keyboard.press("enter");
  await app.waitUntil(() => !sidebarLabels(app).includes("Home"), { timeout: 5000 });
  expect(app.shows("label:Home")).toBe(false);
  console.log(`PREFERENCE keyboard closed=true tabs-remaining=${app.count("id:tab-1")}`);
  await app.screenshot(`${RAW}/preference-keyboard-closed.png`);
}, 120000);

test("preferences: reduced motion reveals and hides the actions at once", async () => {
  const app = await openFixture({ scenario: "typical", scheme: "light", reducedMotion: true });
  await app.waitFor("id:workspace", { timeout: 15000 });
  await app.wait(300);

  expect(app.shows("id:archive-tab-1")).toBe(false);
  await app.hover("id:tab-1");
  await app.waitFor("id:archive-tab-1", { timeout: 1000 });
  expect(app.shows("id:close-tab-1")).toBe(true);
  await app.hover("label:Toggle sidebar");
  await app.waitFor("id:archive-tab-1", { state: "gone", timeout: 1000 });

  const presses = await tabToHomeRow(app);
  console.log(`PREFERENCE reduced-motion tabs-to-home-row=${presses}`);
  expect(presses).toBeGreaterThan(0);
  await app.screenshot(`${RAW}/preference-reduced-motion-focus.png`);
}, 120000);
