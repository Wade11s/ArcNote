// Wiki operations: ingest a Source, answer a question with citations, file an answer, run Lint,
// edit a Note. LLM output is validated before it reaches the Vault: every write path is checked
// by the Rust allowlist, every citation is resolved against the Vault.
import { signal } from "nsh";
import { Vault, type FileWrite, type LintItem, type Source, type WikiPage } from "arcnote-core";
import { Prompts, type ContextPageIn } from "arcnote-llm";

import { addChatMessage, addContextChip, space, removeContextChip } from "../app/store";
import { newId, type ChatCitation, type ChatMessage, type ContextChip } from "../app/model";
import { completeJson, complete } from "../llm/settings";
import { parseCitations as parseCitationList, resolveCitation } from "./citations";
import {
  activeNotePath,
  applyWrites,
  lastOperation,
  loadNote,
  refreshVault,
  savePage,
  sources,
  vaultError,
  vaultRoot,
  vaultTree,
  wikiPages,
} from "./vaultStore";

export interface IngestPlan {
  source: Source;
  summary: string;
  writes: FileWrite[];
  index: string;
  log: string;
  pages: string[];
}

export const pendingIngest = signal<IngestPlan | null>(null);
export const operationBusy = signal(false);
export const operationError = signal("");
export const llmCitations = signal<ChatCitation[]>([]);
export const filedAnswer = signal("");

const MAX_CONTEXT_CHARS = 6000;

function clip(text: string, limit = MAX_CONTEXT_CHARS): string {
  if (text.length <= limit) return text;
  return text.slice(0, limit) + "\n…(trimmed)";
}

export function schemaText(): string {
  const root = vaultRoot();
  if (!root) return "";
  try {
    return Vault.read(root, "AGENTS.md");
  } catch {
    return "";
  }
}

export function readSourceBody(source: Source): string {
  const root = vaultRoot();
  if (!root) return "";
  try {
    const text = Vault.read(root, source.markdownPath);
    const marker = text.indexOf("\n---\n");
    const body = marker >= 0 ? text.slice(marker + 5) : text;
    return body.trim();
  } catch {
    return "";
  }
}

function relatedPages(source: Source, limit = 4): ContextPageIn[] {
  const root = vaultRoot();
  if (!root) return [];
  const words = (source.title + " " + source.url).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  const paths = new Set<string>();
  for (const w of words) {
    for (const hit of Vault.search(root, w, limit)) {
      if (hit.path.startsWith("wiki/") || hit.path.startsWith("notes/")) paths.add(hit.path);
    }
  }
  const out: ContextPageIn[] = [];
  for (const path of Array.from(paths).slice(0, limit)) {
    try {
      const page = Vault.page(root, path);
      out.push({ path: page.path, title: page.title, body: clip(page.body, 2000) });
    } catch {
      // skip unreadable page
    }
  }
  return out;
}

/** Asks the LLM for an ingest plan for one Source; nothing is written yet. */
export async function planIngest(source: Source): Promise<IngestPlan | null> {
  operationError.set("");
  operationBusy.set(true);
  try {
    const root = vaultRoot();
    if (!root) throw new Error("The Vault is not open");
    const body = readSourceBody(source);
    if (!body.trim()) throw new Error("The captured Source has no text");
    const pair = Prompts.ingest(schemaText(), Vault.readIndex(root), relatedPages(source), source.id, source.title, source.url, clip(body, 8000));
    const raw = (await completeJson(pair.system, pair.prompt)) as {
      summary?: string;
      writes?: Array<{ path?: string; kind?: string; content?: string; patch?: string }>;
      index?: string;
      log?: string;
    };
    const byPath = new Map<string, FileWrite>();
    for (const w of raw.writes ?? []) {
      if (!w || typeof w.path !== "string") continue;
      byPath.set(w.path, { path: w.path, kind: w.kind === "patch" ? "patch" : "write", content: w.content ?? "", patch: w.patch ?? "" });
    }
    if (typeof raw.index === "string" && raw.index.trim() && raw.index.trim() !== Vault.readIndex(root).trim()) {
      byPath.set("index.md", { path: "index.md", kind: "write", content: raw.index, patch: "" });
    }
    const writes = Array.from(byPath.values());
    const plan: IngestPlan = {
      source,
      summary: raw.summary ?? "Ingested",
      writes,
      index: raw.index ?? "",
      log: typeof raw.log === "string" && raw.log.trim() ? raw.log.trim() : `ingest | ${source.title}`,
      pages: writes.map((w) => w.path),
    };
    pendingIngest.set(plan);
    operationError.set("");
    return plan;
  } catch (e) {
    operationError.set(String(e).replace(/^Error:\s*/, ""));
    return null;
  } finally {
    operationBusy.set(false);
  }
}

