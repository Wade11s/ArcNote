// Restart restore check: attaches to a dev session launched with HOME pointing at an isolated
// data directory seeded from the research scene's browser-state.json and vault.
import { expect, open, test } from "nsh/test";

// Not a standalone test: it requires the manually seeded dev session described above.
// Skip automated runs rather than reporting a false failure on a fresh data directory.
test.skip("sidebar research scene restores after restart", async () => {
  const app = await open("../../../../App.tsx");
  await app.wait(1500);
  const texts = app.texts().join(" | ");
  console.log("RESTART TEXT:", texts);
  await app.screenshot("design/screenshots/sidebar-research/22-restart-restore.png");
  expect(texts).toContain("Work");
  expect(texts).toContain("Research split");
  expect(texts).toContain("4 tabs");
  expect(texts).toContain("Saved Split Research split");
  await app.press("label:Switch Space");
  await app.waitFor("label:Switch to Research");
  await app.press("label:Switch to Research");
  await app.waitUntil(() => app.texts().join(" | ").includes("Research"), { timeout: 5000 });
  await app.wait(300);
  console.log("RESTART RESEARCH TEXT:", app.texts().join(" | "));
  await app.screenshot("design/screenshots/sidebar-research/23-restart-research.png");
  expect(app.texts()).toContain("2 tabs");
  console.log("RESTART RESTORE PASS");
}, 60000);
