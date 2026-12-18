import { expect, open, test } from "nsh/test";

const EVIDENCE = ".pstack/verify-arcnote/last-run";

test("sending from an Add Chat pane uses the Web page without a capture error", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820 });
  await app.press("label:Add");
  await app.waitFor("label:Webpage");
  await app.press("label:Webpage");
  await app.waitFor("text:Example Domain", { timeout: 15000 });
  await app.press("label:Add");
  await app.waitFor("label:New Split");
  await app.press("label:New Split");
  await app.press("label:Add");
  await app.waitFor("label:Add Chat");
  await app.press("label:Add Chat");
  await app.waitFor("text:Chat · New chat");
  expect(app.texts()).toContain("Example Domain");
  expect(app.texts().join(" | ")).toContain("Pane 1 of 2");
  console.log("CHAT PANE OPEN:", app.texts().join(" | "));
  await app.screenshot(`${EVIDENCE}/chat-01-before-send.png`);

  await app.type("label:Chat message", "Summarize this page");
  await app.press("label:Send chat message");
  await app.waitFor("text:File to Wiki", { timeout: 180000 });
  const after = app.texts().join(" | ");
  console.log("AFTER SEND:", after);
  expect(after).not.toContain("Capture failed");
  expect(after).toContain("example.com");
  await app.screenshot(`${EVIDENCE}/chat-02-after-send.png`);
  await app.wait(1500);
}, 240000);
