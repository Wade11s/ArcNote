import { domainOf, type ChatCitation, type ChatMessage } from "../app/model";
import { markdownWithoutCitations, sourceFileLabel } from "../wiki/pane-format";

/** Removes serialized citation markers from the Markdown shown to the reader. */
export function withoutCitationMarkers(content: string): string {
  return markdownWithoutCitations(content);
}

export function citationLabel(citation: ChatCitation, sourceList: Array<{ id: string; title: string }>): string {
  if (citation.kind === "source") {
    return sourceList.find((source) => source.id === citation.target)?.title ?? "Unavailable source";
  }
  if (citation.kind === "web") return domainOf(citation.target);
  return sourceFileLabel(citation.target).replace(/-/g, " ");
}

export function latestAssistantIndex(messages: ChatMessage[]): number {
  for (let index = messages.length - 1; index >= 0; index--) {
    if (messages[index].role === "assistant") return index;
  }
  return -1;
}

export function questionBefore(messages: ChatMessage[], assistantIndex: number): string {
  for (let index = assistantIndex - 1; index >= 0; index--) {
    if (messages[index].role === "user") return messages[index].content;
  }
  return "Question";
}

export function threadCountLabel(count: number): string {
  return `${count} ${count === 1 ? "thread" : "threads"}`;
}
