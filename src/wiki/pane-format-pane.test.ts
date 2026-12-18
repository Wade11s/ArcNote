import { expect, test } from "nsh/test";

import { humanTime, markdownWithoutCitations, pageLabel, sourceFileLabel, wikiReadableMarkdown } from "./pane-format";

test("source metadata hides directories and keeps a useful file label", () => {
  expect(sourceFileLabel("raw/example-domain-2026-12-16.md")).toBe("example-domain-2026-12-16");
  expect(sourceFileLabel("raw/a-very-long-captured-page-file-name-that-will-not-fit.md", 24)).toBe("a-very-long-captured-pa…");
  expect(pageLabel("wiki/example-domain.md")).toBe("example domain");
});

test("Wiki and Chat Markdown remove only serialized citation constructs", () => {
  expect(markdownWithoutCitations("Summary of [src:88f5abc] — https://example.com/.")).toBe("Summary of  — https://example.com/.");
  expect(markdownWithoutCitations("A claim [wiki:wiki/example.md].")).toBe("A claim .");
  expect(markdownWithoutCitations("A web claim [web:https://example.com/].")).toBe("A web claim .");
  expect(markdownWithoutCitations("The page [[Example Domain]] ([wiki:wiki/example.md])")).toBe("The page [[Example Domain]] ");
  expect(markdownWithoutCitations("Read [src:88f5abc](https://example.com/) next.")).toBe("Read  next.");
});

test("citation cleanup preserves prose and removes empty citation wrappers", () => {
  expect(markdownWithoutCitations("Source page for [src:id] (https://example.com/).")).toBe("Source page for  (https://example.com/).");
  expect(markdownWithoutCitations("Call init() before reading.")).toBe("Call init() before reading.");
  expect(markdownWithoutCitations("**[wiki:wiki/a.md]** remains")).toBe(" remains");
  expect(markdownWithoutCitations("`[src:<id>]` citations")).toBe(" citations");
  expect(markdownWithoutCitations("Use `Call [src:id] init()` unchanged.")).toBe("Use `Call [src:id] init()` unchanged.");
});

test("capture timestamps use human local time", () => {
  const formatted = humanTime("2026-12-16T16:56:16.557Z");
  expect(formatted).toContain("2026");
  expect(formatted).toMatch(/[AP]M$/);
  expect(formatted).not.toContain("T16:56:16.557Z");
  expect(humanTime("not-a-date")).toBe("Unknown time");
});

test("Wiki links become readable Markdown links without changing code spans", () => {
  expect(wikiReadableMarkdown("See [[rendering-pipeline|Rendering Pipeline]] and [[Layout]].")).toBe("See [Rendering Pipeline](<rendering-pipeline>) and [Layout](<Layout>).");
  expect(wikiReadableMarkdown("Keep `[[literal]]` and remove [wiki:wiki/a.md].")).toBe("Keep `[[literal]]` and remove .");
  expect(wikiReadableMarkdown("[[Knowledge Compilation]]")).toBe("[Knowledge Compilation](<Knowledge Compilation>)");
  expect(wikiReadableMarkdown("# Page title\n\nBody", "Page title")).toBe("Body");
});
