// Scripted core-loop drive: browse, Capture, Ingest, Ask, File, Lint, Note edit, error recovery.
// Prints METRIC lines per step and writes screenshots for the before/after evidence package.
import { expect, test } from "nsh/test";

import { MetricRun, labelsOf, openFixture, pressUntil, text, waitText, type App } from "./ui-helpers";

const RAW = ".pstack/ui-refactor/raw/current";

function lastFocus(app: App): string {
  try {
    const raw = app.storage()["diag.focus"];
    if (!raw) return "";
    const list = JSON.parse(raw) as string[];
    return list.length > 0 ? list[list.length - 1] : "";
  } catch {
    return "";
  }
}

/** Tabs forward until the focus trace's last entry is `label`; fails after `limit` tabs. */
async function tabUntil(app: App, label: string, limit = 120) {
  for (let i = 0; i < limit; i++) {
    if (lastFocus(app) === label) return;
    await app.keyboard.press("tab");
    await app.wait(40);
  }
  if (lastFocus(app) !== label) throw new Error(`Tab did not reach ${label}; last=${lastFocus(app)}`);
}

async function navigate(app: App, url: string, run?: MetricRun) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      // A new macOS window can lose the global shortcut or Enter before focus settles.
      // Pointer drives target the input directly; keyboard drives retain the global keys.
      if (run) await run.key(app, "mod+l");
      else await app.press("label:Address bar");
      await app.waitFor("label:Address", { timeout: 5000 });
      if (run) await run.clear(app, "label:Address");
      else await app.clear("label:Address");
      if (run) await run.type(app, "label:Address", url);
      else await app.type("label:Address", url);
      await app.waitUntil(() => app.value("label:Address") === url, { timeout: 5000 });
      if (run) await run.key(app, "enter");
      else await app.submit("label:Address");
      return;
    } catch (error) {
      // A new macOS window can deliver blur after the input's first autoFocus. Retry the
      // whole action instead of clearing an input that has already unmounted.
      lastError = error;
      await app.keyboard.press("escape");
      await app.wait(250);
    }
  }
  throw lastError;
}

async function runCommand(app: App, label: string) {
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.type("text:Search commands, tabs and Spaces", label);
  await app.waitFor(`role:option[${label}]`);
  await app.keyboard.press("enter");
  await app.waitFor("role:dialog", { state: "gone" });
}

function firstLabel(app: App, prefix: string): string | null {
  const labels = labelsOf(app.accessibility());
  return labels.find((l) => l.startsWith(prefix)) ?? null;
}

async function pointerLoop(app: App, scheme: "light" | "dark") {
  const run = new MetricRun();
  const shot = (name: string) => app.screenshot(`${RAW}/${scheme}-${name}.png`);

  await run.step(app, "ready", async () => {
    await app.waitFor("id:workspace", { timeout: 15000 });
    await waitText(app, "Rendering Pipeline Notes", 15000);
    // The first keyboard shortcut can arrive before the native window takes focus.
    await app.wait(400);
  });

  await run.step(app, "browse-navigate", async () => {
    await navigate(app, "https://example.com/");
    await waitText(app, "Example Domain", 15000);
    await app.waitFor("text:Example Domain");
  });
  await shot("01-browse");

  await run.step(app, "capture", async () => {
    await run.press(app, "label:Capture page");
    await app.waitFor("label:Capture result", { timeout: 15000 });
    await waitText(app, "Captured Example Domain");
  });
  await shot("02-captured");

  await run.step(app, "open-sources", async () => {
    await run.press(app, "label:Show captured Sources");
    await waitText(app, "Sources · 4");
  });
  await shot("03-sources");

  await run.step(app, "ingest-plan", async () => {
    await run.press(app, "label:Ingest Example Domain");
    await app.waitFor("text:Ingest plan", { timeout: 15000 });
  });
  await shot("04-ingest-plan");

  await run.step(app, "ingest-confirm", async () => {
    await run.press(app, "label:Confirm ingest");
    await app.waitUntil(() => text(app).includes("ingested"), { timeout: 15000 });
  });
  await shot("05-ingested");

  await run.step(app, "open-wiki-page", async () => {
    await runCommand(app, "Open Wiki");
    await waitText(app, "Wiki · ", 8000);
    await run.press(app, "label:Open Wiki page Example Domain");
    await waitText(app, "Wiki · Example Domain", 8000);
  });
  await shot("06-wiki-page");

  const openChat = async () => {
    await pressUntil(app, "label:Add", "label:Add Chat");
    await run.press(app, "label:Add Chat");
    await app.waitFor("label:Chat message");
  };
  await run.step(app, "chat-ask", async () => {
    await openChat();
    await run.press(app, "label:Add current Wiki page to context");
    await run.type(app, "label:Chat message", "What does the ingested page say? Cite it.");
    await run.press(app, "label:Send chat message");
    await app.waitFor("label:File answer to Wiki", { timeout: 20000 });
  }, async () => {
    await app.waitFor("label:File answer to Wiki", { timeout: 20000 });
  });
  await shot("07-chat-answer");

  await run.step(app, "chat-file", async () => {
    await run.press(app, "label:File answer to Wiki");
    await app.waitUntil(() => text(app).includes("Filed ") && text(app).includes("Open page"), { timeout: 20000 });
    await run.press(app, "label:Open filed page");
    await waitText(app, "Wiki · ", 8000);
  });
  await shot("08-chat-filed");

  await run.step(app, "lint-fix", async () => {
    await pressUntil(app, "label:Add", "label:Add Lint");
    await run.press(app, "label:Add Lint");
    await waitText(app, "Lint ·", 8000);
    const fix = firstLabel(app, "Fix lint-");
    if (fix) {
      await run.press(app, `label:${fix}`);
      await app.wait(600);
    }
  }, async () => {
    await runCommand(app, "Open Lint");
    await waitText(app, "Lint ·", 8000);
  });
  await shot("09-lint");

  await run.step(app, "note-edit", async () => {
    await runCommand(app, "New note");
    await app.waitFor("label:Note title");
    await run.clear(app, "label:Note title");
    await run.type(app, "label:Note title", "Loop note");
    await run.clear(app, "label:Note body");
    await run.type(app, "label:Note body", "# Loop note\n\nEdited in the scripted core loop.");
    await run.press(app, "label:Save note");
    await waitText(app, "Last Note change", 8000);
    await run.press(app, "label:Read mode");
    await app.wait(300);
    expect(text(app)).toContain("Edited in the scripted core loop.");
  });
  await shot("10-note-read");

  await run.step(app, "error-recover", async () => {
    await navigate(app, "https://offline.fixture.local/page");
    await waitText(app, "This page could not be loaded", 8000);
    await app.waitFor("label:Try again");
    await navigate(app, "https://example.com/");
    await waitText(app, "Example Domain", 15000);
  });
  await shot("11-recovered");

  const webviews = app.storage()["diag.webviews"];
  if (webviews) console.log(`METRIC ${scheme} webviews=${webviews}`);
  run.report(scheme);
  await app.screenshot(`${RAW}/${scheme}-12-end.png`);
}

