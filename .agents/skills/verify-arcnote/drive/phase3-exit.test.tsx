// Phase 3 exit proof. The development host is packaged-app-equivalent and uses fresh data directories.
// The packaged .app is not driven against ~/Library/Application Support/com.arcnote.app.
import { expect, open, test } from "nsh/test";

const SHOTS = "design/screenshots/phase3/exit";

type App = Awaited<ReturnType<typeof open>>;
type Scheme = "light" | "dark";

function text(app: App): string {
  return app.texts().join(" | ");
}

function dump(app: App, scheme: Scheme, name: string) {
  console.log(`${scheme.toUpperCase()} ${name}: ${text(app)}`);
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

async function openInitialWeb(app: App) {
  await app.waitFor("label:Ask anything", { timeout: 15000 });
  for (let attempt = 0; attempt < 2; attempt++) {
    await app.press("label:Add");
    try {
      await app.waitFor("label:Webpage", { timeout: 5000 });
      await app.press("label:Webpage");
      break;
    } catch (e) {
      console.log(`ADD MENU attempt ${attempt + 1} failed: ${String(e).slice(0, 160)}`);
      if (attempt === 1) throw e;
      await app.keyboard.press("escape");
      await app.wait(200);
    }
  }
  await app.waitFor("text:Example Domain", { timeout: 15000 });
}

function selectedFrame(app: App): number | null {
  for (let index = 0; index < 4; index++) {
    if (app.accessibility(`id:pane-frame-${index}`)?.selected) return index;
  }
  return null;
}

/** Chooses one command by keyboard, without a pointer step. */
async function runCommand(app: App, label: string) {
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.type("text:Search commands, tabs and Spaces", label);
  await app.waitFor(`role:option[${label}]`);
  await app.keyboard.press("enter");
  await app.waitFor("role:dialog", { state: "gone" });
}

async function driveActivePane(scheme: Scheme) {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: scheme });
  const shot = (name: string) => app.screenshot(`${SHOTS}/${scheme}-${name}.png`);
  await openInitialWeb(app);
  expect(app.shows("id:web-tab-strip")).toBe(false);
  expect(namedNode(app, "Active pane 1")).not.toBeNull();
  await shot("01-web");

  await app.keyboard.press("mod+shift+s");
  await app.waitFor("text:Pane 1 of 2");
  await app.press("id:pane-frame-1", { position: { x: 20, y: 12 } });
  expect(selectedFrame(app)).toBe(1);
  expect(namedNode(app, "Active pane 2")).not.toBeNull();

  await app.keyboard.press("mod+l");
  await app.clear("label:Address");
  await app.type("label:Address", "https://example.org/");
  await app.keyboard.press("enter");
  await app.waitUntil(() => text(app).includes("example.org"), { timeout: 15000 });
  expect(namedNode(app, "Active pane 2")).not.toBeNull();
  expect(app.shows("id:web-tab-strip")).toBe(false);
  await shot("02-active-pane");

  await app.press("label:Reload");
  await app.wait(1000);
  expect(namedNode(app, "Active pane 2")).not.toBeNull();

  await app.keyboard.press("mod+shift+a");
  await app.waitFor("label:Show captured Sources", { timeout: 15000 });
  expect(text(app)).toMatch(/example-domain-[^|]*\.md/);
  await app.press("label:Show captured Sources");
  await app.waitFor("label:Ingest Example Domain");
  expect(namedNode(app, "Source Example Domain")?.selected).toBe(true);
  expect(namedNode(app, "Active pane 1")).not.toBeNull();
  dump(app, scheme, "CAPTURED SOURCE");
  await shot("03-captured-source");
}

