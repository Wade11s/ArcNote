import { expect, open, test } from "nsh/test";

const SHOTS = "design/screenshots/phase3/panes";

type App = Awaited<ReturnType<typeof open>>;
type Scheme = "light" | "dark";

function text(app: App): string {
  return app.texts().join(" | ");
}

function dump(app: App, scheme: Scheme, name: string) {
  console.log(`${scheme.toUpperCase()} ${name}: ${text(app)}`);
}

function namedNode(app: App, label: string): any {
  const walk = (node: any): any => {
    if (!node) return null;
    if (node.label === label) return node;
    for (const child of node.children ?? []) {
      const hit = walk(child);
      if (hit) return hit;
    }
    return null;
  };
  return walk(app.accessibility());
}

function nodeWithLabelPrefix(app: App, prefix: string): any {
  const walk = (node: any): any => {
    if (!node) return null;
    if (typeof node.label === "string" && node.label.startsWith(prefix)) return node;
    for (const child of node.children ?? []) {
      const hit = walk(child);
      if (hit) return hit;
    }
    return null;
  };
  return walk(app.accessibility());
}

async function openAddMenu(app: App) {
  for (let attempt = 0; attempt < 4; attempt++) {
    await app.press("label:Add");
    try {
      await app.waitFor("label:Webpage", { timeout: 4000 });
      return;
    } catch {
      if (app.shows("label:Webpage")) {
        await app.keyboard.press("escape");
        await app.wait(200);
      }
    }
  }
  throw new Error("Add menu did not open");
}

async function add(app: App, item: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await app.press("label:Add");
      await app.waitFor("label:Webpage", { timeout: 4000 });
      await app.press(`label:${item}`);
      await app.wait(400);
      return;
    } catch (error) {
      await app.keyboard.press("escape");
      await app.wait(200);
      if (attempt === 3) throw error;
    }
  }
}

