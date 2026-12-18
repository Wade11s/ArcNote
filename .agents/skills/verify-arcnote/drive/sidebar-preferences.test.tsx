// Measures the prototype's product-preference controls: Space row vs header menu, brand, density.
import { expect, open, test } from "nsh/test";

const SHOTS = "design/screenshots/sidebar-prototype";

type App = Awaited<ReturnType<typeof open>>;

function measure(app: App, label: string) {
  const sidebar = app.layout("id:sidebar");
  const header = app.layout("id:sidebar-header");
  const tab = app.layout("id:tab-0");
  console.log(`MEASURE ${label}: sidebar=${sidebar?.width} header=${header?.height} tab=${tab?.height} tabY=${tab?.y} scroll=${app.layout("id:sidebar-scroll")?.height}`);
}

test("prototype preference costs on macOS", async () => {
  const app = await open("../../../../design/prototypes/sidebar/Prototype.tsx", { width: 1280, height: 820 });
  await app.wait(700);
  await app.press("label:Prototype variant B Library");
  await app.wait(300);
  measure(app, "standard row brand");
  await app.screenshot(`${SHOTS}/pref-standard.png`);

  await app.press("label:Prototype density toggle");
  await app.wait(250);
  measure(app, "compact row brand");
  await app.screenshot(`${SHOTS}/pref-compact.png`);

  await app.press("label:Prototype brand toggle");
  await app.wait(250);
  measure(app, "compact no brand");
  await app.screenshot(`${SHOTS}/pref-compact-nobrand.png`);

  await app.press("label:Prototype space toggle");
  await app.wait(250);
  measure(app, "compact no brand space menu");
  console.log("SPACE MENU TEXT:", app.texts().join(" | "));
  await app.screenshot(`${SHOTS}/pref-compact-space-menu.png`);

  await app.setViewport(720, 480);
  await app.wait(400);
  measure(app, "compact 720x480");
  await app.screenshot(`${SHOTS}/pref-720x480.png`);

  expect(app.shows("id:sidebar")).toBe(true);
  console.log("PREFERENCES MEASURE DONE");
}, 60000);