test("core loop pointer Light on typical fixture", async () => {
  const app = await openFixture({ scenario: "typical", scheme: "light", width: 1440, height: 900 });
  await pointerLoop(app, "light");
}, 240000);

test("core loop pointer Dark on typical fixture", async () => {
  const app = await openFixture({ scenario: "typical", scheme: "dark", width: 1440, height: 900 });
  await pointerLoop(app, "dark");
}, 240000);

async function keyboardLoop(app: App, scheme: "light" | "dark") {
  const run = new MetricRun();
  await run.step(app, "ready", async () => {
    await app.waitFor("id:workspace", { timeout: 15000 });
  });
  await run.step(app, "browse-keyboard", async () => {
    await navigate(app, "https://example.com/", run);
    await waitText(app, "Example Domain", 15000);
  });
  await run.step(app, "capture-keyboard", async () => {
    await run.key(app, "mod+shift+a");
    await app.waitFor("label:Capture result", { timeout: 15000 });
  });
  await run.step(app, "sources-keyboard", async () => {
    await runCommand(app, "Open Sources");
    await waitText(app, "Sources · 4");
    await tabUntil(app, "Ingest Example Domain");
    await run.key(app, "enter");
    await app.waitFor("text:Ingest plan", { timeout: 15000 });
  });
  await run.step(app, "confirm-keyboard", async () => {
    await tabUntil(app, "Confirm ingest");
    await run.key(app, "enter");
    await app.waitUntil(() => text(app).includes("ingested"), { timeout: 15000 });
  });
  await run.step(app, "chat-keyboard", async () => {
    await runCommand(app, "New chat");
    await app.waitFor("label:Chat message");
    await run.key(app, "shift+tab");
    await run.key(app, "shift+tab");
    await run.type(app, "label:Chat message", "What does the ingested page say? Cite it.");
    await run.key(app, "enter");
    await app.waitFor("label:File answer to Wiki", { timeout: 20000 });
  });
  await run.step(app, "file-keyboard", async () => {
    await tabUntil(app, "File answer to Wiki");
    await run.key(app, "enter");
    await app.waitUntil(() => text(app).includes("Filed ") && text(app).includes("Open page"), { timeout: 20000 });
  });
  await run.step(app, "note-keyboard", async () => {
    await runCommand(app, "New note");
    await app.waitFor("label:Note body");
    await tabUntil(app, "Note body");
    await run.clear(app, "label:Note body");
    await run.type(app, "label:Note body", "# Keyboard loop\n\nWritten without the pointer.");
    await run.key(app, "mod+s");
    await waitText(app, "Last Note change", 8000);
  });
  await run.step(app, "palette-keyboard", async () => {
    await run.key(app, "mod+k");
    await app.waitFor("role:dialog");
    await run.key(app, "escape");
    await app.waitFor("role:dialog", { state: "gone" });
  });
  run.report(`keyboard-${scheme}`);
  await app.screenshot(`${RAW}/keyboard-end.png`);
}

test("core loop keyboard-only Light on typical fixture", async () => {
  const app = await openFixture({ scenario: "typical", scheme: "light", width: 1440, height: 900 });
  await keyboardLoop(app, "light");
}, 240000);

test("core loop keyboard-only Dark on typical fixture", async () => {
  const app = await openFixture({ scenario: "typical", scheme: "dark", width: 1440, height: 900 });
  await keyboardLoop(app, "dark");
}, 240000);