async function driveKeyboardCore(scheme: Scheme) {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: scheme });
  const shot = (name: string) => app.screenshot(`${SHOTS}/${scheme}-${name}.png`);
  await openInitialWeb(app);

  await app.keyboard.press("mod+l");
  await app.clear("label:Address");
  await app.type("label:Address", "https://example.com/");
  await app.keyboard.press("enter");
  await app.waitFor("text:Example Domain", { timeout: 15000 });
  await app.keyboard.press("mod+shift+a");
  await app.waitFor("label:Show captured Sources", { timeout: 15000 });

  await runCommand(app, "Ingest a source");
  await app.waitFor("label:Ingest Example Domain");
  await app.keyboard.press("mod+l");
  for (let count = 0; count < 7; count++) await app.keyboard.press("tab");
  await app.keyboard.press("enter");
  await app.waitFor("text:Ingest plan", { timeout: 120000 });
  dump(app, scheme, "KEYBOARD INGEST PLAN");
  await shot("04-keyboard-ingest");

  await app.keyboard.press("mod+l");
  for (let count = 0; count < 7; count++) await app.keyboard.press("tab");
  await app.keyboard.press("enter");
  await app.waitUntil(() => text(app).includes("ingested"), { timeout: 30000 });

  await runCommand(app, "New chat");
  await app.waitFor("label:Chat message");
  expect(namedNode(app, "Chat message")?.role).toBe("textbox");
  const question = "What does the ingested page say? Cite it.";
  for (let attempt = 0; attempt < 3; attempt++) {
    await app.type("label:Chat message", question);
    await app.keyboard.press("enter");
    await app.waitUntil(
      () => app.shows("label:File answer to Wiki") || text(app).includes("Error:"),
      { timeout: 180000 },
    );
    if (app.shows("label:File answer to Wiki")) break;
    const error = text(app).split(" | ").find((line) => line.includes("Error:")) ?? text(app);
    if (attempt === 2) throw new Error(error);
    console.log(`${scheme.toUpperCase()} PROVIDER RETRY: ${error}`);
    await app.clear("label:Chat message");
  }
  await app.clear("label:Chat message");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("enter");
  await app.waitUntil(() => text(app).includes("Filed ") && text(app).includes("Open page"), { timeout: 180000 });
  dump(app, scheme, "KEYBOARD CHAT FILED");
  await shot("05-keyboard-chat");

  await runCommand(app, "New note");
  await app.waitFor("label:Note body");
  expect(namedNode(app, "Note body")?.role).toBe("textbox");
  await app.clear("label:Note title");
  await app.type("label:Note title", "Keyboard note");
  await app.clear("label:Note body");
  await app.type("label:Note body", "# Keyboard note\n\nWritten without pointer input.");
  await app.clear("label:Note title");
  await app.type("label:Note title", "Keyboard note");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("enter");
  await app.waitFor("text:Last Note change: edit: Keyboard note");
  await app.clear("label:Note title");
  await app.type("label:Note title", "Keyboard note");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("enter");
  expect(namedNode(app, "Read mode")?.selected).toBe(true);
  dump(app, scheme, "KEYBOARD NOTE SAVED");
  await shot("06-keyboard-note");

  expect(app.shows("id:tab-5")).toBe(true);
  expect(app.shows("id:web-tab-strip")).toBe(false);
  await app.press("id:tab-4");
  await app.waitFor("label:Chat message");
  await app.press("id:tab-5");
  await app.waitFor("text:Note · Keyboard note");
  await app.press("id:tab-2");
  await app.waitFor("text:Example Domain");
  expect(app.shows("id:web-tab-strip")).toBe(false);

  await app.setViewport(720, 480);
  await app.wait(500);
  expect(app.shows("id:sidebar")).toBe(true);
  expect(app.shows("id:workspace")).toBe(true);
  expect(app.shows("label:Capture page")).toBe(true);
  await shot("07-minimum-window");
  console.log(`${scheme.toUpperCase()} KEYBOARD CORE LOOP: PASS`);
  console.log(`${scheme.toUpperCase()} SIDEBAR SWIPE: unit tests and handler are present; nsh/test cannot inject a trackpad wheel event. Manual check remains.`);
}

async function drive(scheme: Scheme) {
  await driveActivePane(scheme);
  await driveKeyboardCore(scheme);
}

test("light: Phase 3 exit core loop", async () => {
  await drive("light");
}, 600000);

test("dark: Phase 3 exit core loop", async () => {
  await drive("dark");
}, 600000);
