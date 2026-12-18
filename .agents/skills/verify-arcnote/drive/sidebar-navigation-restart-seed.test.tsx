// Seeds a realistic current-model state for the restart-restore proof.
import { expect, open, test } from "nsh/test";

test("seed sidebar navigation restart state", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: "light" });
  await app.waitFor("label:Ask anything", { timeout: 15000 });

  await app.press("label:Add");
  await app.waitFor("label:Webpage");
  await app.press("label:Webpage");
  await app.waitFor("text:Example Domain", { timeout: 15000 });

  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  await app.press("label:New note");
  await app.waitFor("label:Note title");
  await app.clear("label:Note title");
  await app.type("label:Note title", "Field notes");
  await app.clear("label:Note body");
  await app.type("label:Note body", "# Field notes\n\nRestart restore keeps this note.");
  await app.press("label:Save note");
  await app.waitUntil(() => app.texts().join(" | ").includes("Last Note change"), { timeout: 5000 });

  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  await app.press("label:New chat");
  await app.waitFor("label:Chat message");

  await app.press("id:tab-0");
  await app.waitFor("label:Library Splits page");
  await app.press("label:Library Splits page");
  await app.waitFor("label:Save Split");
  await app.press("label:Save Split");
  await app.waitFor("label:Saved Split Split 1");

  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  await app.keyboard.press("mod+shift+s");
  await app.waitUntil(() => app.texts().join(" | ").includes("Pane 1 of 2"), { timeout: 5000 });

  await app.press("label:Switch Space");
  await app.waitFor("label:New Space");
  await app.press("label:New Space");
  await app.waitUntil(() => app.texts().join(" | ").includes("Space 2"), { timeout: 5000 });
  await app.press("label:Switch Space");
  await app.waitFor("label:Switch to Work");
  await app.press("label:Switch to Work");
  await app.waitUntil(() => app.texts().join(" | ").includes("Work"), { timeout: 5000 });
  await app.wait(700);

  console.log("SEED STATE:", app.texts().join(" | "));
  await app.screenshot("design/screenshots/sidebar-navigation/restart-seed.png");
  expect(app.texts()).toContain("Field notes");
  expect(app.texts()).toContain("New chat");
}, 120000);
