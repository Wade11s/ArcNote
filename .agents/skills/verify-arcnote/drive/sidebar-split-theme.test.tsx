import { expect, open, test } from "nsh/test";

test("web pane uses the Split theme", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: "light" });
  await app.waitFor("label:Ask anything", { timeout: 15000 });
  await app.press("id:tab-0");
  await app.waitFor("label:Library Splits page");
  await app.press("label:Library Splits page");
  await app.waitFor("label:Split theme Violet");
  await app.press("label:Split theme Violet");
  expect(app.accessibility("label:Split theme Violet")?.selected).toBe(true);
  await app.keyboard.press("mod+shift+s");
  await app.waitUntil(() => app.texts().join(" | ").includes("Pane 1 of 2"), { timeout: 5000 });
  await app.wait(400);
  await app.screenshot("design/screenshots/sidebar-navigation/split-theme-web.png");
  console.log("SPLIT THEME WEB:", app.texts().join(" | "));
}, 60000);
