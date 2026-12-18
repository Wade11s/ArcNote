// Keyboard-only proof for the deepened sidebar's core loop and Space switching.
import { expect, open, test } from "nsh/test";

const SHOTS = "design/screenshots/sidebar-navigation";

type App = Awaited<ReturnType<typeof open>>;
type Scheme = "light" | "dark";

function text(app: App): string {
  return app.texts().join(" | ");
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

async function runCommand(app: App, label: string) {
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.type("text:Search commands, tabs and Spaces", label);
  await app.waitFor(`role:option[${label}]`);
  await app.keyboard.press("enter");
  await app.waitFor("role:dialog", { state: "gone" });
}

async function driveKeyboardCore(scheme: Scheme) {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: scheme });
  const shot = (name: string) => app.screenshot(`${SHOTS}/keyboard-${name}.png`);
  await app.waitFor("label:Ask anything", { timeout: 15000 });

  await app.keyboard.press("mod+l");
  await app.clear("label:Address");
  await app.type("label:Address", "https://example.com/");
  await app.keyboard.press("enter");
  await app.waitFor("text:Example Domain", { timeout: 15000 });
  await app.keyboard.press("mod+shift+a");
  await app.waitFor("label:Capture result", { timeout: 15000 });
  await shot("01-capture");

  await runCommand(app, "Ingest a source");
  await app.waitFor("label:Ingest Example Domain");
  await app.keyboard.press("mod+l");
  for (let count = 0; count < 7; count++) await app.keyboard.press("tab");
  await app.keyboard.press("enter");
  await app.waitFor("text:Ingest plan", { timeout: 120000 });
  await shot("02-ingest-plan");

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
  await shot("03-chat-answer");
  await app.clear("label:Chat message");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("enter");
  await app.waitUntil(() => text(app).includes("Filed ") && text(app).includes("Open page"), { timeout: 180000 });
  await shot("04-chat-filed");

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
  await app.waitUntil(() => text(app).includes("Last Note change: edit: Keyboard note"), { timeout: 5000 });
  await app.clear("label:Note title");
  await app.type("label:Note title", "Keyboard note");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("enter");
  expect(namedNode(app, "Read mode")?.selected).toBe(true);
  await shot("05-note-read");

  await runCommand(app, "Open Library");
  await app.waitFor("label:Library Settings");
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.keyboard.press("escape");
  await app.waitFor("role:dialog", { state: "gone" });
  await shot("06-library");
  console.log(`${scheme.toUpperCase()} KEYBOARD CORE LOOP PASS`);
}

async function driveKeyboardSpaces(scheme: Scheme) {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: scheme });
  await app.waitFor("label:Ask anything", { timeout: 15000 });
  await app.keyboard.press("tab");
  await app.keyboard.press("tab");
  await app.keyboard.press("enter");
  await app.waitFor("label:New Space");
  await app.keyboard.press("down");
  await app.keyboard.press("down");
  await app.keyboard.press("enter");
  await app.waitUntil(() => text(app).includes("Space 2"), { timeout: 5000 });
  await app.screenshot(`${SHOTS}/keyboard-space-2.png`);
  await app.keyboard.press("mod+1");
  await app.waitUntil(() => text(app).includes("Work"), { timeout: 5000 });
  await app.screenshot(`${SHOTS}/keyboard-space-work.png`);
  console.log(`${scheme.toUpperCase()} KEYBOARD SPACE PASS`);
}

for (const scheme of ["light", "dark"] as const) {
  const name = scheme === "light" ? "Light" : "Dark";
  test(`keyboard-only core loop in ${name}`, async () => {
    await driveKeyboardCore(scheme);
  }, 600000);
}

for (const scheme of ["light", "dark"] as const) {
  const name = scheme === "light" ? "Light" : "Dark";
  test(`keyboard Space menu and index shortcuts in ${name}`, async () => {
    await driveKeyboardSpaces(scheme);
  }, 60000);
}
