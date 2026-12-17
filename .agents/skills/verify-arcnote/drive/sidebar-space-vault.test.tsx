// Real-host regression proof for Space-scoped Vault switching and deletion.
import { expect, open, test } from "nsh/test";

const SHOTS = "design/screenshots/sidebar-navigation";

type App = Awaited<ReturnType<typeof open>>;

function text(app: App): string {
  return app.texts().join(" | ");
}

async function switchSpace(app: App, name: string) {
  await app.press("label:Switch Space");
  await app.waitFor(`label:Switch to ${name}`);
  await app.press(`label:Switch to ${name}`);
  await app.waitUntil(() => text(app).includes(name), { timeout: 5000 });
  await app.wait(300);
}

async function saveNote(app: App, title: string, body: string) {
  await app.press("label:New note");
  await app.waitFor("label:Note title");
  await app.clear("label:Note title");
  await app.type("label:Note title", title);
  await app.clear("label:Note body");
  await app.type("label:Note body", body);
  await app.press("label:Save note");
  await app.waitUntil(() => text(app).includes("Last Note change"), { timeout: 5000 });
}

test("Space switch clears stale Vault state and deletion preserves the survivor", async () => {
  const app = await open("../../../../App.tsx", { width: 1280, height: 820, colorScheme: "light" });
  await app.waitFor("label:Ask anything", { timeout: 15000 });
  await saveNote(app, "Work note", "# Work note\n\nThis belongs to Work.");
  await app.screenshot(`${SHOTS}/vault-01-work-note.png`);

  await app.press("label:Switch Space");
  await app.waitFor("label:New Space");
  await app.press("label:New Space");
  await app.waitUntil(() => text(app).includes("Space 2"), { timeout: 5000 });
  await app.press("label:Open Sources");
  await app.waitUntil(() => text(app).includes("Sources · 0"), { timeout: 5000 });
  expect(text(app)).not.toContain("cannot read");
  expect(text(app)).not.toContain("No such file");
  await app.screenshot(`${SHOTS}/vault-02-space-2-sources.png`);

  await app.press("id:tab-1");
  await app.waitFor("label:Ask anything");
  await saveNote(app, "Space2 note", "# Space2 note\n\nThis belongs to Space 2.");
  await app.screenshot(`${SHOTS}/vault-03-space-2-note.png`);

  await switchSpace(app, "Work");
  expect(text(app)).toContain("Work note");
  await app.press("label:Switch Space");
  await app.waitFor("label:Delete Work");
  await app.press("label:Delete Work");
  await app.waitUntil(() => text(app).includes("Space 2"), { timeout: 5000 });
  await app.wait(400);

  await app.press("id:tab-0");
  await app.waitFor("label:Library Note Space2 note");
  expect(text(app)).toContain("Space2 note");
  expect(text(app)).not.toContain("Work note");
  await app.press("label:Library Note Space2 note");
  await app.waitFor("label:Note body");
  expect(text(app)).toContain("This belongs to Space 2.");
  expect(text(app)).not.toContain("cannot read");
  await app.screenshot(`${SHOTS}/vault-04-survivor-note.png`);
  console.log("SPACE VAULT REGRESSION PASS");
}, 120000);
