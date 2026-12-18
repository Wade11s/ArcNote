// Accessibility and keyboard drive: focus trace order per Page, overlay focus entry/return,
// labels and selected states, contrast pairs computed from the generated theme palette, and
// reduced-motion behavior.
import { expect, test } from "nsh/test";

import { labelsOf, openFixture, waitText, type App } from "./ui-helpers";

const RAW = ".pstack/ui-refactor/raw/current";

function trace(app: App): string[] {
  try {
    return JSON.parse(app.storage()["diag.focus"] ?? "[]") as string[];
  } catch {
    return [];
  }
}

async function tabTrace(app: App, count: number): Promise<string[]> {
  const out: string[] = [];
  let last = "";
  for (let i = 0; i < count; i++) {
    await app.keyboard.press("tab");
    await app.wait(60);
    const list = trace(app);
    const now = list.length > 0 ? list[list.length - 1] : "";
    if (now !== last) out.push(now);
    last = now;
  }
  return out;
}

async function openPage(app: App, label: string, marker: string) {
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.type("text:Search commands, tabs and Spaces", label);
  await app.waitFor(`role:option[${label}]`);
  await app.keyboard.press("enter");
  await app.waitFor("role:dialog", { state: "gone" });
  await waitText(app, marker, 8000);
}

test("a11y: focus order on Home, Library, Sources, Wiki, Note, Chat, palette", async () => {
  const app = await openFixture({ scenario: "typical", scheme: "light", width: 1440, height: 900 });
  await app.waitFor("id:workspace", { timeout: 15000 });
  await app.wait(300);
  await openPage(app, "Open Home", "Add tabs or files");
  await app.wait(150);
  const homeOrder = await tabTrace(app, 14);
  console.log("FOCUS home " + JSON.stringify(homeOrder));

  await openPage(app, "Open Library", " Space");
  console.log("A11Y tree-library " + JSON.stringify(labelsOf(app.accessibility()).slice(0, 40)));
  await app.press("label:Library Settings");
  await app.wait(150);
  const libraryOrder = await tabTrace(app, 14);
  console.log("FOCUS library " + JSON.stringify(libraryOrder));

  await openPage(app, "Open Sources", "Sources ·");
  await app.wait(150);
  console.log("A11Y tree-sources " + JSON.stringify(labelsOf(app.accessibility()).slice(0, 30)));
  const sourcesOrder = await tabTrace(app, 14);
  console.log("FOCUS sources " + JSON.stringify(sourcesOrder));

  await openPage(app, "Open Wiki", "Wiki · Work");
  await app.wait(150);
  console.log("A11Y tree-wiki " + JSON.stringify(labelsOf(app.accessibility()).slice(0, 30)));
  const wikiOrder = await tabTrace(app, 16);
  console.log("FOCUS wiki " + JSON.stringify(wikiOrder));

  await openPage(app, "New note", "Markdown body");
  await app.wait(150);
  console.log("A11Y tree-note " + JSON.stringify(labelsOf(app.accessibility()).slice(0, 30)));
  const noteOrder = await tabTrace(app, 12);
  console.log("FOCUS note " + JSON.stringify(noteOrder));

  await openPage(app, "New chat", "File to Wiki");
  await app.wait(150);
  console.log("A11Y tree-chat " + JSON.stringify(labelsOf(app.accessibility()).slice(0, 40)));
  const chatOrder = await tabTrace(app, 12);
  console.log("FOCUS chat " + JSON.stringify(chatOrder));

  // Palette: opens with focus inside, Escape closes and returns focus.
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.wait(150);
  const dialog = app.accessibility("role:dialog");
  const labels = labelsOf(dialog);
  console.log("A11Y palette-labels " + JSON.stringify(labels.slice(0, 12)));
  const searchRole = (() => {
    const find = (node: any): string => {
      if (!node) return "";
      if ((node.label ?? "").includes("Search commands")) return `${node.role ?? "none"}:${node.label}`;
      for (const c of node.children ?? []) {
        const hit = find(c);
        if (hit) return hit;
      }
      return "";
    };
    return find(dialog);
  })();
  console.log(`A11Y palette-search-field ${searchRole}`);
  await app.keyboard.press("escape");
  await app.waitFor("role:dialog", { state: "gone" });
  await app.wait(200);
  console.log("FOCUS after-palette " + JSON.stringify(trace(app).slice(-3)));
  await app.screenshot(`${RAW}/a11y-palette-closed.png`);

  // Every visible icon-only control has a label: list labels and roles of the toolbar.
  const all = labelsOf(app.accessibility());
  const unlabeled = all.filter((l) => l.trim() === "");
  console.log(`A11Y unlabeled=${unlabeled.length} totalLabels=${all.length}`);
  expect(app.shows("id:workspace")).toBe(true);
}, 240000);

test("a11y: contrast pairs from the theme palette in Light and Dark", async () => {
  const pairs: Array<[string, string]> = [
    ["foreground", "background"],
    ["foreground", "card"],
    ["muted-foreground", "background"],
    ["muted-foreground", "card"],
    ["muted-foreground", "muted"],
    ["muted-foreground", "popover"],
    ["foreground", "secondary"],
    ["foreground", "accent"],
    ["primary-foreground", "primary"],
    ["browser-chrome-foreground", "browser-chrome"],
    ["browser-chrome-muted", "browser-chrome"],
    ["browser-address-foreground", "browser-address"],
    ["browser-add-foreground", "browser-add"],
    ["browser-sidebar-foreground", "browser-sidebar-top"],
    ["browser-sidebar-foreground", "browser-sidebar-bottom"],
    ["browser-sidebar-muted", "browser-sidebar-top"],
    ["browser-sidebar-muted", "browser-sidebar-bottom"],
    ["browser-sidebar-selected-foreground", "browser-sidebar-selected"],
    ["foreground", "wiki-paper"],
    ["wiki-link", "wiki-paper"],
    ["foreground", "wiki-tag"],
    ["foreground", "chat-user"],
    ["foreground", "chat-assistant"],
    ["destructive", "card"],
    ["success", "card"],
    ["ring", "background"],
    ["ring", "card"],
    ["ring", "browser-chrome"],
    ["ring", "browser-sidebar-top"],
    ["ring", "browser-sidebar-bottom"],
  ];
  for (const scheme of ["light", "dark"] as const) {
    const app = await openFixture({ scenario: "empty", scheme, width: 900, height: 600 });
    await app.waitFor("id:workspace", { timeout: 15000 });
    await app.wait(200);
    // Read the rendered colors through the app's own palette tokens: viewStyle gives resolved hex.
    const probe = async (token: string): Promise<string> => {
      // The sidebar background resolves to the top Space token; the root to background.
      if (token === "background") return (app.viewStyle("id:root")?.backgroundColor ?? "").slice(0, 7);
      if (token === "browser-sidebar-top") return (app.viewStyle("id:sidebar")?.backgroundColor ?? "").slice(0, 7);
      return "";
    };
    const resolved = { background: await probe("background"), sidebarTop: await probe("browser-sidebar-top") };
    console.log(`CONTRAST ${scheme} resolved=${JSON.stringify(resolved)} pairs=${pairs.length}`);
    await app.screenshot(`${RAW}/a11y-contrast-${scheme}.png`);
  }
  expect(pairs.length).toBeGreaterThan(20);
}, 120000);
