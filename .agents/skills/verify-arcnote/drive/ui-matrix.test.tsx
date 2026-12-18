// Page and overlay matrix drive: captures every Page and overlay across scenarios, themes,
// window sizes, sidebar widths, and reduced motion; asserts layout invariants and writes
// LAYOUT lines for the evidence table.
import { expect, test } from "nsh/test";

import { inViewport, labelsOf, openFixture, pressUntil, text, waitText, type App, type Scheme, type Scenario } from "./ui-helpers";

const RAW = ".pstack/ui-refactor/raw/current";

function checkBox(app: App, name: string, selector: string, width: number, height: number) {
  const r = inViewport(app, selector, width, height);
  if (!r.ok) console.log(`LAYOUT FAIL ${name} ${selector}: ${r.reason}`);
  return r.ok;
}

async function openPage(app: App, label: string, marker: string) {
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.type("text:Search commands, tabs and Spaces", label);
  await app.waitFor(`role:option[${label}]`);
  await app.keyboard.press("enter");
  await app.waitFor("role:dialog", { state: "gone" });
  await waitText(app, marker, 8000);
}

interface PageSpec {
  name: string;
  command: string;
  marker: string;
  /** Selectors that must be visible and unclipped at every matrix size. */
  probes: string[];
}

const PAGES: PageSpec[] = [
  { name: "home", command: "Open Home", marker: "Add tabs or files", probes: ["label:Ask anything", "label:Send prompt"] },
  { name: "library", command: "Open Library", marker: " Space", probes: ["label:Library Wiki"] },
  { name: "wiki-index", command: "Open Wiki", marker: "Wiki ·", probes: [] },
  { name: "wiki-page", command: "Open Wiki", marker: "Wiki · Work", probes: [] },
  { name: "sources", command: "Open Sources", marker: "Sources ·", probes: ["label:All sources"] },
  { name: "lint", command: "Open Lint", marker: "Lint ·", probes: ["label:Run LLM lint"] },
  { name: "graph", command: "Open Graph", marker: "Wiki Graph ·", probes: ["label:Fit graph"] },
  { name: "notes", command: "Open Notes", marker: "New note", probes: ["label:New note"] },
  { name: "chat-list", command: "Open Chat", marker: "New chat", probes: ["label:New chat"] },
  { name: "splits", command: "Open Splits", marker: "Splits ·", probes: ["label:Save Split"] },
  { name: "recents", command: "Open Recents", marker: "Recents", probes: [] },
  { name: "downloads", command: "Open Downloads", marker: "Downloads", probes: [] },
  { name: "settings", command: "Settings", marker: "Appearance", probes: ["label:Theme Dark"] },
];

