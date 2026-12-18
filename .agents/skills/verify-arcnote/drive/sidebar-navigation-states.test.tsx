// State and edge-case proof for the deepened sidebar on macOS.
import { expect, open, test } from "nsh/test";

const SHOTS = "design/screenshots/sidebar-navigation";

test("sidebar navigation states and bounds", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: "light" });
  const shot = (name: string) => app.screenshot(`${SHOTS}/states-${name}.png`);
  await app.waitFor("label:Ask anything", { timeout: 15000 });
  await app.wait(400);

  // Error state for a Web page.
  let navigationError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await app.press("label:Address bar");
      await app.waitFor("label:Address", { timeout: 5000 });
      await app.clear("label:Address");
      await app.type("label:Address", "http://127.0.0.1:1/");
      await app.submit("label:Address");
      navigationError = null;
      break;
    } catch (error) {
      navigationError = error;
      await app.keyboard.press("escape");
      await app.wait(250);
    }
  }
  if (navigationError) throw navigationError;
  await app.waitFor("label:Try again", { timeout: 20000 });
  await shot("01-web-error");
  expect(app.texts().join(" ")).toContain("Try again");

  // Many Tabs and sidebar scrolling.
  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  for (let i = 0; i < 14; i++) {
    await app.keyboard.press("mod+t");
    await app.wait(80);
  }
  await app.wait(300);
  expect(app.shows("id:tab-15")).toBe(true);
  await app.scroll("id:sidebar-scroll", 500);
  await app.wait(200);
  await shot("02-many-tabs");

  // Long Note title, save, and undo.
  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  await app.press("label:New note");
  await app.waitFor("label:Note title");
  const longTitle = "A very long note title that should stay readable in the tab row without covering the actions";
  await app.clear("label:Note title");
  await app.type("label:Note title", longTitle);
  await app.clear("label:Note body");
  await app.type("label:Note body", "# Long title\n\nA line to save and undo.");
  await app.press("label:Save note");
  await app.waitFor("label:Undo last note change", { timeout: 5000 });
  await shot("03-long-title-saved");
  await app.press("label:Undo last note change");
  await app.wait(400);
  await shot("04-note-undo");

  // Sidebar minimum and maximum width.
  const before = app.layout("id:sidebar")!.width;
  console.log("RESIZER LAYOUT:", app.layout("id:sidebar-resizer"), app.layout("id:sidebar"), app.viewStyle("id:sidebar-resizer"));
  await app.drag("id:sidebar-resizer", { x: -240, y: 0 });
  await app.wait(250);
  const minWidth = app.layout("id:sidebar")!.width;
  console.log("SIDEBAR WIDTHS:", before, minWidth);
  expect(minWidth).toBe(200);
  await shot("05-sidebar-min");
  await app.drag("id:sidebar-resizer", { x: 400, y: 0 });
  await app.wait(250);
  expect(app.layout("id:sidebar")!.width).toBe(360);
  await shot("06-sidebar-max");

  // Long Space name and keyboard focus.
  await app.press("label:Switch Space");
  await app.waitFor("label:Rename Work");
  await app.press("label:Rename Work");
  await app.waitFor("label:Space name");
  await app.clear("label:Space name");
  await app.type("label:Space name", "A very long Space name for the top row");
  await app.press("label:Save name");
  await app.wait(300);
  await shot("07-long-space-name");
  for (let i = 0; i < 6; i++) {
    await app.keyboard.press("tab");
    await app.wait(80);
  }
  await shot("08-keyboard-focus");
  expect(app.shows("label:Toggle sidebar")).toBe(true);
  expect(app.shows("label:Switch Space")).toBe(true);
  console.log("STATES DONE");
}, 180000);
