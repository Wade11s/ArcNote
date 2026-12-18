// Real macOS proof for the PR #27 review fixes: the Settings page shows the provider saved in the
// Settings dialog, and a second Add > Note opens a fresh draft and keeps the first Note.
// sidebar-review-fixes.assert.ts checks the copied Vault files and browser-state.json.
import { expect, open, test } from "nsh/test";

const EVIDENCE = ".pstack/verify-arcnote/last-run";
const firstBody = "# Field notes\n\nKept by the first Note Tab.";

type App = Awaited<ReturnType<typeof open>>;

function text(app: App): string {
  return app.texts().join(" | ");
}

function editor(app: App) {
  return { title: app.value("label:Note title"), body: app.value("label:Note body") };
}

async function menuItem(app: App, trigger: string, item: string) {
  for (let attempt = 0; attempt < 2; attempt++) {
    await app.press(trigger);
    try {
      await app.waitFor(item, { timeout: 5000 });
      await app.press(item);
      return;
    } catch (e) {
      console.log(`MENU ${trigger} -> ${item}: attempt ${attempt + 1} failed: ${String(e).slice(0, 180)}`);
      if (attempt === 1) throw e;
      await app.keyboard.press("escape");
      await app.wait(200);
    }
  }
}

test("the Settings page shows the provider saved in the Settings dialog", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820 });
  await app.waitFor("label:Ask anything", { timeout: 15000 });
  await app.press("id:tab-0");
  await app.waitFor("label:Library Settings");
  await app.press("label:Library Settings");
  await app.waitFor("label:LLM and Vault settings");
  console.log("SETTINGS BEFORE:", text(app));
  await app.screenshot(`${EVIDENCE}/review-fixes-01-settings-before.png`);

  await app.press("label:LLM and Vault settings");
  await app.waitFor("label:Provider ollama");
  await app.press("label:Provider ollama");
  await app.wait(200);
  await app.press("label:Save settings");
  await app.wait(600);
  console.log("SETTINGS AFTER:", text(app));
  await app.screenshot(`${EVIDENCE}/review-fixes-02-settings-after.png`);
  expect(text(app)).toContain("Provider: ollama");
}, 60000);

test("a second Add > Note opens a fresh draft and keeps the first Note", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820 });
  await app.waitFor("label:Ask anything", { timeout: 15000 });

  await menuItem(app, "label:Add", "label:Add Note");
  await app.waitFor("label:Note title", { timeout: 8000 });
  await app.clear("label:Note title");
  await app.type("label:Note title", "Field notes");
  await app.clear("label:Note body");
  await app.type("label:Note body", firstBody);
  await app.press("label:Save note");
  await app.waitUntil(() => text(app).includes("Last Note change"), { timeout: 8000 });
  console.log("FIRST NOTE SAVED:", text(app));
  await app.screenshot(`${EVIDENCE}/review-fixes-03-first-note.png`);

  await menuItem(app, "label:Add", "label:Add Note");
  await app.wait(300);
  console.log("AFTER SECOND ADD NOTE:", text(app));
  console.log("TAB 2:", JSON.stringify(app.accessibility("id:tab-2")), "TAB 3:", JSON.stringify(app.accessibility("id:tab-3")));
  const secondEditor = editor(app);
  console.log("SECOND NOTE EDITOR:", JSON.stringify(secondEditor));
  await app.screenshot(`${EVIDENCE}/review-fixes-04-second-note.png`);
  expect(app.shows("id:tab-3")).toBe(true);
  expect(app.accessibility("id:tab-3")?.selected).toBe(true);
  expect(text(app)).toContain("Note · New note");
  expect(secondEditor.title).toBe("New note");
  expect(secondEditor.body).toBe("# New note");
  expect(`${secondEditor.title}\n${secondEditor.body}`).not.toContain("Field notes");
  expect(`${secondEditor.title}\n${secondEditor.body}`).not.toContain("Kept by the first Note Tab.");

  await app.press("id:tab-2");
  await app.wait(400);
  console.log("FIRST NOTE REVISITED:", text(app));
  const firstEditor = editor(app);
  console.log("FIRST NOTE EDITOR:", JSON.stringify(firstEditor));
  await app.screenshot(`${EVIDENCE}/review-fixes-05-first-note-revisited.png`);
  expect(text(app)).toContain("Note · Field notes");
  expect(firstEditor.title).toBe("Field notes");
  expect(firstEditor.body).toBe(firstBody);
  await app.wait(600);
}, 120000);
