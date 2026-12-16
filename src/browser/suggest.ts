// The address bar's rules, apart from its views: what a draft offers, and what a draft commits to.
// The views map a row to the action its `id` names.
import { domainOf, searchUrl } from "../app/model";

/** One row of the suggestion list. */
export interface Suggestion {
  /** What choosing it does: `tab:<tab id>`, `url:<address>`, or `search:<query>`. */
  id: string;
  kind: "tab" | "history" | "search";
  label: string;
  detail: string;
  /** The trailing note: what the row is, in the interface's words. */
  note: string;
}

export interface SuggestionInput {
  draft: string;
  tabs: Array<{ id: string; label: string; target: string }>;
  history: Array<{ url: string; title: string }>;
  /** The most rows the list shows. */
  limit?: number;
}

const ROW_LIMIT = 8;
const HISTORY_LIMIT = 6;

/**
 * The rows a draft offers: open tabs first (they are in front of the reader), then history, then
 * one `Search for …` row while the draft has words. A draft that matches nothing is the only one
 * without the search row's alternatives.
 */
export function suggestionRows(input: SuggestionInput): Suggestion[] {
  const q = input.draft.trim().toLowerCase();
  const rows: Suggestion[] = [];
  const seen = new Set<string>();
  const matches = (label: string, detail: string) =>
    !q || label.toLowerCase().includes(q) || detail.toLowerCase().includes(q);

  for (const tab of input.tabs) {
    if (!matches(tab.label, tab.target)) continue;
    if (seen.has(tab.target)) continue;
    seen.add(tab.target);
    rows.push({ id: `tab:${tab.id}`, kind: "tab", label: tab.label, detail: tab.target, note: "Tab" });
  }
  for (const entry of input.history) {
    if (rows.length >= HISTORY_LIMIT) break;
    if (seen.has(entry.url)) continue;
    const label = entry.title || domainOf(entry.url);
    if (!matches(label, entry.url)) continue;
    seen.add(entry.url);
    rows.push({ id: `url:${entry.url}`, kind: "history", label, detail: entry.url, note: "History" });
  }
  const query = input.draft.trim();
  if (query) {
    rows.push({
      id: `search:${query}`,
      kind: "search",
      label: `Search for “${query}”`,
      detail: searchUrl(query),
      note: "",
    });
  }
  return rows.slice(0, input.limit ?? ROW_LIMIT);
}

/** What Enter in the address bar does. */
export type Commit =
  | { kind: "row"; row: Suggestion }
  | { kind: "navigate"; address: string }
  | { kind: "idle" };

/**
 * The draft commits to the row it names (a tab's title or a history entry's address typed out
 * again), to the address it holds, or to nothing while it is blank. The search row is never a
 * commit target: typing its label is not a destination.
 */
export function resolveDraft(draft: string, rows: Suggestion[]): Commit {
  const value = draft.trim();
  if (!value) return { kind: "idle" };
  const row = rows.find((r) => r.kind !== "search" && (r.detail === value || r.label === value));
  if (row) return { kind: "row", row };
  return { kind: "navigate", address: value };
}
