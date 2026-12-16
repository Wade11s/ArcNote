import { expect, open, test } from "nsh/test";
import { nextSpaceIndex, swipeStep, type SwipeAccumulator } from "./src/app/sidebarGesture";

test("opens the browser shell with one WebView", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 820 });
  await app.wait(400);
  const texts = app.texts();
  expect(texts).toContain("ArcNote");
  expect(texts).toContain("Work");
  expect(app.shows("id:sidebar")).toBe(true);
  expect(app.shows("id:workspace")).toBe(true);
  expect(texts.join(" ")).toContain("1 of 4 panes");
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

test("sidebar opens an Agent conversation as a tab", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 820 });
  await app.wait(400);
  await app.press("label:New chat");
  await app.wait(300);
  expect(app.texts()).toContain("2 tabs");
  expect(app.texts()).toContain("Chat · New chat");
  await app.press("id:tab-0");
  await app.wait(200);
  expect(app.texts().join(" ")).toContain("example.com");
  await app.press("id:tab-1");
  await app.wait(200);
  expect(app.texts()).toContain("Chat · New chat");
  expect(app.shows("id:web-tab-strip")).toBe(false);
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
  expect(app.texts().join(" ")).toContain("4 of 4 panes");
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

function emptySwipe(): SwipeAccumulator {
  return { x: 0, cooldownUntil: 0 };
}

function points(x: number, y: number) {
  return { delta: { x, y }, deltaMode: "points" as const };
}

test("sidebar swipe accumulates to the 60 point threshold", () => {
  const first = swipeStep(emptySwipe(), points(30, 0), 100);
  expect(first.dir).toBe(0);
  expect(first.acc.x).toBe(30);
  const second = swipeStep(first.acc, points(29, 0), 110);
  expect(second.dir).toBe(0);
  expect(second.acc.x).toBe(59);
  const third = swipeStep(second.acc, points(1, 0), 120);
  expect(third.dir).toBe(1);
  expect(third.acc).toEqual({ x: 0, cooldownUntil: 1120 });
});

test("sidebar swipe direction follows horizontal movement", () => {
  expect(swipeStep(emptySwipe(), points(60, 0), 100).dir).toBe(1);
  expect(swipeStep(emptySwipe(), points(-60, 0), 100).dir).toBe(-1);
});

test("vertical sidebar wheel events reset horizontal accumulation", () => {
  const horizontal = swipeStep(emptySwipe(), points(50, 10), 100);
  expect(horizontal.dir).toBe(0);
  expect(horizontal.acc.x).toBe(50);
  const vertical = swipeStep(horizontal.acc, points(20, 30), 110);
  expect(vertical.dir).toBe(0);
  expect(vertical.acc.x).toBe(0);
  expect(swipeStep(vertical.acc, points(60, 0), 120).dir).toBe(1);
});

test("sidebar swipe cooldown ignores events for 1000 milliseconds", () => {
  const triggered = swipeStep(emptySwipe(), points(60, 0), 100);
  const duringCooldown = swipeStep(triggered.acc, points(-60, 0), 1099);
  expect(duringCooldown.dir).toBe(0);
  expect(duringCooldown.acc).toEqual(triggered.acc);
  const afterCooldown = swipeStep(duringCooldown.acc, points(-60, 0), 1100);
  expect(afterCooldown.dir).toBe(-1);
  expect(afterCooldown.acc.cooldownUntil).toBe(2100);
});

test("line-mode wheel events do not accumulate or switch Spaces", () => {
  const acc = { ...emptySwipe(), x: 30 };
  const result = swipeStep(acc, { delta: { x: 60, y: 0 }, deltaMode: "lines" }, 110);
  expect(result.dir).toBe(0);
  expect(result.acc).toEqual(acc);
});

test("sidebar swipe fires once for a flick with a momentum tail", () => {
  let acc = emptySwipe();
  let switches = 0;
  let now = 1000;

  for (let i = 0; i < 6; i++) {
    const result = swipeStep(acc, points(25, 0), now);
    acc = result.acc;
    if (result.dir !== 0) switches++;
    now += 16;
  }

  let momentum = 40;
  for (let i = 0; i < 90; i++) {
    const result = swipeStep(acc, points(Math.round(momentum), 0), now);
    acc = result.acc;
    if (result.dir !== 0) switches++;
    momentum *= 0.94;
    now += 16;
  }

  expect(switches).toBe(1);
});

test("sidebar swipe allows two deliberate swipes 1.5 seconds apart", () => {
  const first = swipeStep(emptySwipe(), points(60, 0), 1000);
  const second = swipeStep(first.acc, points(60, 0), 2500);
  expect(first.dir).toBe(1);
  expect(second.dir).toBe(1);
});

test("next Space index clamps at both ends", () => {
  expect(nextSpaceIndex(0, 3, -1)).toBe(0);
  expect(nextSpaceIndex(1, 3, 1)).toBe(2);
  expect(nextSpaceIndex(2, 3, 1)).toBe(2);
});
