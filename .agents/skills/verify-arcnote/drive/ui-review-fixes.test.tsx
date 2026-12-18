// Review regressions in a real window. A Wiki page opened from the Wiki index is a Page Tab with
// the target `wiki-page:<path>`. Its editor must save with mod+s the way the Note editor does.
import { expect, test } from "nsh/test";

import { openFixture, runCommand, text, type App } from "./ui-helpers";

const EVIDENCE = ".pstack/verify-arcnote/last-run";
const PAGE = "Compiling Notes into a Wiki";
const MARKER = "Saved with mod+s in the review drive.";

/** The Wiki page's history count as the History tab button shows it, or -1 when no page is open. */
function historyCount(app: App): number {
  const count = app.texts().find((line) => /^History \d+$/.test(line))?.match(/\d+$/);
  return count ? Number(count[0]) : -1;
}

test("a Wiki page opened from the Wiki index saves with mod+s and leaves the editor", async () => {
  const app = await openFixture({ scenario: "typical", scheme: "light" });
  await app.waitFor("id:workspace", { timeout: 15000 });
  await app.wait(400);

  await runCommand(app, "Open Wiki");
  await app.waitFor("label:Open Wiki page " + PAGE, { timeout: 8000 });
  await app.press("label:Open Wiki page " + PAGE);
  await app.waitFor("text:Wiki · " + PAGE, { timeout: 8000 });
  await app.waitFor("label:Edit page");
  const historyBefore = historyCount(app);
  console.log(`WIKI SAVE page open: history=${historyBefore} texts=${text(app)}`);
  await app.screenshot(`${EVIDENCE}/wiki-save-01-page.png`);

  await app.press("label:Edit page");
  await app.waitFor("label:Page body");
  await app.clear("label:Page body");
  await app.type("label:Page body", `# ${PAGE}\n\n${MARKER}`);
  await app.wait(300);
  console.log(`WIKI SAVE editing: body=${app.shows("label:Page body")} save=${app.shows("label:Save page")} texts=${text(app)}`);
  await app.screenshot(`${EVIDENCE}/wiki-save-02-editing.png`);

  await app.keyboard.press("mod+s");
  await app.wait(800);
  console.log(`WIKI SAVE after mod+s: body=${app.shows("label:Page body")} save=${app.shows("label:Save page")} edit=${app.shows("label:Edit page")} history=${historyCount(app)} texts=${text(app)}`);
  await app.screenshot(`${EVIDENCE}/wiki-save-03-after-mod-s.png`);

  expect(app.shows("label:Page body")).toBe(false);
  expect(app.shows("label:Save page")).toBe(false);
  expect(app.shows("label:Edit page")).toBe(true);
  expect(text(app)).toContain(MARKER);
  expect(historyCount(app)).toBe(historyBefore + 1);

  await app.press("label:History tab");
  await app.wait(300);
  console.log(`WIKI SAVE history: texts=${text(app)}`);
  expect(text(app)).toContain(`edit: ${PAGE}`);
  await app.screenshot(`${EVIDENCE}/wiki-save-04-history.png`);

  await runCommand(app, "Open Wiki");
  await app.waitFor("label:Open Wiki page " + PAGE, { timeout: 8000 });
  await app.press("label:Open Wiki page " + PAGE);
  await app.waitFor("text:Wiki · " + PAGE, { timeout: 8000 });
  await app.waitFor("label:Edit page");
  console.log(`WIKI SAVE revisited: body=${app.shows("label:Page body")} edit=${app.shows("label:Edit page")} texts=${text(app)}`);
  expect(app.shows("label:Page body")).toBe(false);
  expect(text(app)).toContain(MARKER);
  await app.screenshot(`${EVIDENCE}/wiki-save-05-revisited.png`);
}, 120000);
