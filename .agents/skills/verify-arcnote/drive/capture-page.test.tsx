import { expect, open, test } from "nsh/test";

const EVIDENCE = ".pstack/verify-arcnote/last-run";

test("capture the current page to vault/raw", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820 });
  await app.wait(600);
  expect(app.texts()).toContain("ArcNote");
  expect(app.shows("id:sidebar")).toBe(true);
  console.log("BEFORE:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/01-before.png`);
  await app.press("label:Capture page");
  await app.waitFor("text:CAPTURED");
  const after = app.texts().join(" | ");
  console.log("AFTER:", after);
  expect(after).toContain("CAPTURED");
  expect(after).toContain("example-domain-");
  await app.screenshot(`${EVIDENCE}/02-captured.png`);
  await app.wait(1500);
});
