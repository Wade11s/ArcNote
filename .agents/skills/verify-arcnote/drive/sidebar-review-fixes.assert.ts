// File proof for sidebar-review-fixes.test.tsx, run by drive.sh on the copied evidence: the first
// Note keeps its edited content, the second Note keeps its fresh draft, and the two Note Tabs have
// distinct targets in browser-state.json.
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const evidence = process.argv[2];
if (!evidence) throw new Error("Usage: bun run sidebar-review-fixes.assert.ts <evidence directory>");

const kept = "Kept by the first Note Tab.";
const notesDir = join(evidence, "vault", "notes");

const first = await readFile(join(notesDir, "new-note.md"), "utf8");
if (!first.includes('title: "Field notes"') || !first.includes("# Field notes") || !first.includes(kept)) {
  throw new Error(`vault/notes/new-note.md does not keep the first Note: ${JSON.stringify(first)}`);
}

const second = await readFile(join(notesDir, "new-note-2.md"), "utf8");
if (!second.includes('title: "New note"') || !second.includes("# New note")) {
  throw new Error(`vault/notes/new-note-2.md does not hold the fresh Note: ${JSON.stringify(second)}`);
}
if (second.includes("Field notes") || second.includes(kept)) {
  throw new Error(`vault/notes/new-note-2.md contains the first Note's draft: ${JSON.stringify(second)}`);
}

const state = JSON.parse(await readFile(join(evidence, "browser-state.json"), "utf8"));
const space = state.spaces.find((candidate: { id: string }) => candidate.id === state.activeSpaceId);
const targets = space.tabs.filter((tab: { content: { kind: string } }) => tab.content.kind === "note").map((tab: { content: { notePath: string } }) => tab.content.notePath);
if (targets.length !== 2 || new Set(targets).size !== 2) {
  throw new Error(`Expected two Note Tabs with distinct targets, found ${JSON.stringify(targets)}`);
}

console.log(`sidebar-review-fixes evidence: new-note.md keeps ${JSON.stringify(kept)}, new-note-2.md keeps the fresh draft, and the Note Tabs target ${targets.join(" and ")}`);
