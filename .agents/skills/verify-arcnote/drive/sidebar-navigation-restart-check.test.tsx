// Restart-restore check. Attach this to a dev session launched with an isolated HOME seeded
// from sidebar-navigation-restart-seed.test.tsx evidence. Do not point it at the real data dir.
import { expect, open, test } from "nsh/test";

type App = Awaited<ReturnType<typeof open>>;

function text(app: App): string {
  return app.texts().join(" | ");
}

async function switchSpace(app: App, name: string) {
  await app.press("label:Switch Space");
  try {
    await app.waitFor("label:New Space", { timeout: 2000 });
  } catch {
    await app.press("label:Switch Space");
    await app.waitFor("label:New Space");
  }
  await app.waitFor(`label:Switch to ${name}`);
  await app.press(`label:Switch to ${name}`);
  await app.waitUntil(() => text(app).includes(name), { timeout: 5000 });
  await app.wait(300);
}

// Not a standalone test: it requires the manually seeded dev session described above.
// Skip automated runs rather than reporting a false failure on a fresh data directory.
test.skip("sidebar navigation state restores after a real restart", async () => {
  const app = await open("../../../../App.tsx");
  await app.waitFor("label:Ask anything", { timeout: 15000 });
  await app.wait(500);
  const before = text(app);
  console.log("RESTART BEFORE:", before);
  await app.screenshot("design/screenshots/sidebar-navigation/restart-home.png");
  expect(before).toContain("Work");
  expect(before).toContain("Field notes");
  expect(before).toContain("New chat");
  expect(before).toContain("Pane 1 of 2");
  expect(app.shows("id:tab-0")).toBe(true);
  expect(app.shows("id:tab-1")).toBe(true);

  await app.press("id:tab-0");
  await app.waitFor("label:Library Splits page");
  await app.press("label:Library Splits page");
  await app.waitFor("label:Saved Split Split 1");
  await app.screenshot("design/screenshots/sidebar-navigation/restart-splits.png");
  expect(text(app)).toContain("2 of 4 panes");

  await switchSpace(app, "Space 2");
  expect(app.shows("label:Ask anything")).toBe(true);
  await app.press("id:tab-0");
  await app.waitFor("label:Library New note");
  expect(text(app)).not.toContain("Library Note Field notes");
  expect(text(app)).not.toContain("Field notes");
  await app.screenshot("design/screenshots/sidebar-navigation/restart-space-2.png");

  await switchSpace(app, "Work");
  expect(text(app)).toContain("Field notes");
  expect(text(app)).toContain("New chat");
  await app.press("id:tab-0");
  await app.waitFor("label:Library Note Field notes");
  await app.screenshot("design/screenshots/sidebar-navigation/restart-work-library.png");
  console.log("RESTART RESTORE PASS");
}, 60000);
