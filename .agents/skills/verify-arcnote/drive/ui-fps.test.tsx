// Frame time, memory, and WebView count drive. Run with `nsh test --target macos --fps -v` so
// the host logs one nsh::fps line per second. The drive performs the main transitions: page
// switches, a Space switch, a theme switch, a Split add, the command palette, and reduced motion.
import { expect, test } from "nsh/test";

import { openFixture, waitText, type App } from "./ui-helpers";

async function openPage(app: App, label: string, marker: string) {
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.type("text:Search commands, tabs and Spaces", label);
  await app.waitFor(`role:option[${label}]`);
  await app.keyboard.press("enter");
  await app.waitFor("role:dialog", { state: "gone" });
  await waitText(app, marker, 8000);
}

async function transitions(app: App, label: string) {
  await app.waitFor("id:workspace", { timeout: 15000 });
  await app.wait(1500);
  console.log(`FPS ${label} settle-1 texts=${app.texts().length}`);
  await openPage(app, "Open Library", " Space");
  await app.wait(1200);
  await openPage(app, "Open Wiki", "Wiki ·");
  await app.wait(1200);
  await openPage(app, "Open Sources", "Sources ·");
  await app.wait(1200);
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.wait(1200);
  await app.keyboard.press("escape");
  await app.wait(1000);
  await app.press("label:Switch Space");
  await app.waitFor("label:Switch to Research", { timeout: 8000 });
  await app.press("label:Switch to Research");
  await waitText(app, "Research", 5000);
  await app.wait(1500);
  await app.keyboard.press("mod+1");
  await app.wait(1200);
  await app.keyboard.press("mod+shift+s");
  await app.wait(1500);
  await openPage(app, "Settings", "Appearance");
  await app.press("label:Theme Dark");
  await app.wait(1500);
  await app.press("label:Theme Light");
  await app.wait(1200);
  console.log(`FPS ${label} done webviews=${app.storage()["diag.webviews"] ?? "{}"}`);
}

test("fps: transitions in Light typical 1440x900", async () => {
  const app = await openFixture({ scenario: "typical", scheme: "light", width: 1440, height: 900 });
  await transitions(app, "light");
}, 180000);

test("fps: transitions in Dark reduced motion typical 1440x900", async () => {
  const app = await openFixture({ scenario: "typical", scheme: "dark", width: 1440, height: 900, reducedMotion: true });
  await transitions(app, "dark-rm");
}, 180000);

test("fps: extreme scenario four panes 1440x900", async () => {
  const app = await openFixture({ scenario: "extreme", scheme: "light", width: 1440, height: 900 });
  await app.waitFor("id:workspace", { timeout: 20000 });
  await app.wait(2000);
  console.log(`FPS extreme settle texts=${app.texts().length} webviews=${app.storage()["diag.webviews"] ?? "{}"}`);
  await app.keyboard.press("mod+shift+s");
  await app.wait(1500);
  console.log(`FPS extreme split webviews=${app.storage()["diag.webviews"] ?? "{}"}`);
  await openPage(app, "Open Graph", "Wiki Graph ·");
  await app.wait(2000);
  console.log(`FPS extreme graph done`);
  expect(app.shows("id:workspace")).toBe(true);
}, 180000);