/** Applies the pending ingest plan: writes, log, commit, source status. */
export function confirmIngest(): boolean {
  const plan = pendingIngest();
  if (!plan) return false;
  const root = vaultRoot();
  if (!root) return false;
  operationError.set("");
  const logLine = `## [${new Date().toISOString().slice(0, 10)}] ${plan.log}`;
  const writes = plan.writes;
  if (writes.length === 0) {
    operationError.set("The plan has no writes");
    return false;
  }
  const result = applyWrites(writes, `ingest: ${plan.source.title}`, logLine, "other");
  if (!result) return false;
  pendingIngest.set(null);
  operationError.set("");
  refreshVault();
  return true;
}

export function cancelIngest() {
  pendingIngest.set(null);
}

/** Resolves one citation against the Vault. */
export function verifyCitation(citation: ChatCitation): ChatCitation {
  const root = vaultRoot();
  if (!root) return { ...citation, verified: false };
  try {
    if (citation.kind === "wiki") {
      const path = citation.target.startsWith("wiki/") || citation.target.startsWith("notes/") ? citation.target : `wiki/${citation.target}`;
      Vault.page(root, path.endsWith(".md") ? path : `${path}.md`);
      return { ...citation, verified: true };
    }
    if (citation.kind === "source") {
      const ok = sources().some((s) => s.id === citation.target);
      return { ...citation, verified: ok };
    }
    return { ...citation, verified: /^https?:\/\//i.test(citation.target) };
  } catch {
    return { ...citation, verified: false };
  }
}

function parseCitations(value: unknown): ChatCitation[] {
  if (!Array.isArray(value)) return [];
  const out: ChatCitation[] = [];
  for (const c of value) {
    if (!c || typeof c !== "object") continue;
    const item = c as { kind?: string; target?: string };
    if (!item.target) continue;
    const kind = item.kind === "source" || item.kind === "web" ? item.kind : "wiki";
    out.push({ kind, target: item.target });
  }
  return out;
}

function contextPages(chips: ContextChip[]): ContextPageIn[] {
  const root = vaultRoot();
  const out: ContextPageIn[] = [];
  if (!root) return out;
  for (const chip of chips) {
    if (chip.kind === "wiki" || chip.kind === "note") {
      try {
        const page = Vault.page(root, chip.target);
        out.push({ path: page.path, title: page.title, body: clip(page.body) });
      } catch {
        // skip
      }
    } else if (chip.kind === "source") {
      const source = sources().find((s) => s.id === chip.target || s.markdownPath === chip.target);
      if (source) out.push({ path: source.markdownPath, title: source.title, body: clip(readSourceBody(source)) });
    }
  }
  return out;
}

export interface QueryResult {
  answer: string;
  citations: ChatCitation[];
}

/** Adds the user's message before any capture or model wait begins. */
export function addUserChatMessage(question: string): ChatMessage {
  const message: ChatMessage = {
    id: newId("msg"),
    role: "user",
    content: question,
    citations: [],
    contextChips: space().contextChips,
    createdAt: new Date().toISOString(),
  };
  addChatMessage(message);
  return message;
}

/** Answers a question from the Wiki context, validating every citation. */
export async function askWiki(question: string, webText = "", userAlreadyAdded = false): Promise<QueryResult | null> {
  operationError.set("");
  operationBusy.set(true);
  try {
    const root = vaultRoot();
    if (!root) throw new Error("The Vault is not open");
    const sp = space();
    const chips = sp.contextChips;
    const pages = contextPages(chips);
    const pair = Prompts.query(schemaText(), Vault.readIndex(root), pages, clip(webText, 4000), question);
    if (!userAlreadyAdded) addUserChatMessage(question);
    const raw = (await completeJson(pair.system, pair.prompt)) as { answer?: string; citations?: unknown };
    const answer = typeof raw.answer === "string" ? raw.answer.trim() : "";
    if (!answer) throw new Error("The model returned no answer");
    const citations = parseCitations(raw.citations).map(verifyCitation);
    const assistant: ChatMessage = {
      id: newId("msg"),
      role: "assistant",
      content: answer,
      citations,
      contextChips: chips,
      createdAt: new Date().toISOString(),
    };
    addChatMessage(assistant);
    llmCitations.set(citations);
    operationError.set("");
    return { answer, citations };
  } catch (e) {
    operationError.set(String(e).replace(/^Error:\s*/, ""));
    return null;
  } finally {
    operationBusy.set(false);
  }
}

/** Files a Chat answer as a Wiki page and commits it. */
export async function fileAnswer(question: string, answer: string): Promise<string | null> {
  operationError.set("");
  operationBusy.set(true);
  try {
    const root = vaultRoot();
    if (!root) throw new Error("The Vault is not open");
    const pair = Prompts.fileAnswer(Vault.readIndex(root), answer, question);
    const raw = (await completeJson(pair.system, pair.prompt)) as {
      title?: string;
      path?: string;
      content?: string;
      index?: string;
      log?: string;
    };
    if (!raw.path || !raw.content) throw new Error("The model returned no page");
    const writes: FileWrite[] = [{ path: raw.path, kind: "write", content: raw.content, patch: "" }];
    if (typeof raw.index === "string" && raw.index.trim()) {
      writes.push({ path: "index.md", kind: "write", content: raw.index, patch: "" });
    }
    const logLine = `## [${new Date().toISOString().slice(0, 10)}] ${raw.log?.trim() || `query | ${raw.title ?? raw.path}`}`;
    const result = applyWrites(writes, `file answer: ${raw.title ?? raw.path}`, logLine, "other");
    if (!result) return null;
    operationError.set("");
    filedAnswer.set(raw.path);
    return raw.path;
  } catch (e) {
    operationError.set(String(e).replace(/^Error:\s*/, ""));
    return null;
  } finally {
    operationBusy.set(false);
  }
}

export interface LlmLintFix {
  item: LintItem;
  write: FileWrite | null;
}

export const llmLintFixes = signal<LlmLintFix[]>([]);

/** Runs the LLM Lint pass over the Wiki pages and collects items with optional fixes. */
export async function runLlmLint(): Promise<number> {
  operationError.set("");
  operationBusy.set(true);
  try {
    const root = vaultRoot();
    if (!root) throw new Error("The Vault is not open");
    const pages: ContextPageIn[] = vaultTree().wiki.slice(0, 12).map((p) => {
      try {
        const page = Vault.page(root, p.path);
        return { path: page.path, title: page.title, body: clip(page.body, 2500) };
      } catch {
        return { path: p.path, title: p.title, body: "" };
      }
    }).filter((p) => p.body);
    if (pages.length === 0) throw new Error("The Wiki has no pages to lint");
    const pair = Prompts.lint(schemaText(), pages);
    const raw = (await completeJson(pair.system, pair.prompt)) as {
      items?: Array<{ severity?: string; kind?: string; pages?: string[]; evidence?: string; suggestedFix?: string; write?: { path?: string; kind?: string; patch?: string; content?: string } | null }>;
    };
    const fixes: LlmLintFix[] = [];
    (raw.items ?? []).forEach((item, index) => {
      if (!item) return;
      const lint: LintItem = {
        id: `llm-lint-${index + 1}`,
        severity: item.severity === "warning" ? "warning" : "info",
        kind: item.kind ?? "contradiction",
        pages: Array.isArray(item.pages) ? item.pages.filter((p) => typeof p === "string") : [],
        evidence: item.evidence ?? "",
        suggestedFix: item.suggestedFix ?? "",
      };
      const write = item.write && typeof item.write.path === "string"
        ? { path: item.write.path, kind: item.write.kind === "patch" ? "patch" : "write", content: item.write.content ?? "", patch: item.write.patch ?? "" }
        : null;
      fixes.push({ item: lint, write });
    });
    llmLintFixes.set(fixes);
    operationError.set("");
    return fixes.length;
  } catch (e) {
    operationError.set(String(e).replace(/^Error:\s*/, ""));
    return 0;
  } finally {
    operationBusy.set(false);
  }
}

/** Applies one Lint fix (LLM write or a deterministic repair). */
export function applyLintFix(fix: LlmLintFix): boolean {
  if (fix.write) {
    const result = applyWrites([fix.write], `lint fix: ${fix.item.kind}`, `## [${new Date().toISOString().slice(0, 10)}] lint | ${fix.item.kind}: ${fix.item.suggestedFix}`, "wiki");
    if (!result) return false;
    llmLintFixes.update((list) => list.filter((f) => f.item.id !== fix.item.id));
    return true;
  }
  return applyDeterministicFix(fix.item);
}

/** Whether a deterministic one-click fix exists for this Lint item. */
export function canAutoFix(item: LintItem): boolean {
  if (item.kind === "missing-page" || item.kind === "missing-link" || item.kind === "stale") return true;
  if (item.kind === "orphan") return wikiPages().some((p) => p.path !== item.pages[0]);
  if (item.kind === "gap") return sources().length > 0;
  return false;
}

/** Deterministic one-click fixes for the built-in Lint kinds. Every fix leaves a commit. */
export function applyDeterministicFix(item: LintItem): boolean {
  const root = vaultRoot();
  if (!root) return false;
  try {
    if (item.kind === "missing-page") {
      const match = item.evidence.match(/\[\[([^\]]+)\]\]/);
      const title = match ? match[1] : "Page";
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "page";
      const origin = item.pages[0] ?? "";
      let originTitle = "";
      try {
        originTitle = origin ? Vault.page(root, origin).title : "";
      } catch {
        originTitle = "";
      }
      const backlink = originTitle ? ` Links: [[${originTitle}]].` : "";
      const page = Vault.writePage(root, `wiki/${slug}.md`, title, `# ${title}\n\nCreated from a Lint fix.${backlink}\n`, "llm");
      Vault.commit(root, `lint fix: create ${page.path}`);
      refreshVault();
      return true;
    }
    if (item.kind === "missing-link") {
      const target = item.pages[1];
      if (!target) return false;
      const source = item.pages[0];
      const page = Vault.page(root, source);
      const targetPage = Vault.page(root, target);
      const title = targetPage.title;
      const idx = page.body.toLowerCase().indexOf(title.toLowerCase());
      if (idx < 0) return false;
      const patched = page.body.slice(0, idx) + `[[${title}]]` + page.body.slice(idx + title.length);
      Vault.writePage(root, source, page.title, patched, "llm");
      Vault.commit(root, `lint fix: link ${title}`);
      refreshVault();
      return true;
    }
    if (item.kind === "orphan") {
      const pagePath = item.pages[0];
      if (!pagePath) return false;
      const page = Vault.page(root, pagePath);
      const others = wikiPages().filter((p) => p.path !== pagePath);
      const anchor = others.find((p) => p.path !== "wiki/index.md") ?? others[0];
      if (!anchor) return false;
      const host = Vault.page(root, anchor.path);
      const link = `[[${page.title}]]`;
      if (host.body.includes(link)) {
        Vault.writePage(root, pagePath, page.title, page.body.trimEnd() + `\n\nSee also [[${host.title}]].\n`, "llm");
        Vault.commit(root, `lint fix: link ${page.title} from ${host.path}`);
      } else {
        Vault.writePage(root, anchor.path, host.title, host.body.trimEnd() + `\n\nSee also ${link}.\n`, "llm");
        Vault.commit(root, `lint fix: link ${page.title} from ${anchor.path}`);
      }
      refreshVault();
      return true;
    }
    if (item.kind === "gap") {
      const pagePath = item.pages[0];
      if (!pagePath) return false;
      const newest = sources()[0];
      if (!newest) return false;
      const page = Vault.page(root, pagePath);
      const body = page.body.includes(`[src:${newest.id}]`) ? page.body : page.body.trimEnd() + `\n\nSource: [src:${newest.id}]\n`;
      Vault.writePage(root, pagePath, page.title, body, "llm");
      Vault.setField(root, pagePath, "sources", JSON.stringify([newest.id]), "llm");
      Vault.commit(root, `lint fix: cite a source in ${page.title}`);
      refreshVault();
      return true;
    }
    if (item.kind === "stale") {
      const pagePath = item.pages[0];
      if (!pagePath) return false;
      const page = Vault.page(root, pagePath);
      Vault.setField(root, pagePath, "status", JSON.stringify("current"), "llm");
      Vault.commit(root, `lint fix: refresh ${page.title}`);
      refreshVault();
      return true;
    }
    return false;
  } catch (e) {
    vaultError.set(String(e).replace(/^Error:\s*/, ""));
    return false;
  }
}

