import { expect, test } from "nsh/test";

import type { VaultOperationKind } from "../wiki/vaultStore";
import { isNoteChange, noteChanged, parseNoteTags } from "./note-pane-utils";

function operation(kind: VaultOperationKind, message: string) {
  return { kind, message, commit: "abc123" };
}

const page = { title: "Trip", body: "Body", tags: ["travel", "ideas"] };

test("Save enables only for an actual Note draft change", () => {
  expect(noteChanged(page, { title: "Trip", body: "Body", tags: "travel, ideas" })).toBe(false);
  expect(noteChanged(page, { title: "Trip plan", body: "Body", tags: "travel, ideas" })).toBe(true);
  expect(noteChanged(page, { title: "Trip", body: "New body", tags: "travel, ideas" })).toBe(true);
  expect(noteChanged(page, { title: "Trip", body: "Body", tags: "travel" })).toBe(true);
  expect(noteChanged(null, { title: "Trip", body: "Body", tags: "travel, ideas" })).toBe(false);
});

test("tag edits normalize whitespace before saving", () => {
  expect(parseNoteTags(" travel, ideas, ,research ")).toEqual(["travel", "ideas", "research"]);
});

test("Note edit offers Undo from the operation kind", () => {
  expect(isNoteChange(operation("note", "note edit: Improve the introduction"))).toBe(true);
  expect(isNoteChange(operation("note", "Insert chat answer"))).toBe(true);
});

test("Wiki edit and filing do not offer Undo in the Note pane", () => {
  expect(isNoteChange(operation("wiki", "edit: Example Domain"))).toBe(false);
  expect(isNoteChange(operation("other", "file answer: Example"))).toBe(false);
  expect(isNoteChange(operation("other", "ingest: Example"))).toBe(false);
  expect(isNoteChange(operation("other", "Rolled back a commit"))).toBe(false);
  expect(isNoteChange(null)).toBe(false);
});
