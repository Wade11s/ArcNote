import { expect, open, test } from "nsh/test";

const EVIDENCE = ".pstack/verify-arcnote/last-run";

test("sidebar tabs show Web, Note, and Chat content without a Web tab strip", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820 });
  await app.wait(600);
  expect(app.texts()).toContain("ArcNote");
  expect(app.texts()).toContain("1 tab");
  expect(app.shows("id:workspace")).toBe(true);
  expect(app.shows("id:web-tab-strip")).toBe(false);
  await app.waitFor("text:Example Domain");
  console.log("WEB BEFORE:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/01-web.png`);

  await app.press("label:New note");
  await app.waitFor("text:Note · New note");
  expect(app.texts()).toContain("2 tabs");
  expect(app.shows("id:tab-1")).toBe(true);
  console.log("NOTE:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/02-note.png`);

  await app.press("label:New chat");
  await app.waitFor("text:Chat · New chat");
  expect(app.texts()).toContain("3 tabs");
  expect(app.shows("id:tab-2")).toBe(true);
  console.log("CHAT:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/03-chat.png`);

  await app.press("id:tab-0");
  await app.waitFor("text:Example Domain");
  console.log("WEB RESELECTED:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/04-web-reselected.png`);

  await app.press("id:tab-1");
  await app.waitFor("text:Note · New note");
  console.log("NOTE RESELECTED:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/05-note-reselected.png`);

  await app.press("id:tab-2");
  await app.waitFor("text:Chat · New chat");
  expect(app.texts().filter((text) => text === "TABS").length).toBe(1);
  expect(app.shows("id:web-tab-strip")).toBe(false);
  console.log("CHAT RESELECTED:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/06-chat-reselected.png`);
  await app.wait(1500);
});
