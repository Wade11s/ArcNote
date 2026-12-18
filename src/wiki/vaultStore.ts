// The Vault store: the Vault root for the active Space, the parsed tree, and the operations that
// change it. Every Vault write goes through the Rust core (arcnote-core) so the allowlist and Git
// history hold for both the UI and the LLM.
import { computed, signal } from "nsh";
import { Vault, type FileWrite, type GitCommit, type Graph, type LintItem, type PageRef, type Source, type VaultTree, type WikiPage } from "arcnote-core";

import { browserState, captureError, lastCapture, openSourcesTab, setSpaceChangeHandler, space } from "../app/store";
import { capturePageText, pageMarkdown } from "../browser/capture";
import { activePageControls, canCapturePage } from "../browser/status";

export const vaultRoot = signal("");
export const vaultTree = signal<VaultTree>({ wiki: [], notes: [], raw: [] });
export const vaultError = signal("");
export const activeWikiPath = signal<string | null>(null);
export const activeNotePath = signal<string | null>(null);
export const activeWikiPage = signal<WikiPage | null>(null);
export const activeNotePage = signal<WikiPage | null>(null);
export const wikiHistory = signal<GitCommit[]>([]);
export const wikiBacklinks = signal<PageRef[]>([]);
export const wikiGraph = signal<Graph>({ nodes: [], edges: [] });
export const lintItems = signal<LintItem[]>([]);
export const vaultHistory = signal<GitCommit[]>([]);
export type VaultOperationKind = "note" | "wiki" | "other";
export interface LastOperation {
  message: string;
  commit: string | null;
  kind: VaultOperationKind;
}
export const searchQuery = signal("");
export const searchHits = signal<Array<{ path: string; title: string; snippet: string; score: number }>>([]);
export const lastOperation = signal<LastOperation | null>(null);
export const ingestBusy = signal(false);

export function vaultRootFor(spaceId: string, vaultPath: string | undefined, firstSpaceId = spaceId): string {
  const base = process.dataDir ?? "";
  if (!base) return "";
  if (vaultPath) return `${base}/${vaultPath.replace(/^\/+/, "")}`;
  return spaceId === firstSpaceId ? `${base}/vault` : `${base}/vault/${spaceId}`;
}

export function openVault() {
  activeWikiPath.set(null);
  activeNotePath.set(null);
  activeWikiPage.set(null);
  activeNotePage.set(null);
  wikiBacklinks.set([]);
  wikiHistory.set([]);
  vaultError.set("");
  const sp = space();
  const root = vaultRootFor(sp.id, sp.vaultPath, browserState().spaces[0]?.id);
  vaultRoot.set(root);
  if (!root) return;
  let initError = "";
  try {
    Vault.init(root);
  } catch (e) {
    initError = String(e).replace(/^Error:\s*/, "");
  }
  refreshVault();
  if (initError) vaultError.set(initError);
}

setSpaceChangeHandler(() => openVault());

export function refreshVault() {
  const root = vaultRoot();
  if (!root) return;
  try {
    vaultTree.set(Vault.tree(root));
    vaultError.set("");
  } catch (e) {
    vaultError.set(String(e).replace(/^Error:\s*/, ""));
  }
  const page = activeWikiPath();
  if (page) loadWikiPage(page);
  const note = activeNotePath();
  if (note) loadNote(note);
  vaultHistory.set(Vault.history(root, null, 20));
  wikiGraph.set(Vault.graph(root));
  lintItems.set(Vault.lintScan(root));
}

export function loadWikiPage(path: string) {
  const root = vaultRoot();
  if (!root) return;
  activeWikiPath.set(path);
  try {
    activeWikiPage.set(Vault.page(root, path));
    wikiBacklinks.set(Vault.backlinks(root, path));
    wikiHistory.set(Vault.history(root, path, 20));
    vaultError.set("");
  } catch (e) {
    vaultError.set(String(e).replace(/^Error:\s*/, ""));
  }
}

export function loadNote(path: string) {
  const root = vaultRoot();
  if (!root) return;
  activeNotePath.set(path);
  try {
    activeNotePage.set(Vault.page(root, path));
    vaultError.set("");
  } catch (e) {
    vaultError.set(String(e).replace(/^Error:\s*/, ""));
  }
}

