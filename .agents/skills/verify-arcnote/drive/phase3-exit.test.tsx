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

function frameWith(app: App, label: string): number {
  for (let index = 0; index < 4; index++) {
    if (findNamed(app.accessibility(`id:pane-frame-${index}`), label)) return index;
  }
  throw new Error(`No pane contains ${label}`);
}

function selectedFrame(app: App): number | null {
  for (let index = 0; index < 4; index++) {
    if (app.accessibility(`id:pane-frame-${index}`)?.selected) return index;
  }
  return null;
}

/** Uses Tab to leave the current pane and enter the target at its first control. */
async function tabToFrame(app: App, target: number) {
  let leftTarget = selectedFrame(app) !== target;
  for (let count = 0; count < 120; count++) {
    await app.keyboard.press("tab");
    const selected = selectedFrame(app);
    if (selected !== target) leftTarget = true;
    if (leftTarget && selected === target) return;
  }
  throw new Error(`Tab did not reach pane ${target + 1}; selected=${selectedFrame(app)}`);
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
  await app.waitFor("text:Example Domain", { timeout: 15000 });
  expect(app.shows("id:web-tab-strip")).toBe(false);
  expect(namedNode(app, "Active pane 1")).not.toBeNull();
  await shot("01-web");

  await app.keyboard.press("mod+shift+s");
  await app.waitFor("text:2 of 4 panes");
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
  await app.waitFor("id:captured-source", { timeout: 15000 });
  expect(text(app)).toMatch(/example-domain-[^|]*\.md/);
  await app.press("id:captured-source");
  await app.waitFor("label:Ingest Example Domain");
  expect(namedNode(app, "Source Example Domain")?.selected).toBe(true);
  expect(namedNode(app, "Active pane 3")).not.toBeNull();
  dump(app, scheme, "CAPTURED SOURCE");
  await shot("03-captured-source");
}

async function driveKeyboardCore(scheme: Scheme) {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: scheme });
  const shot = (name: string) => app.screenshot(`${SHOTS}/${scheme}-${name}.png`);
  await app.waitFor("text:Example Domain", { timeout: 15000 });

  await app.keyboard.press("mod+l");
  await app.clear("label:Address");
  await app.type("label:Address", "https://example.com/");
  await app.keyboard.press("enter");
  await app.waitFor("text:Example Domain", { timeout: 15000 });
  await app.keyboard.press("mod+shift+a");
  await app.waitFor("text:CAPTURED", { timeout: 15000 });

  await runCommand(app, "Ingest a source");
  const sourcesFrame = frameWith(app, "All sources");
  await tabToFrame(app, sourcesFrame);
  for (let count = 0; count < 6; count++) await app.keyboard.press("tab");
  await app.keyboard.press("enter");
  await app.waitFor("text:Ingest plan", { timeout: 120000 });
  dump(app, scheme, "KEYBOARD INGEST PLAN");
  await shot("04-keyboard-ingest");

  await tabToFrame(app, sourcesFrame);
  for (let count = 0; count < 6; count++) await app.keyboard.press("tab");
  await app.keyboard.press("enter");
  await app.waitUntil(() => text(app).includes("ingested"), { timeout: 30000 });

  await runCommand(app, "New chat");
  await app.waitFor("label:Chat message");
  expect(namedNode(app, "Chat message")?.role).toBe("textbox");
  await app.type("label:Chat message", "What does the ingested page say? Cite it.");
  await app.keyboard.press("enter");
  await app.waitFor("label:File answer to Wiki", { timeout: 180000 });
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

  expect(app.texts()).toContain("3 tabs");
  expect(app.shows("id:web-tab-strip")).toBe(false);
  await app.press("id:tab-1");
  await app.waitFor("label:Chat message");
  await app.press("id:tab-2");
  await app.waitFor("text:Note · Keyboard note");
  await app.press("id:tab-0");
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
