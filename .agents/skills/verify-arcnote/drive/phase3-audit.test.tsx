// Phase 3.1 audit drive: walks the Phase 2 core loop (browse, capture, ingest, Chat, file, Note) in
// a real macOS window, once in Light and once in Dark, and saves one screenshot per step to
// design/screenshots/phase3-audit/. Each appearance is a fresh open() with its own data directory.
// Run: bash .agents/skills/verify-arcnote/scripts/drive.sh phase3-audit.test.tsx
import { expect, open, test } from "nsh/test";

const SHOTS = "design/screenshots/phase3-audit";

type App = Awaited<ReturnType<typeof open>>;
type Scheme = "light" | "dark";

/** Runs one step; a failure is logged with the step name and the walk goes on, so one broken path
 * (an LLM timeout, a missing page) does not hide the rest of the loop. Returns whether it ran. */
async function step(app: App, scheme: Scheme, name: string, body: () => Promise<void>): Promise<boolean> {
  try {
    await body();
    console.log(`STEP OK ${scheme} ${name}`);
    return true;
  } catch (e) {
    console.log(`STEP FAILED ${scheme} ${name}: ${(e as Error)?.message ?? String(e)}`);
    await app.screenshot(`${SHOTS}/${scheme}-${name}.png`).catch(() => undefined);
    return false;
  }
}

function dump(app: App, scheme: Scheme, label: string) {
  console.log(`${scheme.toUpperCase()} ${label}: ${app.texts().join(" | ")}`);
}

/** The accessibility tree as one line per named node, for the label and role audit. */
function a11yLines(app: App): string[] {
  const out: string[] = [];
  const walk = (node: any, depth: number) => {
    if (!node) return;
    if (node.role || node.label) {
      const state = [
        node.selected ? "selected" : "",
        node.disabled ? "disabled" : "",
        node.expanded === true ? "expanded" : "",
        node.pressed ? `pressed:${node.pressed}` : "",
      ].filter(Boolean).join(",");
      out.push(`${"  ".repeat(depth)}${node.role ?? "-"} | label=${node.label ?? "-"} | name=${node.name} | ${state}`);
    }
    for (const child of node.children ?? []) walk(child, node.role || node.label ? depth + 1 : depth);
  };
  walk(app.accessibility(), 0);
  return out;
}

/** Opens the toolbar Add menu. The native menu opens late or not at all on a busy host, so the
 * press is retried until the first item is on screen. */
async function openAddMenu(app: App) {
  for (let i = 0; i < 4; i++) {
    await app.press("label:Add");
    try {
      await app.waitFor("label:Webpage", { timeout: 4000 });
      return;
    } catch {
      console.log("ADD MENU RETRY");
      if (app.shows("label:Webpage")) {
        await app.keyboard.press("escape");
        await app.wait(200);
      }
    }
  }
  throw new Error("Add menu did not open");
}

