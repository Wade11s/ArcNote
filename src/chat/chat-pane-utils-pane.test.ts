import { expect, test } from "nsh/test";
import type { ChatMessage } from "../app/model";

import { citationLabel, latestAssistantIndex, questionBefore, threadCountLabel, withoutCitationMarkers } from "./chat-pane-utils";

const messages: ChatMessage[] = [
  { id: "u1", role: "user", content: "First question", citations: [], contextChips: [], createdAt: "" },
  { id: "a1", role: "assistant", content: "First answer", citations: [], contextChips: [], createdAt: "" },
  { id: "u2", role: "user", content: "Latest question", citations: [], contextChips: [], createdAt: "" },
  { id: "a2", role: "assistant", content: "Latest answer", citations: [], contextChips: [], createdAt: "" },
];

test("answer Markdown removes citations without mangling readable prose", () => {
  expect(withoutCitationMarkers("A claim [wiki:wiki/example-domain.md] with a source [src:88f5abc].")).toBe("A claim  with a source .");
  expect(withoutCitationMarkers("Keep [[ordinary wikilinks]] intact.")).toBe("Keep [[ordinary wikilinks]] intact.");
  expect(withoutCitationMarkers("Source page for [src:id] (https://example.com/).")).toBe("Source page for  (https://example.com/).");
  expect(withoutCitationMarkers("Call init() before reading.")).toBe("Call init() before reading.");
  expect(withoutCitationMarkers("**[wiki:wiki/a.md]** remains")).toBe(" remains");
  expect(withoutCitationMarkers("`[src:<id>]` citations")).toBe(" citations");
});

test("citation labels use page and source names", () => {
  expect(citationLabel({ kind: "wiki", target: "wiki/example-domain.md" }, [])).toBe("example domain");
  expect(citationLabel({ kind: "source", target: "source-1" }, [{ id: "source-1", title: "Example article" }])).toBe("Example article");
  expect(citationLabel({ kind: "source", target: "missing" }, [])).toBe("Unavailable source");
});

test("answer actions use the latest answer and its own question", () => {
  const index = latestAssistantIndex(messages);
  expect(index).toBe(3);
  expect(questionBefore(messages, index)).toBe("Latest question");
  expect(latestAssistantIndex(messages.slice(0, 2))).toBe(1);
});

test("thread counts use singular and plural copy", () => {
  expect(threadCountLabel(0)).toBe("0 threads");
  expect(threadCountLabel(1)).toBe("1 thread");
  expect(threadCountLabel(2)).toBe("2 threads");
});