async function drive(scheme: Scheme) {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: scheme });
  const shot = (name: string) => app.screenshot(`${SHOTS}/${scheme}-${name}.png`);
  await app.wait(1200);
  await add(app, "Webpage");

  for (let count = 0; count < 3; count++) await add(app, "New Split");
  expect(text(app)).toContain("Pane 1 of 4");
  expect(app.texts().filter((line) => line.includes("Example Domain")).length).toBeGreaterThan(1);
  dump(app, scheme, "FOUR WEB PANES");
  await shot("01-four-web-panes");
  for (let count = 0; count < 3; count++) {
    await app.press("label:Minimize pane >> nth=0");
    await app.wait(300);
  }

  await app.press("label:Capture page");
  await app.waitFor("label:Dismiss capture result", { timeout: 15000 });
  expect(text(app)).toMatch(/example-domain-[^|]*\.md/);
  dump(app, scheme, "CAPTURE RESULT");
  await shot("02-capture-result");
  await app.press("label:Dismiss capture result");

  await add(app, "Add Sources");
  await app.waitFor("label:Ingest Example Domain", { timeout: 8000 });
  await app.press("label:Inbox sources");
  expect(namedNode(app, "Inbox sources")?.selected).toBe(true);
  expect(namedNode(app, "All sources")?.selected).toBe(false);
  await app.press("label:All sources");
  expect(text(app)).not.toContain("raw/example-domain");
  expect(text(app)).not.toMatch(/2026-\d\d-\d\dT\d\d:/);
  dump(app, scheme, "SOURCES");
  await shot("03-sources-selected");

  await app.press("label:Ingest Example Domain");
  await app.waitFor("text:Planning…", { timeout: 3000 });
  expect(namedNode(app, "Ingest Example Domain")?.disabled).toBe(true);
  await shot("04-ingest-planning");
  await app.waitFor("text:Ingest plan", { timeout: 120000 });
  expect(text(app)).not.toContain("Log:");
  dump(app, scheme, "INGEST PLAN");
  await shot("05-ingest-plan");
  await app.press("label:Confirm ingest");
  await app.waitFor("text:ingested", { timeout: 30000 });

  await add(app, "Add Wiki page");
  await app.waitFor("label:Open Wiki page Example Domain", { timeout: 10000 });
  await app.press("label:Open Wiki page Example Domain");
  await app.wait(800);
  const wikiHeader = app.texts().find((line) => line.startsWith("Wiki · ") && line !== "Wiki · Index");
  expect(wikiHeader).toBeDefined();
  expect(namedNode(app, "Wiki page tab")?.selected).toBe(true);
  expect(text(app)).toContain("Sources 1");
  expect(text(app)).not.toContain("[src:");
  dump(app, scheme, "WIKI");
  await shot("06-wiki");

  await add(app, "Add Chat");
  await app.waitFor("label:Chat message", { timeout: 8000 });
  expect(namedNode(app, "Chat message")?.role).toBe("textbox");
  await app.press("label:Add current Wiki page to context");
  await app.type("label:Chat message", "What does this page say? Cite the page.");
  await app.press("label:Send chat message");
  await app.wait(150);
  expect(text(app)).toContain("What does this page say? Cite the page.");
  expect(text(app)).toMatch(/Sending…|Waiting for the Wiki answer…/);
  dump(app, scheme, "CHAT BUSY");
  await shot("07-chat-busy");
  await app.waitFor("text:File to Wiki", { timeout: 180000 });
  expect(text(app)).not.toContain("[wiki:");
  expect(text(app)).not.toContain("[src:");
  expect(text(app)).toContain("Insert into Note");
  expect(text(app)).toContain("Copy");
  const assistantStyle = app.viewStyle("id:chat-assistant-answer");
  expect(assistantStyle).toBeDefined();
  const workspaceStyle = app.viewStyle("id:workspace");
  expect(workspaceStyle?.backgroundColor).toBeDefined();
  console.log(`${scheme.toUpperCase()} ASSISTANT STYLE: ${JSON.stringify(assistantStyle)}; workspace: ${JSON.stringify(workspaceStyle)}`);
  dump(app, scheme, "CHAT ANSWER");
  await shot("08-chat-answer");

  app.onDialog((dialog) => dialog.buttons.includes("Keep chat") ? "Keep chat" : null);
  await app.press("label:Clear chat");
  await app.waitUntil(() => app.dialogs().length > 0, { timeout: 5000 });
  expect(app.dialogs()[0]).toMatchObject({
    title: "Clear this chat?",
    message: "All messages in this thread will be removed. This cannot be undone.",
    buttons: ["Keep chat", "Clear chat"],
  });
  await app.waitFor("text:File to Wiki", { timeout: 5000 });
  await shot("09-clear-cancelled");

  await app.press("label:File answer to Wiki");
  await app.waitUntil(() => text(app).includes("Filed ") && text(app).includes("Open page"), { timeout: 180000 });
  expect(text(app)).not.toContain("Filed wiki/");
  dump(app, scheme, "FILED");
  await shot("10-filed-result");

  for (let count = 0; count < 4 && app.shows("label:Close pane"); count++) {
    await app.press("label:Close pane >> nth=0");
    await app.wait(250);
  }
  await add(app, "Add Note");
  await app.wait(1000);
  expect(text(app)).toContain("Note · New note");
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.type("text:Search commands, tabs and Spaces", "Open Splits");
  await app.keyboard.press("enter");
  await app.waitFor("role:dialog", { state: "gone" });
  await app.press("label:Add Wiki pane");
  await app.press("label:Add Chat pane");
  await app.press("label:Add Sources pane");
  console.log(`${scheme.toUpperCase()} MIXED BEFORE CLOSE: ${text(app)}`);
  expect(text(app)).toContain("Pane 1 of 4");
  await app.press("label:New note");
  expect(text(app)).toContain(wikiHeader!);
  expect(text(app)).toContain("Pane 1 of 4");
  expect(namedNode(app, "Save note")?.disabled).toBe(true);
  for (const label of ["Note title", "Note tags", "Chat message"]) {
    expect(namedNode(app, label)?.role).toBe("textbox");
  }
  expect(namedNode(app, "Note body")?.role).toBe("textbox");
  expect(text(app)).not.toContain("Last Note change:");

  await app.press("label:Edit page");
  await app.waitFor("label:Page body", { timeout: 5000 });
  await app.clear("label:Page body");
  await app.type("label:Page body", "Wiki edit must not offer Note undo.");
  await app.press("label:Save page");
  await app.wait(500);
  expect(text(app)).not.toContain("Last Note change:");
  await app.press("label:History tab");
  const rollback = nodeWithLabelPrefix(app, "Rollback ");
  expect(rollback).not.toBeNull();
  console.log(`${scheme.toUpperCase()} ROLLBACK LAYOUT: ${JSON.stringify(app.layout(`label:${rollback.label}`))}`);
  await shot("11-history-before-rollback");
  await app.press(`label:${rollback.label}`);
  await app.wait(500);
  await app.press("label:Wiki page tab");
  expect(text(app)).not.toContain("Wiki edit must not offer Note undo.");
  expect(text(app)).not.toContain("Last Note change:");

  dump(app, scheme, "FOUR MIXED PANES");
  await shot("11-four-mixed-panes");

  await app.clear("label:Note body");
  await app.type("label:Note body", "# New note\n\nEdited in the Phase 3 pane drive.");
  expect(namedNode(app, "Save note")?.disabled).toBe(false);
  await app.press("label:Save note");
  await app.wait(1000);
  expect(namedNode(app, "Save note")?.disabled).toBe(true);
  expect(text(app)).toContain("Last Note change: edit: New note");
  expect(namedNode(app, "Undo last note change")).not.toBeNull();
  await app.press("label:Read mode");
  await app.wait(300);
  expect(namedNode(app, "Read mode")?.selected).toBe(true);
  expect(text(app)).not.toContain("Last Note change: file answer:");
  await shot("12-note-read");

  await app.setViewport(720, 480);
  await app.wait(700);
  await shot("13-minimum-window");
  const input = app.layout("label:Chat message");
  const send = app.layout("label:Send chat message");
  expect(input && input.width > 0 && input.height > 0).toBe(true);
  expect(send && send.width > 0 && send.height > 0).toBe(true);
  if (input && send) {
    const separated = input.x + input.width <= send.x || send.x + send.width <= input.x || input.y + input.height <= send.y || send.y + send.height <= input.y;
    expect(separated).toBe(true);
  }
  dump(app, scheme, "MINIMUM WINDOW");
  await app.setViewport(1280, 820);
  await app.wait(500);
  app.onDialog((dialog) => dialog.buttons.includes("Clear chat") ? "Clear chat" : null);
  await app.press("label:Clear chat");
  await app.waitFor("text:Ask the Wiki", { timeout: 5000 });
  expect(text(app)).not.toContain("File to Wiki");
  await shot("15-clear-confirmed");
}

test("light: Phase 3 pane core loop", async () => {
  await drive("light");
}, 600000);

test("dark: Phase 3 pane core loop", async () => {
  await drive("dark");
}, 600000);

test("reduced motion: pane content is immediately usable", async () => {
  const app = await open("../../../../App.tsx", { width: 720, height: 480, colorScheme: "light", reducedMotion: true });
  await app.wait(700);
  await add(app, "Add Chat");
  expect(app.shows("label:Chat message")).toBe(true);
  const entrance = app.viewStyle("id:pane-entrance-chat");
  expect(entrance?.opacity ?? 1).toBe(1);
  expect(entrance?.transform).toBeUndefined();
  await add(app, "Add Sources");
  expect(app.shows("label:Capture page")).toBe(true);
  await app.screenshot(`${SHOTS}/light-14-reduced-motion.png`);
}, 60000);
