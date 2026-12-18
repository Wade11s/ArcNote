import { expect, open, test } from "nsh/test";

test("repeat capture opens Sources after each capture", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820 });
  await app.waitFor("label:Ask anything", { timeout: 15000 });
  await app.press("label:Add");
  await app.waitFor("label:Webpage");
  await app.press("label:Webpage");
  await app.waitFor("text:Example Domain", { timeout: 15000 });
  await app.keyboard.press("mod+shift+a");
  await app.waitFor("label:Capture result", { timeout: 15000 });
  await app.press("label:Show captured Sources");
  await app.waitUntil(() => app.texts().join(" | ").includes("Sources · 1"), { timeout: 5000 });
  console.log("FIRST SOURCES:", app.texts().join(" | "));
  await app.screenshot("design/screenshots/sidebar-navigation/repeat-01-sources.png");

  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  await app.keyboard.press("mod+shift+s");
  await app.waitUntil(() => app.texts().join(" | ").includes("Pane 1 of 2"), { timeout: 5000 });
  await app.press("id:pane-frame-1", { position: { x: 20, y: 12 } });
  await app.keyboard.press("mod+l");
  await app.waitFor("label:Address");
  await app.clear("label:Address");
  await app.type("label:Address", "https://example.org/");
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.texts().join(" | ").includes("example.org"), { timeout: 15000 });
  await app.keyboard.press("mod+shift+a");
  await app.waitFor("label:Capture result", { timeout: 15000 });
  await app.press("label:Show captured Sources");
  await app.waitUntil(() => app.texts().join(" | ").includes("Sources · 2"), { timeout: 5000 });
  console.log("SECOND SOURCES:", app.texts().join(" | "));
  await app.screenshot("design/screenshots/sidebar-navigation/repeat-02-sources.png");
}, 90000);
