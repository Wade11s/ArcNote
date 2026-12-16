// Citation parsing and validation. Answers from the LLM are untrusted: every citation is checked
// against the Vault before it renders, and a missing target is marked unverified.
import type { ChatCitation } from "../app/model";

export function parseCitations(value: unknown): ChatCitation[] {
  if (!Array.isArray(value)) return [];
  const out: ChatCitation[] = [];
  for (const c of value) {
    if (!c || typeof c !== "object") continue;
    const item = c as { kind?: string; target?: string };
    if (!item.target || typeof item.target !== "string") continue;
    const kind = item.kind === "source" || item.kind === "web" ? item.kind : "wiki";
    out.push({ kind, target: item.target });
  }
  return out;
}

export interface CitationResolver {
  hasPage(path: string): boolean;
  hasSource(id: string): boolean;
}

/** Resolves one citation: wiki targets must exist as pages, sources by id, web by URL. */
export function resolveCitation(citation: ChatCitation, resolver: CitationResolver): ChatCitation {
  if (citation.kind === "wiki") {
    const raw = citation.target;
    const base = raw.startsWith("wiki/") || raw.startsWith("notes/") ? raw : `wiki/${raw}`;
    const path = base.endsWith(".md") ? base : `${base}.md`;
    return { ...citation, verified: resolver.hasPage(path) || resolver.hasPage(raw) };
  }
  if (citation.kind === "source") {
    return { ...citation, verified: resolver.hasSource(citation.target) };
  }
  return { ...citation, verified: /^https?:\/\//i.test(citation.target) };
}

/** Validates every citation and keeps the unverified ones marked, never dropped. */
export function resolveCitations(citations: ChatCitation[], resolver: CitationResolver): ChatCitation[] {
  return citations.map((c) => resolveCitation(c, resolver));
}
