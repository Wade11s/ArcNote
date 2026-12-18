import { expect, open, test } from "nsh/test";
import { pressUntil } from "./ui-helpers";

const EVIDENCE = ".pstack/verify-arcnote/last-run";

test("sidebar tabs show Web, Note, and Chat content without a Web tab strip", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820 });
  await app.wait(600);
  expect(app.shows("id:workspace")).toBe(true);
  expect(app.shows("id:web-tab-strip")).toBe(false);
  await pressUntil(app, "label:Add", "label:Webpage");
  await app.press("label:Webpage");
  await app.waitFor("text:Example Domain", { timeout: 15000 });
  console.log("WEB BEFORE:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/01-web.png`);

  await pressUntil(app, "label:Add", "label:Add Note");
  await app.press("label:Add Note");
  await app.waitFor("text:Note · New note");
  expect(app.shows("id:tab-3")).toBe(true);
  console.log("NOTE:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/02-note.png`);

  await pressUntil(app, "label:Add", "label:Add Chat");
  await app.press("label:Add Chat");
  await app.waitFor("text:Chat · New chat");
  expect(app.shows("id:tab-4")).toBe(true);
  console.log("CHAT:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/03-chat.png`);

  await app.press("id:tab-2");
  await app.waitFor("text:Example Domain");
  console.log("WEB RESELECTED:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/04-web-reselected.png`);

  await app.press("id:tab-3");
  await app.waitFor("text:Note · New note");
  console.log("NOTE RESELECTED:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/05-note-reselected.png`);

  await app.press("id:tab-4");
  await app.waitFor("text:Chat · New chat");
  expect(app.shows("id:web-tab-strip")).toBe(false);
  console.log("CHAT RESELECTED:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/06-chat-reselected.png`);
  await app.wait(1500);
});