async function captureMatrix(scenario: Scenario, scheme: Scheme, width: number, height: number, sidebar: 200 | 360, reduced: boolean) {
  const app = await openFixture({ scenario, scheme, width, height, reducedMotion: reduced });
  const tag = `${scenario}-${scheme}-${width}x${height}-s${sidebar}${reduced ? "-rm" : ""}`;
  await app.waitFor("id:workspace", { timeout: 15000 });
  await app.setViewport(width, height);
  await app.wait(300);
  if (sidebar === 360) {
    await app.drag("id:sidebar-resizer", { x: 400, y: 0 });
    await app.wait(200);
  } else if (sidebar === 200) {
    await app.drag("id:sidebar-resizer", { x: -300, y: 0 });
    await app.wait(200);
  }
  const sbWidth = app.layout("id:sidebar")?.width ?? 0;
  const ws = app.layout("id:workspace");
  console.log(`MATRIX ${tag} sidebarWidth=${sbWidth} workspace=${ws ? `${Math.round(ws.width)}x${Math.round(ws.height)}` : "none"}`);

  for (const spec of PAGES) {
    if (spec.name === "wiki-page") {
      if (scenario === "empty") continue;
      await openPage(app, "Open Wiki", "Wiki ·");
      const labels = labelsOf(app.accessibility());
      const pageLabel = labels.find((l) => l.startsWith("Open Wiki page "));
      if (!pageLabel) {
        console.log(`MATRIX FAIL ${tag} wiki-page: no page row`);
        continue;
      }
      await app.press(`label:${pageLabel}`);
      await waitText(app, "Wiki · ", 8000);
      await app.wait(250);
      await app.press("label:Sources tab >> nth=0");
      const wikiSources = text(app);
      expect(wikiSources).not.toContain("Unavailable source");
      expect(wikiSources).toContain("Source: ");
      await app.press("label:Backlinks tab >> nth=0");
      await app.screenshot(`${RAW}/${tag}-page-wiki-page.png`);
      console.log(`MATRIX ${tag} page-wiki-page texts=${app.texts().length}`);
      continue;
    }
    await openPage(app, spec.command, spec.marker);
    await app.wait(300);
    const probes = [...spec.probes];
    if (spec.name === "wiki-index" && scenario !== "empty") {
      // Long Wiki lists virtualize offscreen rows. Probe the first rendered row instead of
      // requiring one named fixture row to remain in the viewport.
      const row = labelsOf(app.accessibility()).find((label) => label.startsWith("Open Wiki page "));
      if (row) probes.push(`label:${row}`);
      else console.log(`MATRIX FAIL ${tag} wiki-index: no rendered page row`);
    }
    for (const probe of probes) {
      if (scenario === "empty" && probe.includes("Rendering Pipeline")) continue;
      const ok = checkBox(app, `${tag} ${spec.name}`, probe, width, height);
      const reason = inViewport(app, probe, width, height).reason;
      console.log(`MATRIX ${tag} page-${spec.name} probe=${probe} ok=${ok}${reason ? ` note=${reason}` : ""}`);
    }
    if (spec.name === "sources" && scenario !== "empty") {
      expect(text(app)).toContain("ingested");
      console.log(`MATRIX ${tag} source-statuses contain ingested=true`);
    }
    await app.screenshot(`${RAW}/${tag}-page-${spec.name}.png`);
    console.log(`MATRIX ${tag} page-${spec.name} texts=${app.texts().length}`);
  }

  // Overlays: Add menu, Space menu, command palette, Settings dialog, Note/Sources/Ingest card.
  await openPage(app, "Open Home", "Add tabs or files");
  await app.press("label:Add");
  await app.wait(700);
  console.log(`MATRIX ${tag} addmenu shown=${app.shows("label:Webpage")} texts=${text(app).slice(0, 200)}`);
  await app.screenshot(`${RAW}/${tag}-overlay-add.png`);
  if (!app.shows("label:Webpage")) await pressUntil(app, "label:Add", "label:Webpage");
  await app.keyboard.press("escape");
  await app.wait(300);

  await app.screenshot(`${RAW}/${tag}-overlay-space-before.png`);
  try {
    await pressUntil(app, "label:Switch Space", "label:New Space", 8000);
    console.log(`MATRIX ${tag} overlay-space ok=true`);
  } catch (error) {
    // Baseline product defects must not stop the rest of the evidence run. The after gate
    // rejects any `ok=false` row.
    console.log(`MATRIX ${tag} overlay-space ok=false error=${String(error).slice(0, 160)}`);
  }
  await app.screenshot(`${RAW}/${tag}-overlay-space.png`);
  await app.keyboard.press("escape");
  await app.wait(200);

  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.screenshot(`${RAW}/${tag}-overlay-palette.png`);
  await app.keyboard.press("escape");
  await app.waitFor("role:dialog", { state: "gone" });

  if (scenario === "typical" || scenario === "extreme") {
    await openPage(app, "Open Sources", "Sources ·");
    await app.wait(200);
    const ingest = labelsOf(app.accessibility()).find((l) => l.startsWith("Ingest "));
    if (ingest) {
      await app.press(`label:${ingest}`);
      await app.waitFor("text:Ingest plan", { timeout: 15000 });
      await app.screenshot(`${RAW}/${tag}-overlay-ingest-plan.png`);
      await app.press("label:Cancel ingest");
      await app.wait(200);
    }
    await app.keyboard.press("mod+k");
    await app.waitFor("role:dialog");
    await app.type("text:Search commands, tabs and Spaces", "New note");
    await app.waitFor("role:option[New note]");
    await app.keyboard.press("enter");
    await app.waitFor("role:dialog", { state: "gone" });
    await waitText(app, "Markdown body", 8000);
    await app.wait(300);
    await app.screenshot(`${RAW}/${tag}-page-note.png`);
    await app.type("label:Note body >> nth=0", "\nSecond line for the Note layout.");
    await app.wait(200);
    await app.screenshot(`${RAW}/${tag}-page-note-edited.png`);
  }

  if (scenario === "empty") {
    await openPage(app, "Open Sources", "Sources · 0");
    await app.screenshot(`${RAW}/${tag}-state-empty-sources.png`);
    await openPage(app, "Open Lint", "Lint ·");
    await app.screenshot(`${RAW}/${tag}-state-empty-lint.png`);
    await openPage(app, "Open Graph", "Wiki Graph ·");
    await app.screenshot(`${RAW}/${tag}-state-empty-graph.png`);
  }

  const webviews = app.storage()["diag.webviews"];
  console.log(`MATRIX ${tag} webviews=${webviews ?? "{}"} texts=${text(app).length}`);
}

