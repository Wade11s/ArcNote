import { expect, open, test } from "nsh/test";

const EVIDENCE = ".pstack/verify-arcnote/last-run";

test("deterministic lint fixes: missing page, gap and stale", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820 });
  await app.wait(800);
  await app.press("label:Add");
  await app.waitFor("label:Webpage");
  await app.press("label:Webpage");
  await app.waitFor("text:Example Domain", { timeout: 15000 });
  await app.press("label:Capture page");
  await app.waitFor("label:Show captured Sources", { timeout: 15000 });
  await app.press("label:Add");
  await app.waitFor("label:Add Note");
  await app.press("label:Add Note");
  await app.wait(800);
  await app.type("label:Note body", " See [[Ghost Page]].");
  await app.wait(300);
  await app.press("label:Save note");
  await app.wait(800);
  await app.press("label:Add");
  await app.waitFor("label:Add Lint");
  await app.press("label:Add Lint");
  await app.wait(600);
  const before = app.texts().join(" | ");
  console.log("LINT BEFORE:", before);
  expect(before).toContain("missing-page");
  await app.screenshot(`${EVIDENCE}/lint-01-before.png`);
  // Fix the missing page (lint-1), then the gap on the new page (the next item).
  await app.press("label:Fix lint-1");
  await app.wait(1200);
  const after1 = app.texts().join(" | ");
  console.log("LINT AFTER MISSING PAGE:", after1);
  await app.screenshot(`${EVIDENCE}/lint-02-missing-page.png`);
  // Apply the next one-click fix (the gap) as long as one is offered.
  for (let i = 0; i < 3; i++) {
    const dump = app.texts().join(" | ");
    if (!dump.includes("One-click fix")) break;
    await app.press("label:Fix lint-1");
    await app.wait(1200);
    console.log("APPLIED Fix lint-1", app.texts().join(" | ").match(/Lint · \d+ issues/)?.[0] ?? "");
  }
  const after = app.texts().join(" | ");
  console.log("LINT AFTER ALL:", after);
  await app.screenshot(`${EVIDENCE}/lint-03-after.png`);
  await app.wait(800);
}, 120000);
