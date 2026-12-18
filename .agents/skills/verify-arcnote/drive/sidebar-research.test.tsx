// Sidebar deepening research scene. Drives the current macOS app in an isolated data dir:
// real pages, a real Vault, Web, Note, Chat, Wiki, Lint, Graph, Split, and multiple Spaces.
// Evidence: design/screenshots/sidebar-research/ and .pstack/verify-arcnote/last-run/.
import { expect, open, test } from "nsh/test";

const SHOTS = "design/screenshots/sidebar-research";

type App = Awaited<ReturnType<typeof open>>;

function text(app: App): string {
  return app.texts().join(" | ");
}

function dump(app: App, step: string) {
  console.log(`STEP ${step}: ${text(app)}`);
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

async function navigate(app: App, url: string) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await app.press("label:Address bar");
      await app.waitFor("label:Address", { timeout: 5000 });
      await app.clear("label:Address");
      await app.type("label:Address", url);
      await app.submit("label:Address");
      return;
    } catch (error) {
      lastError = error;
      await app.keyboard.press("escape");
      await app.wait(250);
    }
  }
  throw lastError;
}

async function add(app: App, item: string) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await app.press("label:Add");
      await app.waitFor("label:Webpage", { timeout: 8000 });
      await app.press(`label:${item}`);
      await app.wait(300);
      return;
    } catch (error) {
      await app.keyboard.press("escape");
      await app.wait(200);
      if (attempt === 4) throw error;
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

test("sidebar research scene on macOS", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820 });
  const shot = (name: string) => app.screenshot(`${SHOTS}/${name}.png`);
  await add(app, "Webpage");
  await app.waitFor("text:Example Domain", { timeout: 15000 });
  await app.wait(500);
  dump(app, "01-start");
  await shot("01-start");

  // Real second Web tab.
  await app.keyboard.press("mod+t");
  await app.wait(300);
  await navigate(app, "https://en.wikipedia.org/wiki/WebKit");
  await app.waitUntil(() => text(app).includes("en.wikipedia.org"), { timeout: 20000 });
  await app.wait(1200);
  dump(app, "02-second-web");
  await shot("02-second-web");

  // Back to the first tab and capture it.
  await app.press("id:tab-2");
  await app.waitFor("text:Example Domain", { timeout: 10000 });
  await app.press("label:Capture page");
  await app.waitFor("label:Show captured Sources", { timeout: 15000 });
  dump(app, "03-captured");
  await shot("03-captured");

  // Sources pane and ingest to Wiki.
  await app.press("label:Add");
  await app.waitFor("label:Add Sources");
  await app.press("label:Add Sources");
  await app.wait(400);
  await app.press("label:Ingest Example Domain");
  await app.waitFor("text:Ingest plan", { timeout: 120000 });
  dump(app, "04-ingest-plan");
  await shot("04-ingest-plan");
  await app.press("label:Confirm ingest");
  try {
    await app.waitFor("text:ingested", { timeout: 30000 });
  } catch (error) {
    console.log(`INGEST RETRY: ${text(app).slice(-500)}`);
    await app.press("label:Cancel ingest");
    await app.press("label:Ingest Example Domain");
    await app.waitFor("text:Ingest plan", { timeout: 120000 });
    await app.press("label:Confirm ingest");
    await app.waitFor("text:ingested", { timeout: 30000 });
  }
  await app.wait(400);
  dump(app, "05-ingested");
  await shot("05-ingested");

  // Open a Wiki page from the Wiki index.
  await add(app, "Add Wiki page");
  await app.waitFor("label:Open Wiki page Example Domain", { timeout: 5000 });
  await app.press("label:Open Wiki page Example Domain");
  await app.waitUntil(() => text(app).includes("Wiki · "), { timeout: 5000 });
  await app.wait(400);
  dump(app, "06-wiki-page");
  await shot("06-wiki-page");

  // New Chat tab, cited question, file answer to Wiki (the current Chat archive path).
  await add(app, "Add Chat");
  await app.waitFor("label:Chat message", { timeout: 5000 });
  await app.press("label:Add current Wiki page to context");
  await app.type("label:Chat message", "What does this page say? Cite it.");
  await app.press("label:Send chat message");
  await app.waitFor("text:File to Wiki", { timeout: 180000 });
  dump(app, "07-chat-answer");
  await shot("07-chat-answer");
  await app.press("label:File answer to Wiki");
  await app.waitUntil(() => text(app).includes("Filed ") && text(app).includes("Open page"), { timeout: 180000 });
  dump(app, "08-chat-filed");
  await shot("08-chat-filed");

  // New Note tab, edit, save, read.
  await add(app, "Add Note");
  await app.waitFor("label:Note title", { timeout: 5000 });
  await app.clear("label:Note title");
  await app.type("label:Note title", "Field notes");
  await app.clear("label:Note body");
  await app.type("label:Note body", "# Field notes\n\nOpen questions about WebKit and the graph.");
  await app.press("label:Save note");
  await app.waitUntil(() => text(app).includes("Last Note change"), { timeout: 5000 });
  await app.press("label:Read mode");
  await app.wait(300);
  dump(app, "09-note");
  await shot("09-note");

  // Split: add, rename, save, change, and restore the saved Split.
  await runCommand(app, "Open Splits");
  expect(text(app)).toContain("1 of 4 panes");
  await add(app, "New Split");
  await app.waitFor("text:2 of 4 panes", { timeout: 5000 });
  await app.press("label:Rename Split");
  await app.waitFor("label:Split name");
  await app.clear("label:Split name");
  await app.type("label:Split name", "Research split");
  await app.press("label:Save split name");
  await app.waitUntil(() => text(app).includes("Research split"), { timeout: 5000 });
  await app.press("label:Save Split");
  await app.waitFor("label:Saved Split Research split", { timeout: 5000 });
  await app.press("label:Add Graph pane");
  await app.waitFor("text:3 of 4 panes", { timeout: 5000 });
  dump(app, "10-split-three-panes");
  await shot("10-split-three-panes");
  await app.press("label:Saved Split Research split");
  await app.waitFor("text:2 of 4 panes", { timeout: 5000 });
  await app.wait(300);
  dump(app, "11-split-restored");
  await shot("11-split-restored");

  // Lint and Graph entries.
  await add(app, "Add Lint");
  await app.waitUntil(() => text(app).includes("Lint ·"), { timeout: 5000 });
  await app.wait(300);
  dump(app, "12-lint");
  await shot("12-lint");
  await add(app, "Add Graph");
  await app.waitUntil(() => text(app).includes("Wiki Graph ·"), { timeout: 5000 });
  await app.wait(400);
  dump(app, "13-graph");
  await shot("13-graph");

  // Tab archive and restore. Tab actions show on row hover, so hover the Home row first.
  await app.hover("id:tab-1");
  const archiveLabel = findLabel(app.accessibility(), (label) => label.startsWith("Archive "));
  expect(archiveLabel).not.toBeNull();
  await app.press(`label:${archiveLabel} >> nth=0`);
  await app.waitFor("text:archived", { timeout: 5000 });
  dump(app, "14-archived");
  await shot("14-archived");
  const restoreLabel = findLabel(app.accessibility(), (label) => label.startsWith("Restore "));
  expect(restoreLabel).not.toBeNull();
  await app.press(`label:${restoreLabel} >> nth=0`);
  await app.wait(300);
  expect(text(app)).not.toContain("archived");
  dump(app, "15-restored-tab");
  await shot("15-restored-tab");

  // Command palette: try a Wiki lookup.
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.type("text:Search commands, tabs and Spaces", "wiki");
  await app.wait(300);
  dump(app, "16-palette-wiki");
  await shot("16-palette-wiki");
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog", { state: "gone" });

  // Second Space with its own note, then switch back.
  await spaceItem(app, "New Space");
  await app.waitFor("text:Space 2", { timeout: 5000 });
  await spaceItem(app, "Rename Space 2");
  await app.waitFor("label:Space name");
  await app.clear("label:Space name");
  await app.type("label:Space name", "Research");
  await app.press("label:Save name");
  await app.waitUntil(() => text(app).includes("Research"), { timeout: 5000 });
  await app.press("label:New note");
  await app.waitFor("label:Note title", { timeout: 5000 });
  await app.wait(300);
  dump(app, "17-space-research");
  await shot("17-space-research");
  await spaceItem(app, "Switch to Work");
  await app.waitFor("text:Work", { timeout: 5000 });
  await app.wait(300);
  dump(app, "18-back-work");
  await shot("18-back-work");

  // Settings dialog and appearance switch.
  await runCommand(app, "Settings");
  await app.press("label:LLM and Vault settings");
  await app.waitFor("text:LLM provider", { timeout: 5000 });
  await app.wait(200);
  dump(app, "19-settings");
  await shot("19-settings");
  await app.press("label:Cancel settings");
  await app.waitFor("text:LLM provider", { state: "gone" });
  await app.press("label:Theme Dark");
  await app.wait(500);
  dump(app, "20-dark");
  await shot("20-dark");
  await app.press("label:Theme Light");
  await app.wait(500);

  // Minimum window.
  await app.setViewport(720, 480);
  await app.wait(500);
  dump(app, "21-min-window");
  await shot("21-min-window");

  await app.wait(600);
  console.log("RESEARCH SCENE DONE");
}, 600000);
