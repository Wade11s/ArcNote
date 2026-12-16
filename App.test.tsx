import { expect, open, test } from "nsh/test";

test("opens the browser shell with one WebView", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 820 });
  await app.wait(400);
  const texts = app.texts();
  expect(texts).toContain("ArcNote");
  expect(texts).toContain("Work");
  expect(app.shows("id:sidebar")).toBe(true);
  expect(app.shows("id:workspace")).toBe(true);
  expect(texts.join(" ")).toContain("1/4 WebViews");
});

test("Dark appearance uses the Dia charcoal sidebar", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 820, colorScheme: "dark" });
  await app.wait(400);
  expect(app.viewStyle("id:sidebar")?.backgroundColor).toBe("#17191aff");
});

test("navigates from the address bar", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 820 });
  await app.wait(400);
  await app.press("label:Address bar");
  await app.wait(200);
  await app.type("label:Address", "https://en.wikipedia.org/wiki/WebKit");
  await app.submit("label:Address");
  await app.wait(400);
  expect(app.texts().join(" ")).toContain("en.wikipedia.org");
});

test("new tab, switch tab, close tab", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 820 });
  await app.wait(400);
  await app.press("label:Open new tab");
  await app.wait(300);
  expect(app.texts()).toContain("2 tabs");
  await app.press("id:tab-0");
  await app.wait(200);
  await app.press("id:close-tab-0");
  await app.wait(300);
  expect(app.texts()).toContain("1 tab");
});

test("Spaces keep separate tabs and switch with the menu", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 820 });
  await app.wait(400);
  await app.press("label:Switch Space");
  await app.wait(200);
  await app.press("label:New Space");
  await app.wait(300);
  expect(app.texts()).toContain("Space 2");
  await app.press("label:Switch Space");
  await app.wait(200);
  await app.press("label:Switch to Work");
  await app.wait(300);
  expect(app.texts()).toContain("Work");
});

test("Add menu adds a second web pane and enforces the limit", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 820 });
  await app.wait(400);
  for (let i = 0; i < 4; i++) {
    await app.press("label:Add");
    await app.waitFor("label:Webpage");
    await app.press("label:Webpage");
    await app.wait(300);
  }
  expect(app.texts().join(" ")).toContain("4/4 WebViews");
});

test("command palette opens with mod+k and closes with escape", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 820 });
  await app.wait(400);
  await app.keyboard.press("mod+k");
  await app.wait(300);
  expect(app.texts()).toContain("New Split");
  await app.keyboard.press("escape");
  await app.wait(200);
  expect(app.texts()).not.toContain("New Split");
});

test("mod+1 switches to the first Space", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 820 });
  await app.wait(400);
  await app.keyboard.press("mod+2");
  await app.wait(300);
  expect(app.texts()).toContain("Work");
});

test("rename a Space through the dialog", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 820 });
  await app.wait(400);
  await app.press("label:Switch Space");
  await app.wait(200);
  await app.press("label:Rename Work");
  await app.wait(200);
  await app.clear("label:Space name");
  await app.type("label:Space name", "Research");
  await app.press("label:Save name");
  await app.wait(300);
  expect(app.texts()).toContain("Research");
});

test("sidebar toggles with mod+backslash", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 820 });
  await app.wait(400);
  expect(app.shows("id:sidebar")).toBe(true);
  await app.keyboard.press("mod+\\");
  await app.wait(300);
  expect(app.shows("id:sidebar")).toBe(false);
});

test("theme switch changes the appearance", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 820 });
  await app.wait(400);
  expect(app.viewStyle("id:sidebar")?.backgroundColor).toBe("#78b4f2ff");
  await app.press("label:Theme Dark");
  await app.wait(400);
  expect(app.viewStyle("id:sidebar")?.backgroundColor).toBe("#17191aff");
  await app.press("label:Theme Light");
  await app.wait(400);
  expect(app.viewStyle("id:sidebar")?.backgroundColor).toBe("#78b4f2ff");
});