async function audit(scheme: Scheme) {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: scheme });
  const shot = (name: string) => app.screenshot(`${SHOTS}/${scheme}-${name}.png`);
  const add = async (item: string) => {
    await openAddMenu(app);
    await app.press(`label:${item}`);
    await app.wait(300);
  };

  await app.wait(1000);
  console.log(`${scheme.toUpperCase()} SIDEBAR FILL: ${app.viewStyle("id:sidebar")?.backgroundColor ?? "none"}`);

  await step(app, scheme, "01-start", async () => {
    expect(app.texts()).toContain("ArcNote");
    expect(app.texts().join(" ")).toContain("1 of 4 panes");
    dump(app, scheme, "START");
    await shot("01-start");
  });

  await step(app, scheme, "02-add-menu", async () => {
    await openAddMenu(app);
    await app.wait(300);
    dump(app, scheme, "ADD MENU");
    await shot("02-add-menu");
    await app.keyboard.press("escape");
    await app.wait(300);
    if (app.shows("label:Webpage")) {
      await app.closeMenu();
      await app.wait(300);
    }
  });

  await step(app, scheme, "03-two-tabs", async () => {
    await app.press("label:Open new tab");
    await app.wait(800);
    expect(app.texts()).toContain("2 tabs");
    dump(app, scheme, "TWO TABS");
    await shot("03-two-tabs");
  });

  await step(app, scheme, "04-four-web-panes", async () => {
    // The native Add menu occasionally opens late on a busy host, so add until the cap reads 4 of 4 panes.
    for (let i = 0; i < 5 && !app.texts().join(" ").includes("4 of 4 panes"); i++) {
      await add("Webpage");
      await app.wait(500);
    }
    expect(app.texts().join(" ")).toContain("4 of 4 panes");
    dump(app, scheme, "FOUR WEB PANES");
    await shot("04-four-web-panes");
    for (let i = 0; i < 5 && !app.texts().join(" ").includes("1 of 4 panes"); i++) {
      await app.press("label:Minimize pane >> nth=0");
      await app.wait(300);
    }
    expect(app.texts().join(" ")).toContain("1 of 4 panes");
  });

  await step(app, scheme, "05-omnibox", async () => {
    await app.press("label:Address bar");
    await app.wait(300);
    dump(app, scheme, "OMNIBOX FOCUSED");
    await shot("05-omnibox");
    await app.type("label:Address", "https://example.com/");
    await app.submit("label:Address");
    await app.wait(800);
  });

  await step(app, scheme, "06-captured", async () => {
    await app.press("label:Capture page");
    await app.wait(150);
    await shot("06a-capture-press");
    await app.waitFor("text:CAPTURED", { timeout: 15000 });
    await app.wait(300);
    dump(app, scheme, "CAPTURED");
    await shot("06-captured");
  });

  await step(app, scheme, "07-sources", async () => {
    await add("Add Sources");
    await app.waitFor("label:Ingest Example Domain", { timeout: 8000 });
    await app.wait(600);
    dump(app, scheme, "SOURCES");
    await shot("07-sources");
  });

  const planned = await step(app, scheme, "08-ingest-plan", async () => {
    await app.press("label:Ingest Example Domain");
    await app.wait(300);
    await shot("08a-ingest-planning");
    await app.waitFor("text:Ingest plan", { timeout: 120000 });
    await app.wait(300);
    dump(app, scheme, "INGEST PLAN");
    await shot("08-ingest-plan");
  });

  let ingested = false;
  if (planned) {
    ingested = await step(app, scheme, "09-ingested", async () => {
      await app.press("label:Confirm ingest");
      await app.wait(300);
      await shot("09a-ingest-busy");
      await app.waitFor("text:ingested", { timeout: 60000 });
      await app.wait(600);
      dump(app, scheme, "INGESTED");
      await shot("09-ingested");
    });
  }

  if (ingested) {
    await step(app, scheme, "10-wiki", async () => {
      await app.waitFor("id:wiki-row-0", { timeout: 10000 });
      await app.press("id:wiki-row-0");
      await app.wait(800);
      dump(app, scheme, "WIKI");
      await shot("10-wiki");
    });
  }

  await step(app, scheme, "11-chat", async () => {
    await add("Add Chat");
    await app.waitFor("label:Chat message", { timeout: 8000 });
    await app.wait(500);
    dump(app, scheme, "CHAT EMPTY");
    await shot("11-chat-empty");
  });

  let answered = false;
  if (ingested) {
    answered = await step(app, scheme, "12-chat-answer", async () => {
      await app.press("label:Add current Wiki page to context");
      await app.wait(200);
      await app.type("label:Chat message", "What does this page say?");
      await app.press("label:Send chat message");
      await app.wait(400);
      await shot("12a-chat-busy");
      await app.waitFor("text:File to Wiki", { timeout: 180000 });
      await app.wait(400);
      dump(app, scheme, "CHAT ANSWER");
      await shot("12-chat-answer");
    });
  }

  if (answered) {
    await step(app, scheme, "13-filed", async () => {
      await app.press("label:File answer to Wiki");
      await app.wait(400);
      await app.waitUntil(() => app.texts().join(" ").includes("Filed ") && app.texts().join(" ").includes("Open page"), { timeout: 180000 });
      expect(app.texts().join(" | ")).not.toContain("Filed wiki/");
      await app.wait(400);
      dump(app, scheme, "FILED");
      await shot("13-filed");
    });
  }

  await step(app, scheme, "14-four-panes", async () => {
    // Make room for the Note pane by closing the first non-web pane (Sources).
    if (app.shows("label:Close pane")) {
      await app.press("label:Close pane >> nth=0");
      await app.wait(300);
    }
    await app.press("label:New note");
    await app.wait(800);
    expect(app.texts().join(" | ")).toContain("Note · New note");
    dump(app, scheme, "FOUR PANES");
    for (const line of a11yLines(app)) console.log(`A11Y ${scheme} ${line}`);
    await shot("14-four-panes");
  });

  await step(app, scheme, "15-note-edit", async () => {
    await app.type("label:Note body", " Edited in the audit drive.");
    await app.wait(300);
    await app.press("label:Save note");
    await app.wait(1000);
    dump(app, scheme, "NOTE SAVED");
    await shot("15-note-saved");
    await app.press("label:Read mode");
    await app.wait(600);
    dump(app, scheme, "NOTE READ");
    await shot("16-note-read");
  });

  await step(app, scheme, "17-hover", async () => {
    await app.hover("label:Index");
    await app.wait(400);
    console.log(`${scheme.toUpperCase()} HOVER ROW FILL: ${app.viewStyle("label:Index")?.backgroundColor ?? "none"}`);
    await shot("17-hover");
    await app.hover("id:tab-0");
    await app.wait(400);
    console.log(`${scheme.toUpperCase()} HOVER TAB FILL: ${app.viewStyle("id:tab-0")?.backgroundColor ?? "none"}`);
    await shot("17b-hover-tab");
    await app.hover("label:Reload");
    await app.wait(400);
    console.log(`${scheme.toUpperCase()} HOVER RELOAD FILL: ${app.viewStyle("label:Reload")?.backgroundColor ?? "none"}`);
    await shot("17c-hover-toolbar");
    await app.hover("label:Capture page");
    await app.wait(300);
  });

  await step(app, scheme, "18-keyboard-focus", async () => {
    for (let i = 0; i < 4; i++) {
      await app.keyboard.press("tab");
      await app.wait(150);
    }
    await app.wait(300);
    await shot("18-keyboard-focus");
  });

  await step(app, scheme, "19-space-menu", async () => {
    await app.press("label:Switch Space");
    await app.wait(300);
    dump(app, scheme, "SPACE MENU");
    await shot("19-space-menu");
    await app.press("label:Switch Space");
    await app.wait(300);
  });

  await step(app, scheme, "20-sidebar-bottom", async () => {
    await app.scroll("id:sidebar", 1200);
    await app.wait(400);
    dump(app, scheme, "SIDEBAR BOTTOM");
    await shot("20-sidebar-bottom");
    await app.scroll("id:sidebar", -2400);
    await app.wait(300);
  });

  await step(app, scheme, "21-palette", async () => {
    await app.keyboard.press("mod+k");
    await app.wait(400);
    dump(app, scheme, "PALETTE");
    await shot("21-palette");
    await app.keyboard.press("escape");
    await app.wait(300);
  });

  await step(app, scheme, "22-settings", async () => {
    await app.keyboard.press("mod+,");
    await app.wait(400);
    dump(app, scheme, "SETTINGS");
    await shot("22-settings");
    await app.press("label:Cancel settings");
    await app.wait(300);
  });

  await step(app, scheme, "23-web-error", async () => {
    await app.press("label:Address bar");
    await app.wait(200);
    await app.type("label:Address", "http://127.0.0.1:9/");
    await app.submit("label:Address");
    try {
      await app.waitFor("text:This page could not be loaded", { timeout: 20000 });
      await app.wait(300);
      dump(app, scheme, "WEB ERROR");
    } catch (e) {
      console.log(`WEB ERROR PAGE NOT SHOWN ${scheme}: ${(e as Error)?.message ?? String(e)}`);
    }
    await shot("23-web-error");
    await app.press("label:Address bar");
    await app.wait(200);
    await app.type("label:Address", "https://example.com/");
    await app.submit("label:Address");
    await app.wait(800);
  });

  await step(app, scheme, "24-min-window", async () => {
    await app.setViewport(720, 480);
    await app.wait(600);
    dump(app, scheme, "MIN WINDOW");
    await shot("24-min-window");
    await app.setViewport(1280, 820);
    await app.wait(600);
  });

  console.log(`${scheme.toUpperCase()} STORAGE: ${JSON.stringify(app.storage())}`);
  await app.wait(1500);
}

test("light: Phase 2 core loop audit", async () => {
  await audit("light");
}, 600000);

test("dark: Phase 2 core loop audit", async () => {
  await audit("dark");
}, 600000);