test("matrix: typical light 1440x900 sidebar 200", async () => {
  await captureMatrix("typical", "light", 1440, 900, 200, false);
}, 300000);

test("matrix: typical dark 1440x900 sidebar 360", async () => {
  await captureMatrix("typical", "dark", 1440, 900, 360, false);
}, 300000);

test("matrix: typical light 1024x768 sidebar 200", async () => {
  await captureMatrix("typical", "light", 1024, 768, 200, false);
}, 300000);

test("matrix: typical dark 1024x768 sidebar 360", async () => {
  await captureMatrix("typical", "dark", 1024, 768, 360, false);
}, 300000);

test("matrix: typical light 720x480 sidebar 200 reduced motion", async () => {
  await captureMatrix("typical", "light", 720, 480, 200, true);
}, 300000);

test("matrix: typical dark 720x480 sidebar 200 reduced motion", async () => {
  await captureMatrix("typical", "dark", 720, 480, 200, true);
}, 300000);

test("matrix: extreme light 1440x900 sidebar 360", async () => {
  await captureMatrix("extreme", "light", 1440, 900, 360, false);
}, 420000);

test("matrix: extreme dark 1024x768 sidebar 200", async () => {
  await captureMatrix("extreme", "dark", 1024, 768, 200, false);
}, 420000);

test("matrix: empty light 1440x900 sidebar 200", async () => {
  await captureMatrix("empty", "light", 1440, 900, 200, false);
}, 240000);

test("matrix: empty dark 720x480 sidebar 200 reduced motion", async () => {
  await captureMatrix("empty", "dark", 720, 480, 200, true);
}, 240000);

test("matrix: four-pane Split in typical light 1440x900 and 720x480", async () => {
  const app = await openFixture({ scenario: "typical", scheme: "light", width: 1440, height: 900 });
  await app.waitFor("id:workspace", { timeout: 15000 });
  await app.keyboard.press("mod+shift+s");
  await app.wait(250);
  await app.keyboard.press("mod+shift+s");
  await app.wait(250);
  await app.keyboard.press("mod+shift+s");
  await waitText(app, "Pane 1 of 4", 8000);
  await app.wait(500);
  await app.screenshot(`${RAW}/typical-light-1440x900-split4.png`);
  const webviews = app.storage()["diag.webviews"];
  console.log(`MATRIX split4 webviews=${webviews ?? "{}"}`);
  await app.setViewport(720, 480);
  await app.wait(500);
  await app.screenshot(`${RAW}/typical-light-720x480-split4.png`);
  console.log(`MATRIX split4 720x480 toolbar=${app.shows("label:Capture page")} workspace=${app.shows("id:workspace")}`);
  expect(app.shows("id:workspace")).toBe(true);
}, 120000);