/** Appends a chip for the active Wiki page, Note or Source. */
export function addChip(chip: ContextChip) {
  addContextChip(chip);
}

export { removeContextChip, lastOperation };

export interface NoteEditProposal {
  path: string;
  before: string;
  after: string;
  patch: string;
  summary: string;
}

export const pendingNoteEdit = signal<NoteEditProposal | null>(null);

/** Asks the LLM for a patch against the active Note; nothing is written until applyNoteEdit. */
export async function proposeNoteEdit(instruction: string): Promise<NoteEditProposal | null> {
  operationError.set("");
  const path = activeNotePath();
  const root = vaultRoot();
  if (!path || !root) {
    operationError.set("Open a Note first");
    return null;
  }
  operationBusy.set(true);
  try {
    const current = Vault.read(root, path);
    const pair = Prompts.noteEdit(path, current, instruction);
    const raw = (await completeJson(pair.system, pair.prompt)) as { patch?: string; summary?: string };
    if (!raw.patch || !raw.patch.includes(">>>")) throw new Error("The model returned no patch");
    const [oldText, newText] = raw.patch.split(">>>");
    const oldTrim = oldText.trim();
    if (!oldTrim || !current.includes(oldTrim)) throw new Error("The patch does not match the note");
    const after = current.replace(oldTrim, newText.trim());
    const proposal: NoteEditProposal = { path, before: current, after, patch: raw.patch, summary: raw.summary ?? "Note edit" };
    pendingNoteEdit.set(proposal);
    return proposal;
  } catch (e) {
    operationError.set(String(e).replace(/^Error:\s*/, ""));
    return null;
  } finally {
    operationBusy.set(false);
  }
}

