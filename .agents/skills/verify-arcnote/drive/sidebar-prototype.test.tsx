// Drives the throwaway sidebar navigation prototype through the same task set for each variant.
// This is a designer walkthrough with scripted clicks, not independent user testing.
import { expect, open, test } from "nsh/test";

const SHOTS = "design/screenshots/sidebar-prototype";

type App = Awaited<ReturnType<typeof open>>;

let pressCount = 0;

async function press(app: App, selector: string) {
  pressCount += 1;
  await app.press(selector);
}

function text(app: App): string {
  return app.texts().join(" | ");
}

async function waitText(app: App, needle: string, timeout = 5000) {
  await app.waitUntil(() => text(app).includes(needle), { timeout });
}

async function pagesOpen(app: App, item: string) {
  await press(app, "label:Pages");
  await app.waitFor(`label:Pages menu ${item}`);
  await press(app, `label:Pages menu ${item}`);
  await app.wait(250);
}

async function commandOpen(app: App, query: string, label: string) {
  await press(app, "label:Search commands");
  await app.waitFor("label:Command search");
  await app.type("label:Command search", query);
  await app.wait(250);
  await press(app, `label:Command ${label}`);
  await app.wait(250);
}

async function libraryOpen(app: App) {
  await press(app, "id:tab-0");
  await app.wait(250);
}

async function switchSpace(app: App, name: string) {
  await press(app, "label:Switch Space");
  await app.waitFor(`label:Switch to ${name}`);
  await press(app, `label:Switch to ${name}`);
  await waitText(app, name);
  await app.wait(250);
}

