// File proof for sidebar-review-fixes.test.tsx, run by drive.sh on the copied evidence: the first
// Note keeps its edited body in vault/notes/new-note.md, the second Note gets its own file, and
// the two Note Tabs have distinct targets in browser-state.json.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const evidence = process.argv[2];
if (!evidence) throw new Error("Usage: bun run sidebar-review-fixes.assert.ts <evidence directory>");

const kept = "Kept by the first Note Tab.";
const notesDir = join(evidence, "vault", "notes");
const files = (await readdir(notesDir)).filter((file) => file.endsWith(".md")).sort();

const first = await readFile(join(notesDir, "new-note.md"), "utf8");
if (!first.includes(kept)) {
  const title = first.match(/title: "([^"]*)"/)?.[1] ?? "";
  const body = first.slice(first.lastIndexOf("---") + 3).trim();
  throw new Error(`vault/notes/new-note.md was overwritten: title ${JSON.stringify(title)}, body ${JSON.stringify(body)}`);
}

if (files.length !== 2) {
  throw new Error(`Expected two Note files, found ${files.length}: ${files.join(", ")}`);
}
const second = await readFile(join(notesDir, "new-note-2.md"), "utf8");
if (!second.includes("# New note")) {
  throw new Error(`vault/notes/new-note-2.md does not hold the blank Note: ${JSON.stringify(second)}`);
}

const state = JSON.parse(await readFile(join(evidence, "browser-state.json"), "utf8"));
const space = state.spaces.find((candidate: { id: string }) => candidate.id === state.activeSpaceId);
const targets = space.tabs.filter((tab: { content: { kind: string } }) => tab.content.kind === "note").map((tab: { content: { notePath: string } }) => tab.content.notePath);
if (targets.length !== 2 || new Set(targets).size !== 2) {
  throw new Error(`Expected two Note Tabs with distinct targets, found ${JSON.stringify(targets)}`);
}

console.log(`sidebar-review-fixes evidence: vault/notes/${files.join(" and vault/notes/")} exist, new-note.md keeps ${JSON.stringify(kept)}, and the Note Tabs target ${targets.join(" and ")}`);