/** Applies the pending Note edit and commits it; returns the new commit sha. */
export function applyNoteEdit(): boolean {
  const proposal = pendingNoteEdit();
  if (!proposal) return false;
  const root = vaultRoot();
  if (!root) return false;
  try {
    Vault.writePage(root, proposal.path, "", proposal.after.replace(/^---[\s\S]*?---\n\n?/, ""), "user");
    const sha = Vault.commit(root, `note edit: ${proposal.summary}`);
    lastOperation.set({ message: `note edit: ${proposal.summary}`, commit: sha, kind: "note" });
    pendingNoteEdit.set(null);
    loadNote(proposal.path);
    refreshVault();
    return true;
  } catch (e) {
    operationError.set(String(e).replace(/^Error:\s*/, ""));
    return false;
  }
}

export function cancelNoteEdit() {
  pendingNoteEdit.set(null);
}

/** Appends a Chat answer to the active Note as a pending patch with undo. */
export function insertIntoNote(text: string): boolean {
  const path = activeNotePath();
  const root = vaultRoot();
  if (!path || !root) {
    operationError.set("Open a Note first");
    return false;
  }
  try {
    const before = Vault.read(root, path);
    const addition = "\n\n## From Chat\n\n" + text.trim() + "\n";
    const proposal: NoteEditProposal = {
      path,
      before,
      after: before.trimEnd() + addition,
      patch: "(append) >>> " + addition.trim(),
      summary: "Insert chat answer",
    };
    pendingNoteEdit.set(proposal);
    return true;
  } catch (e) {
    operationError.set(String(e).replace(/^Error:\s*/, ""));
    return false;
  }
}

export function undoLastOperation(sha: string | null): boolean {
  if (!sha) return false;
  const root = vaultRoot();
  if (!root) return false;
  try {
    Vault.rollback(root, sha);
    lastOperation.set(null);
    refreshVault();
    return true;
  } catch (e) {
    operationError.set(String(e).replace(/^Error:\s*/, ""));
    return false;
  }
}
