import { expect, test } from "nsh/test";

import { isNoteChange, noteChanged, parseNoteTags } from "./note-pane-utils";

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

test("Undo accepts Note edits and rejects filing and ingest operations", () => {
  expect(isNoteChange("note edit: Improve the introduction")).toBe(true);
  expect(isNoteChange("Insert chat answer")).toBe(true);
  expect(isNoteChange("file answer: Example")).toBe(false);
  expect(isNoteChange("ingest: Example")).toBe(false);
  expect(isNoteChange("Rolled back a commit")).toBe(false);
});
