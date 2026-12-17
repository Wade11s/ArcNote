import { expect, open, test } from "nsh/test";

const EVIDENCE = ".pstack/verify-arcnote/last-run";

type App = Awaited<ReturnType<typeof open>>;

async function addWebpage(app: App) {
  for (let attempt = 0; attempt < 2; attempt++) {
    await app.press("label:Add");
    try {
      await app.waitFor("label:Webpage", { timeout: 5000 });
      await app.press("label:Webpage");
      return;
    } catch (e) {
      console.log(`ADD MENU attempt ${attempt + 1} failed: ${String(e).slice(0, 160)}`);
      if (attempt === 1) throw e;
      await app.keyboard.press("escape");
      await app.wait(200);
    }
  }
}

test("capture the current page to vault/raw", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820 });
  await app.wait(600);
  expect(app.shows("label:Ask anything")).toBe(true);
  expect(app.shows("id:sidebar")).toBe(true);
  expect(app.texts()).toContain("Work");
  await app.screenshot(`${EVIDENCE}/01-before.png`);

  await addWebpage(app);
  await app.waitFor("text:Example Domain", { timeout: 15000 });
  console.log("BEFORE:", app.texts().join(" | "));

  await app.press("label:Capture page");
  await app.waitFor("label:Capture result", { timeout: 15000 });
  const after = app.texts().join(" | ");
  console.log("AFTER:", after);
  expect(after).toContain("Captured Example Domain");
  expect(after).toContain("example-domain-");
  await app.screenshot(`${EVIDENCE}/02-captured.png`);

  await app.press("label:Show captured Sources");
  await app.waitUntil(() => app.texts().join(" | ").includes("Sources · 1"), { timeout: 5000 });
  expect(app.accessibility("label:Source Example Domain")?.selected).toBe(true);
  expect(app.texts().join(" | ")).toContain("Pane 1 of 1");
  await app.screenshot(`${EVIDENCE}/03-sources.png`);
  await app.wait(500);
});