async function runVariant(app: App, variant: "Current" | "A Pages" | "B Library" | "C Command") {
  const key = variant === "Current" ? "current" : variant.startsWith("A") ? "pages" : variant.startsWith("B") ? "library" : "command";
  const failures: string[] = [];
  const results: string[] = [];
  await press(app, `label:Prototype variant ${variant}`);
  await app.wait(400);
  await app.screenshot(`${SHOTS}/${key}-01-start.png`);
  console.log(`VARIANT ${variant} START: ${text(app)}`);

  if (key === "current") {
    expect(app.shows("id:sidebar-footer")).toBe(true);
    expect(app.shows("label:Theme Dark")).toBe(true);
  } else {
    expect(app.shows("id:sidebar-footer")).toBe(false);
    expect(app.shows("label:Theme Dark")).toBe(false);
    expect(app.shows("label:Open new tab")).toBe(false);
    expect(app.shows("label:New note")).toBe(false);
  }
  if (key === "pages") expect(app.shows("label:Pages")).toBe(true);
  if (key === "library") expect(app.shows("id:tab-0")).toBe(true);
  if (key === "command") expect(app.shows("label:Search commands")).toBe(true);

  async function task(id: string, fn: () => Promise<void>, note = "") {
    const started = Date.now();
    const before = pressCount;
    try {
      await fn();
      await app.wait(150);
      const clicks = pressCount - before;
      const line = `RESULT\t${key}\t${id}\tPASS\tclicks=${clicks}\tms=${Date.now() - started}\t${note}`;
      results.push(line);
      console.log(line);
    } catch (e) {
      const clicks = pressCount - before;
      const line = `RESULT\t${key}\t${id}\tFAIL\tclicks=${clicks}\tms=${Date.now() - started}\t${String(e)}`;
      failures.push(line);
      console.log(line);
    }
  }

  await task("T1", async () => {
    if (key === "current") {
      await press(app, "id:sidebar-wiki-0");
    } else if (key === "pages") {
      await pagesOpen(app, "Wiki");
      await press(app, "label:Open Wiki page Reserved Documentation Domains");
    } else if (key === "library") {
      await libraryOpen(app);
      await press(app, "label:Library Wiki page Reserved Documentation Domains");
    } else {
      await commandOpen(app, "Reserved", "Open Wiki page Reserved Documentation Domains");
    }
    await waitText(app, "Reserved Documentation Domains");
    await waitText(app, "Wiki / concept / Reserved Documentation Domains");
  });
  await app.screenshot(`${SHOTS}/${key}-02-wiki.png`);

  await task("T2", async () => {
    if (key === "current") {
      await press(app, "id:captured-source");
    } else if (key === "pages") {
      await pagesOpen(app, "Sources");
    } else if (key === "library") {
      await libraryOpen(app);
      await press(app, "label:Library Sources");
    } else {
      await commandOpen(app, "Open Sources", "Open Sources");
    }
    await waitText(app, "Sources · 2");
    await waitText(app, "Example Domain");
    await waitText(app, "ingested");
  });

  await task("T3", async () => {
    if (key === "current") {
      await press(app, "label:Delete Split Reading");
    } else if (key === "pages") {
      await pagesOpen(app, "Splits");
      await waitText(app, "Splits · Research split");
      await press(app, "label:Delete Split Reading");
    } else if (key === "library") {
      await libraryOpen(app);
      await press(app, "label:Delete Split Reading");
    } else {
      await commandOpen(app, "Open Splits", "Open Splits");
      await waitText(app, "Splits · Research split");
      await press(app, "label:Delete Split Reading");
    }
    await app.wait(200);
    expect(app.shows("label:Saved Split Reading")).toBe(false);
    expect(app.shows("label:Delete Split Reading")).toBe(false);
  });
  await app.screenshot(`${SHOTS}/${key}-03-split-deleted.png`);

  await task("T4", async () => {
    if (key === "current") {
      await press(app, "id:sidebar-note-0");
    } else if (key === "pages") {
      await pagesOpen(app, "Notes");
      await waitText(app, "Notes");
      await press(app, "label:Open Note Field notes");
    } else if (key === "library") {
      await libraryOpen(app);
      await press(app, "label:Library Note Field notes");
    } else {
      await commandOpen(app, "Field notes", "Open Note Field notes");
    }
    await app.waitFor("label:Note body");
    await app.clear("label:Note body");
    await app.type("label:Note body", "# Field notes\n\nOpen questions about WebKit and the graph.\nAdded line.");
    await press(app, "label:Save note");
    await waitText(app, "Saved");
  });

  await task("T5", async () => {
    if (key === "current") {
      await press(app, "id:sidebar-new-chat");
    } else if (key === "pages") {
      await pagesOpen(app, "Chat");
      await waitText(app, "Chat");
      await press(app, "label:New chat");
    } else if (key === "library") {
      await libraryOpen(app);
      await press(app, "label:Library New chat");
    } else {
      await commandOpen(app, "New chat", "New chat");
    }
    await app.waitFor("label:Chat message");
    await app.type("label:Chat message", "What does the page say?");
    await press(app, "label:Send chat message");
    await waitText(app, "Sent");
  });

  await task("T6", async () => {
    if (key === "current") {
      await press(app, "label:Theme Dark");
    } else if (key === "pages") {
      await pagesOpen(app, "Settings");
      await waitText(app, "Settings");
      await press(app, "label:Settings Theme Dark");
    } else if (key === "library") {
      await libraryOpen(app);
      await press(app, "label:Library Settings");
      await waitText(app, "Settings");
      await press(app, "label:Settings Theme Dark");
    } else {
      await commandOpen(app, "Theme Dark", "Theme Dark");
    }
    await app.wait(350);
    if (key === "current") expect(app.accessibility("label:Theme Dark")?.selected).toBe(true);
    if (key === "pages" || key === "library") expect(app.accessibility("label:Settings Theme Dark")?.selected).toBe(true);
  });
  await app.screenshot(`${SHOTS}/${key}-04-dark.png`);

  await task("T7", async () => {
    if (key === "current") {
      await press(app, "id:recent-1");
    } else if (key === "pages") {
      await pagesOpen(app, "Recents");
      await waitText(app, "Recents");
      await press(app, "label:Recent WebKit - Wikipedia");
    } else if (key === "library") {
      await libraryOpen(app);
      await press(app, "label:Library Recent WebKit - Wikipedia");
    } else {
      await commandOpen(app, "Open Recents", "Open Recents");
      await waitText(app, "Recents");
      await press(app, "label:Recent WebKit - Wikipedia");
    }
    await waitText(app, "en.wikipedia.org");
  });

  await task("T8", async () => {
    if (key === "current") {
      expect(text(app)).toContain("webkit-notes.pdf");
      await press(app, "id:sidebar-download-0");
      await app.wait(150);
    } else if (key === "pages") {
      await pagesOpen(app, "Downloads");
      await waitText(app, "Downloads");
      expect(text(app)).toContain("webkit-notes.pdf");
    } else if (key === "library") {
      await libraryOpen(app);
      await press(app, "label:Library Download webkit-notes.pdf");
      await waitText(app, "Downloads");
      expect(text(app)).toContain("webkit-notes.pdf");
    } else {
      await commandOpen(app, "Open Downloads", "Open Downloads");
      await waitText(app, "Downloads");
      expect(text(app)).toContain("webkit-notes.pdf");
    }
  }, key === "current" ? "file visible in sidebar; row is a no-op; no Downloads page" : "");

  await task("T9", async () => {
    await switchSpace(app, "Research");
    if (key === "current") {
      await press(app, "label:Index");
      await waitText(app, "Wiki · Research");
    } else if (key === "pages") {
      await pagesOpen(app, "Wiki");
      await waitText(app, "Wiki · Research");
    } else if (key === "library") {
      await libraryOpen(app);
      await press(app, "label:Library Wiki");
      await waitText(app, "Wiki · Research");
    } else {
      await commandOpen(app, "Open Wiki", "Open Wiki");
      await waitText(app, "Wiki · Research");
    }
    await waitText(app, "Graph Memory");
    await app.screenshot(`${SHOTS}/${key}-05-research-wiki.png`);
    await switchSpace(app, "Work");
    await waitText(app, "Work");
  });

  console.log(`SUMMARY\t${key}\tpass=${results.length}\tfail=${failures.length}`);
  expect(failures).toEqual([]);
}

test("sidebar prototype walkthrough on macOS", async () => {
  const app = await open("../../../../design/prototypes/sidebar/Prototype.tsx", { width: 1280, height: 820 });
  await app.wait(800);
  expect(app.shows("id:prototype-controls")).toBe(true);
  console.log("PROTOTYPE START:", text(app));

  await runVariant(app, "Current");
  await runVariant(app, "A Pages");
  await runVariant(app, "B Library");
  await runVariant(app, "C Command");

  // Compact density and hidden brand/space row are preference variants; capture one view.
  await press(app, "label:Prototype variant B Library");
  await app.wait(200);
  await press(app, "label:Prototype brand toggle");
  await press(app, "label:Prototype density toggle");
  await press(app, "label:Prototype space toggle");
  await app.wait(300);
  await app.screenshot(`${SHOTS}/preferences-compact.png`);
  console.log("PREFERENCES COMPACT:", text(app));
}, 600000);