export function createPage(kind: "wiki" | "note", title: string, body: string): string | null {
  const root = vaultRoot();
  if (!root) return null;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "page";
  const base = kind === "note" ? `notes/${slug}` : `wiki/${slug}`;
  try {
    const existing = kind === "note" ? Vault.tree(root).notes : Vault.tree(root).wiki;
    const taken = new Set(existing.map((page) => page.path));
    let path = `${base}.md`;
    for (let n = 2; taken.has(path); n++) path = `${base}-${n}.md`;
    Vault.writePage(root, path, title, body, "user");
    Vault.commit(root, `${kind === "note" ? "note" : "page"}: ${title}`);
    refreshVault();
    if (kind === "note") loadNote(path);
    else loadWikiPage(path);
    return path;
  } catch (e) {
    vaultError.set(String(e).replace(/^Error:\s*/, ""));
    return null;
  }
}

export function savePage(path: string, title: string, body: string, kind: VaultOperationKind, actor: "user" | "llm" = "user", tags?: string[]): boolean {
  const root = vaultRoot();
  if (!root) return false;
  try {
    Vault.writePage(root, path, title, body, actor);
    if (tags) Vault.setField(root, path, "tags", JSON.stringify(tags), actor);
    const commit = Vault.commit(root, `edit: ${title || path}`);
    lastOperation.set({ message: `edit: ${title || path}`, commit, kind });
    refreshVault();
    return true;
  } catch (e) {
    vaultError.set(String(e).replace(/^Error:\s*/, ""));
    return false;
  }
}

export function readIndex(): string {
  const root = vaultRoot();
  if (!root) return "";
  try {
    return Vault.readIndex(root);
  } catch {
    return "";
  }
}

export function readVaultFile(path: string): string {
  const root = vaultRoot();
  if (!root) return "";
  try {
    return Vault.read(root, path);
  } catch {
    return "";
  }
}

export function saveIndex(text: string) {
  const root = vaultRoot();
  if (!root) return;
  try {
    Vault.writeIndex(root, text, "user");
    Vault.commit(root, "edit: index.md");
    refreshVault();
  } catch (e) {
    vaultError.set(String(e).replace(/^Error:\s*/, ""));
  }
}

export function appendLog(line: string) {
  const root = vaultRoot();
  if (!root) return;
  try {
    Vault.appendLog(root, line);
    Vault.commit(root, "log: append");
    refreshVault();
  } catch (e) {
    vaultError.set(String(e).replace(/^Error:\s*/, ""));
  }
}

export function rollbackCommit(sha: string) {
  const root = vaultRoot();
  if (!root) return;
  try {
    Vault.rollback(root, sha);
    refreshVault();
    lastOperation.set({ message: "Rolled back a commit", commit: sha, kind: "other" });
  } catch (e) {
    vaultError.set(String(e).replace(/^Error:\s*/, ""));
  }
}

export function showSource(path: string): boolean {
  if (!path) return false;
  openSourcesTab(path);
  lastCapture.set(null);
  captureError.set("");
  return true;
}

/** Captures the active web pane into raw/ with Source metadata. Returns the Source or null. */
export async function captureToVault(selection?: string): Promise<Source | null> {
  if (!canCapturePage(activePageControls())) return null;
  const root = vaultRoot();
  if (!root) {
    captureError.set("The Vault is not open");
    return null;
  }
  const page = await capturePageText();
  if (!page) return null;
  try {
    const source = Vault.capture(root, page.url, page.title, new Date().toISOString(), pageMarkdown(page), selection ?? (page.selection || null));
    lastCapture.set({ path: source.markdownPath, title: source.title });
    refreshVault();
    return source;
  } catch (e) {
    captureError.set(String(e).replace(/^Error:\s*/, ""));
    return null;
  }
}

export function runSearch(query: string) {
  searchQuery.set(query);
  const root = vaultRoot();
  if (!root || !query.trim()) {
    searchHits.set([]);
    return;
  }
  try {
    searchHits.set(Vault.search(root, query, 20));
  } catch {
    searchHits.set([]);
  }
}

export function runLint() {
  const root = vaultRoot();
  if (!root) return;
  try {
    lintItems.set(Vault.lintScan(root));
  } catch (e) {
    vaultError.set(String(e).replace(/^Error:\s*/, ""));
  }
}

export function applyWrites(writes: FileWrite[], message: string, logLine: string, kind: VaultOperationKind) {
  const root = vaultRoot();
  if (!root) return null;
  try {
    const result = Vault.applyWrites(root, writes, message, logLine);
    refreshVault();
    lastOperation.set({ message, commit: result.commit ?? null, kind });
    return result;
  } catch (e) {
    vaultError.set(String(e).replace(/^Error:\s*/, ""));
    return null;
  }
}

export const sources = computed<Source[]>(() => vaultTree().raw);
export const wikiPages = computed<PageRef[]>(() => vaultTree().wiki);
export const notes = computed<PageRef[]>(() => vaultTree().notes);
