// Phase 3 shell drive: the browsing chrome fixes, once in Light and once in Dark. Each appearance
// is a fresh open() with its own data directory. Screenshots go to design/screenshots/phase3/shell/.
// Run: bash .agents/skills/verify-arcnote/scripts/drive.sh phase3-shell.test.tsx
import { expect, open, test } from "nsh/test";

const SHOTS = "design/screenshots/phase3/shell";

type App = Awaited<ReturnType<typeof open>>;
type Scheme = "light" | "dark";

const failures: string[] = [];

/** Runs one step; a failure is logged and the walk goes on, so one broken path shows the rest. */
async function step(app: App, scheme: Scheme, name: string, body: () => Promise<void>): Promise<boolean> {
  try {
    await body();
    console.log(`STEP OK ${scheme} ${name}`);
    return true;
  } catch (e) {
    failures.push(`${scheme} ${name}`);
    console.log(`STEP FAILED ${scheme} ${name}: ${(e as Error)?.message ?? String(e)}`);
    await app.screenshot(`${SHOTS}/${scheme}-failed-${name}.png`).catch(() => undefined);
    return false;
  }
}

function dump(app: App, scheme: Scheme, label: string) {
  console.log(`${scheme.toUpperCase()} ${label}: ${app.texts().join(" | ")}`);
}

async function openAddMenu(app: App) {
  for (let i = 0; i < 4; i++) {
    await app.press("label:Add");
    try {
      await app.waitFor("label:Webpage", { timeout: 4000 });
      return;
    } catch {
      console.log("ADD MENU RETRY");
    }
  }
  throw new Error("Add menu did not open");
}

async function add(app: App, item: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await openAddMenu(app);
      await app.press(`label:${item}`);
      await app.wait(300);
      return;
    } catch (error) {
      await app.keyboard.press("escape");
      await app.wait(200);
      if (attempt === 3) throw error;
    }
  }
}

async function openAddress(app: App) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await app.press("label:Address bar");
      await app.waitFor("id:omnibox-suggestions", { timeout: 5000 });
      return;
    } catch (error) {
      await app.keyboard.press("escape");
      await app.wait(200);
      if (attempt === 3) throw error;
    }
  }
}

/** Puts the page back on example.com from the address bar. */
async function goExample(app: App) {
  await openAddress(app);
  await app.clear("label:Address");
  await app.type("label:Address", "https://example.com/");
  await app.submit("label:Address");
  await app.wait(1200);
}

