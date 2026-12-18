import { expect, open, test } from "nsh/test";

const EVIDENCE = ".pstack/verify-arcnote/last-run";

async function add(app: any, item: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await app.press("label:Add");
      await app.waitFor(`label:${item}`, { timeout: 5000 });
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

test("phase 1 and 2 wiki loop in one window", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820 });
  await app.wait(800);
  await add(app, "Webpage");
  await app.waitFor("text:Example Domain", { timeout: 15000 });
  const before = app.texts().join(" | ");
  console.log("BEFORE:", before);
  expect(before).toContain("Example Domain");
  await app.screenshot(`${EVIDENCE}/p1-01-start.png`);

  await app.press("label:Capture page");
  await app.waitFor("label:Show captured Sources", { timeout: 15000 });
  console.log("AFTER CAPTURE:", app.texts().join(" | "));

  await add(app, "Add Sources");
  await app.wait(500);
  expect(app.texts().join(" | ")).toContain("Sources · 1");
  await app.screenshot(`${EVIDENCE}/p1-02-sources.png`);

  await app.press("label:Ingest Example Domain");
  await app.waitFor("text:Ingest plan", { timeout: 120000 });
  const planText = app.texts().join(" | ");
  console.log("INGEST PLAN:", planText);
  expect(planText).toContain("Ingest plan");
  await app.screenshot(`${EVIDENCE}/p1-03-ingest-plan.png`);

  await app.press("label:Confirm ingest");
  await app.waitFor("text:ingested", { timeout: 20000 });
  console.log("AFTER INGEST:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/p1-04-ingested.png`);

  // Open the first ingested page in the Wiki pane from the Wiki index.
  await add(app, "Add Wiki page");
  await app.waitFor("label:Open Wiki page Example Domain", { timeout: 5000 });
  await app.press("label:Open Wiki page Example Domain");
  await app.wait(800);
  const wikiText = app.texts().join(" | ");
  console.log("WIKI:", wikiText);
  expect(wikiText).toContain("Wiki · ");
  expect(wikiText).toContain("Sources 1");
  expect(wikiText).toContain("History 1");
  await app.screenshot(`${EVIDENCE}/p1-05-wiki.png`);

  // Chat pane: ask a cited question against the Wiki page in context
  await add(app, "Add Chat");
  await app.wait(500);
  await app.press("label:Add current Wiki page to context");
  await app.wait(200);
  await app.type("label:Chat message", "What does this page say? Cite it.");
  await app.press("label:Send chat message");
  await app.waitFor("text:File to Wiki", { timeout: 180000 });
  const chatText = app.texts().join(" | ");
  console.log("CHAT:", chatText);
  expect(chatText).toContain("File to Wiki");
  expect(chatText).toContain("Example Domain");
  expect(chatText).not.toContain("**** remains");
  expect(chatText).not.toContain("`` citations");
  await app.screenshot(`${EVIDENCE}/p1-06-chat.png`);

  // File the answer and prove both the visible result and the new Vault page.
  const beforeFilingHeader = app.texts().find((line) => line.startsWith("Wiki · "));
  await app.press("label:File answer to Wiki");
  await app.waitUntil(() => app.texts().join(" ").includes("Filed ") && app.texts().join(" ").includes("Open page"), { timeout: 180000 });
  const afterFile = app.texts().join(" | ");
  console.log("AFTER FILE:", afterFile);
  expect(afterFile).toMatch(/Filed [^|]+/);
  expect(afterFile).not.toContain("Filed wiki/");
  await app.screenshot(`${EVIDENCE}/p1-06b-filed.png`);

  await app.press("label:Open filed page");
  await app.waitUntil(() => {
    const header = app.texts().find((line) => line.startsWith("Wiki · "));
    return header != null && header !== beforeFilingHeader;
  }, { timeout: 10000 });
  const filedHeader = app.texts().find((line) => line.startsWith("Wiki · "));
  const filedTitle = filedHeader?.slice("Wiki · ".length) ?? "";
  expect(filedTitle.length).toBeGreaterThan(0);

  const cleanedWiki = app.texts().join(" | ");
  console.log("CLEANED WIKI:", cleanedWiki);
  expect(cleanedWiki).toContain("Example Domain");
  expect(cleanedWiki).not.toContain("[src:");
  expect(cleanedWiki).not.toContain("[wiki:");
  expect(cleanedWiki).not.toContain("**** remains");
  expect(cleanedWiki).not.toContain("`` citations");

  // Lint pane: open it as a Page Tab.
  await add(app, "Add Lint");
  await app.wait(500);
  const lintText = app.texts().join(" | ");
  console.log("LINT:", lintText);
  expect(lintText).toContain("Lint ·");
  await app.screenshot(`${EVIDENCE}/p1-07-lint.png`);
  if (app.texts().join(" | ").includes("One-click fix")) {
    try {
      await app.press("label:Fix lint-1");
      await app.wait(1500);
      console.log("AFTER LINT FIX:", app.texts().join(" | "));
      await app.screenshot(`${EVIDENCE}/p1-07b-lint-fixed.png`);
    } catch {
      console.log("LINT FIX SKIPPED: the first item has no auto fix");
    }
  }

  // Graph pane: open it as a Page Tab.
  await add(app, "Add Graph");
  await app.wait(1200);
  const graphText = app.texts().join(" | ");
  console.log("GRAPH:", graphText);
  expect(graphText).toContain("Wiki Graph");
  await app.screenshot(`${EVIDENCE}/p1-08-graph.png`);

  // Open the Note pane as a Page Tab.
  await add(app, "Add Note");
  await app.wait(800);
  const noteText = app.texts().join(" | ");
  console.log("NOTE:", noteText);
  expect(noteText).toContain("Note · New note");
  expect(noteText).not.toContain("Last Note change:");
  await app.screenshot(`${EVIDENCE}/p1-09-note.png`);
  await app.clear("label:Note body");
  await app.type("label:Note body", "# New note, edited in the drive.");
  await app.wait(400);
  await app.press("label:Save note");
  await app.wait(1000);
  await app.press("label:Read mode");
  await app.wait(600);
  const noteAfter = app.texts().join(" | ");
  console.log("NOTE AFTER:", noteAfter);
  expect(noteAfter).toContain("Note · New note");
  expect(noteAfter).toContain("Last Note change: edit: New note");
  expect(noteAfter).toContain("Undo");
  await app.screenshot(`${EVIDENCE}/p1-09b-note-read.png`);
  await app.wait(1500);
}, 240000);
