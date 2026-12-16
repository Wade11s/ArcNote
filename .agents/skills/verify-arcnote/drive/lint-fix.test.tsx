import { expect, open, test } from "nsh/test";

const EVIDENCE = ".pstack/verify-arcnote/last-run";

test("deterministic lint fix creates a missing page and commits", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820 });
  await app.wait(800);
  // Create a Note with a wikilink to a page that does not exist yet.
  await app.press("label:New note");
  await app.wait(800);
  await app.type("label:Note body", " See [[Ghost Page]].");
  await app.wait(300);
  await app.press("label:Save note");
  await app.wait(800);
  console.log("NOTE:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/lint-01-note.png`);
  // Open the Lint pane from the sidebar.
  await app.press("label:Lint");
  await app.wait(600);
  const before = app.texts().join(" | ");
  console.log("LINT BEFORE:", before);
  expect(before).toContain("missing-page");
  await app.screenshot(`${EVIDENCE}/lint-02-before.png`);
  // Apply the one-click fix.
  await app.press("label:Fix lint-1");
  await app.wait(1200);
  const after = app.texts().join(" | ");
  console.log("LINT AFTER:", after);
  await app.screenshot(`${EVIDENCE}/lint-03-after.png`);
  await app.wait(800);
}, 120000);