async function shell(scheme: Scheme) {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: scheme });
  const shot = (name: string) => app.screenshot(`${SHOTS}/${scheme}-${name}.png`);

  await app.wait(1200);
  await add(app, "Webpage");
  await app.waitFor("text:Example Domain", { timeout: 15000 });

  await step(app, scheme, "01-start", async () => {
    expect(app.texts().join(" ")).toContain("example.com");
    dump(app, scheme, "START");
    await shot("01-start");
  });

  await step(app, scheme, "02-add-menu", async () => {
    await openAddMenu(app);
    await app.wait(300);
    for (const name of ["Add a tab", "Add a Space", "Add Sources", "Add Graph"]) {
      expect(app.shows(`label:${name}`)).toBe(true);
    }
    dump(app, scheme, "ADD MENU");
    await shot("02-add-menu");
    await app.keyboard.press("escape");
    await app.wait(300);
  });

  await step(app, scheme, "03-suggestions", async () => {
    await openAddress(app);
    expect(app.shows("id:omnibox-suggestions")).toBe(true);
    expect(app.count("id:omnibox-row-tab")).toBeGreaterThan(0);
    dump(app, scheme, "SUGGESTIONS");
    await shot("03-suggestions");
  });

  await step(app, scheme, "04-suggestion-press", async () => {
    await app.type("label:Address", "example");
    await app.wait(300);
    await shot("04a-suggestions-typed");
    await app.press("id:omnibox-row-tab >> nth=0");
    await app.wait(1200);
    expect(app.shows("id:omnibox-suggestions")).toBe(false);
    expect(app.texts().join(" ")).toContain("example.com");
    dump(app, scheme, "AFTER SUGGESTION");
    await shot("04-suggestion-press");
  });

  await step(app, scheme, "05-escape-cancels", async () => {
    await openAddress(app);
    await app.clear("label:Address");
    await app.type("label:Address", "junk-that-should-not-navigate.invalid");
    await app.wait(200);
    await app.keyboard.press("escape");
    await app.wait(600);
    expect(app.shows("id:omnibox-suggestions")).toBe(false);
    const after = app.texts().join(" ");
    expect(after).toContain("example.com");
    expect(after).not.toContain("junk-that-should-not-navigate");
    dump(app, scheme, "AFTER ESCAPE");
    await shot("05-escape-cancels");
  });

  await step(app, scheme, "06-blur-cancels", async () => {
    await openAddress(app);
    await app.clear("label:Address");
    await app.type("label:Address", "clicked-away.invalid");
    await app.wait(200);
    // Pressing a sidebar control takes the focus away, the way a click anywhere else does.
    await app.press("label:Toggle sidebar");
    await app.wait(800);
    const after = app.texts().join(" ");
    expect(after).not.toContain("clicked-away");
    expect(after).toContain("example.com");
    dump(app, scheme, "AFTER BLUR");
    await shot("06-blur-cancels");
  });

  await step(app, scheme, "07-toolbar-hover", async () => {
    await app.hover("label:Reload");
    await app.wait(400);
    console.log(`${scheme.toUpperCase()} HOVER RELOAD FILL: ${JSON.stringify(app.viewStyle("label:Reload"))}`);
    await shot("07-hover-reload");
    await app.hover("label:Back");
    await app.wait(400);
    console.log(`${scheme.toUpperCase()} HOVER BACK FILL: ${JSON.stringify(app.viewStyle("label:Back"))}`);
    await shot("07b-hover-back");
    await app.hover("label:Capture page");
    await app.wait(400);
    await shot("07c-hover-capture");
  });

  await step(app, scheme, "08-error-view", async () => {
    await openAddress(app);
    await app.clear("label:Address");
    await app.type("label:Address", "http://127.0.0.1:9/");
    await app.submit("label:Address");
    await app.waitFor("text:This page could not be loaded", { timeout: 20000 });
    await app.wait(400);
    console.log(`${scheme.toUpperCase()} CAPTURE ENABLED ON ERROR: ${app.enabled("label:Capture page")}`);
    expect(app.enabled("label:Capture page")).toBe(false);
    expect(app.shows("label:Reload")).toBe(true);
    expect(app.shows("label:Reload the page again")).toBe(false);
    dump(app, scheme, "WEB ERROR");
    await shot("08-web-error");
    await goExample(app);
  });

  await step(app, scheme, "09-settings-models", async () => {
    await app.keyboard.press("mod+,");
    await app.wait(600);
    await app.press("label:LLM and Vault settings");
    await app.wait(300);
    expect(app.texts()).toContain("Models");
    dump(app, scheme, "SETTINGS");
    await shot("09-settings");
    await app.press("label:Cancel settings");
    await app.wait(400);
  });

  await step(app, scheme, "10-palette", async () => {
    await app.keyboard.press("mod+k");
    await app.wait(1500);
    const texts = app.texts();
    for (const label of ["New note", "New chat", "Ingest a source", "Capture page", "Settings"]) {
      expect(texts).toContain(label);
    }
    dump(app, scheme, "PALETTE");
    await shot("10-palette");
    await app.keyboard.press("escape");
    await app.wait(300);
  });

  await step(app, scheme, "11-palette-ingest", async () => {
    // The palette runs a core-loop command: Ingest opens the Sources pane.
    await app.keyboard.press("mod+k");
    await app.wait(500);
    await app.press("label:Ingest a source");
    await app.wait(1500);
    expect(app.shows("label:Inbox sources")).toBe(true);
    dump(app, scheme, "AFTER PALETTE INGEST");
    await shot("11-palette-ingest");
  });

  await step(app, scheme, "12-note-pane-controls", async () => {
    // A Note pane has no page: the toolbar's Capture and Reload are disabled, not silent.
    await add(app, "Add Note");
    await app.wait(1200);
    console.log(`${scheme.toUpperCase()} NOTE PANE CAPTURE ENABLED: ${app.enabled("label:Capture page")}`);
    expect(app.enabled("label:Capture page")).toBe(false);
    expect(app.enabled("label:Reload")).toBe(false);
    dump(app, scheme, "NOTE PANE");
    await shot("12-note-pane");
  });

  await step(app, scheme, "13-mixed-split", async () => {
    await add(app, "New Split");
    await app.wait(500);
    await add(app, "Add Sources");
    await app.wait(1500);
    expect(app.shows("label:Capture page to raw")).toBe(true);
    expect(app.texts().join(" ")).toContain("example.com");
    dump(app, scheme, "NOTE SOURCES WEB SPLIT");
    await shot("13-mixed-split");
  });

  await step(app, scheme, "14-mixed-toolbar-capture", async () => {
    expect(app.enabled("label:Capture page")).toBe(false);
  });

  await step(app, scheme, "15-mixed-palette-capture", async () => {
    await app.keyboard.press("mod+k");
    await app.wait(500);
    try {
      expect(app.enabled("role:option[Capture page]")).toBe(false);
      await shot("15-mixed-palette-capture");
    } finally {
      await app.keyboard.press("escape");
      await app.wait(300);
    }
  });

  await step(app, scheme, "16-mixed-shortcut-capture", async () => {
    const before = sourceCount(app);
    await app.keyboard.press("mod+shift+a");
    await app.wait(1500);
    expect(sourceCount(app)).toBe(before);
  });

  await step(app, scheme, "17-mixed-sources-capture", async () => {
    const before = sourceCount(app);
    await app.press("label:Capture page to raw");
    await app.wait(1500);
    expect(sourceCount(app)).toBe(before);
    dump(app, scheme, "AFTER MIXED CAPTURE ATTEMPTS");
    await shot("17-mixed-capture-attempts");
  });

  await app.wait(1000);
  expect(failures.filter((name) => name.startsWith(`${scheme} `))).toEqual([]);
}

function sourceCount(app: App): string | undefined {
  return app.texts().find((line) => line.startsWith("Sources ·"));
}

test("light: shell chrome fixes", async () => {
  await shell("light");
}, 600000);

test("dark: shell chrome fixes", async () => {
  await shell("dark");
}, 600000);
