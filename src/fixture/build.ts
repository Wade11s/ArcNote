// Deterministic fixture data: BrowserState plus a real Vault per Space, built through the
// existing Rust Vault API. Every `open()` starts with a fresh data directory, so the same
// scenario always produces the same tabs, pages, links, sources, lint items, chats, and history.
import { Vault } from "arcnote-core";

import type { BrowserState, ChatCitation, ChatMessage, ChatThread, ContextChip, HistoryEntry, PageKind, Pane, Space, Split, Tab } from "../app/model";
import { browserState, loaded } from "../app/store";
import { fixture, type FixtureScenario } from "./config";

const DAY = 24 * 3600 * 1000;
const BASE_TIME = Date.parse("2026-12-10T09:00:00.000Z");

interface WikiSpec {
  slug: string;
  title: string;
  type: string;
  tags: string[];
  body: string;
  status?: string;
  sources?: string[];
}

interface NoteSpec {
  slug: string;
  title: string;
  body: string;
  tags?: string[];
}

interface SourceSpec {
  slug: string;
  title: string;
  url: string;
  capturedAt: string;
  body: string;
  selection?: string;
}

interface SpaceSpec {
  id: string;
  name: string;
  accent: string;
  vaultPath: string;
  wiki: WikiSpec[];
  notes: NoteSpec[];
  sources: SourceSpec[];
  threads: Array<{ id: string; title: string; messages: Array<{ role: "user" | "assistant"; content: string; citations?: ChatCitation[] }> }>;
  tabs: Array<{ kind: "web" | "note" | "chat" | "page"; title: string; target: string; page?: string; archived?: boolean }>;
  activeTab: number;
  extraPanes?: Array<{ kind: "web" | "wiki" | "chat" | "note" | "sources" | "lint" | "graph"; target: string }>;
  savedSplits?: Array<{ name: string; panes: number }>;
  history?: number;
}

function msg(id: string, role: "user" | "assistant", content: string, citations: ChatCitation[] = [], at = BASE_TIME): ChatMessage {
  return { id, role, content, citations, contextChips: [], createdAt: new Date(at).toISOString() };
}

function page(spec: WikiSpec, links: string[]): string {
  const lines = [`# ${spec.title}`, "", spec.body.trim()];
  if (links.length > 0) lines.push("", `Related: ${links.map((l) => `[[${l}]]`).join(" ")}`);
  return lines.join("\n") + "\n";
}

function noteDoc(spec: NoteSpec): string {
  return [`# ${spec.title}`, "", spec.body.trim(), ""].join("\n");
}

function sourceBody(spec: SourceSpec): string {
  return `# ${spec.title}\n\nSource: ${spec.url}\n\n${spec.body.trim()}\n`;
}

function writeVault(root: string, spec: SpaceSpec): void {
  Vault.init(root);
  const titles = spec.wiki.map((w) => w.title);
  const sourceIds = new Map<string, string>();
  for (const s of spec.sources) {
    const source = Vault.capture(root, s.url, s.title, s.capturedAt, sourceBody(s), s.selection ?? null);
    sourceIds.set(s.slug, source.id);
  }
  for (let i = 0; i < spec.wiki.length; i++) {
    const w = spec.wiki[i];
    // Link each page to its neighbours so the graph, backlinks, and lint stay deterministic.
    const links = titles.filter((t) => t !== w.title && titles.indexOf(t) >= i - 2 && titles.indexOf(t) <= i + 2).slice(0, 3);
    const path = `wiki/${w.slug}.md`;
    Vault.writePage(root, path, w.title, page(w, links), "user");
    Vault.setField(root, path, "type", JSON.stringify(w.type), "user");
    Vault.setField(root, path, "tags", JSON.stringify(w.tags), "user");
    if ((w.sources ?? []).length > 0) {
      const ids = (w.sources ?? []).map((slug) => {
        const id = sourceIds.get(slug);
        if (!id) throw new Error(`fixture Source slug not found: ${slug}`);
        return id;
      });
      Vault.setField(root, path, "sources", JSON.stringify(ids), "user");
    }
    Vault.setField(root, path, "status", JSON.stringify(w.status ?? "current"), "user");
  }
  for (const n of spec.notes) {
    const path = `notes/${n.slug}.md`;
    Vault.writePage(root, path, n.title, noteDoc(n), "user");
    Vault.setField(root, path, "tags", JSON.stringify(n.tags ?? ["note"]), "user");
  }
  const indexLines = ["# Index", "", ...spec.wiki.map((w) => `- [[${w.title}]] (${w.type})`)];
  Vault.writeIndex(root, indexLines.join("\n") + "\n", "user");
  Vault.commit(root, `fixture: ${spec.name}`);
}

function typicalWorkSources(): SourceSpec[] {
  return [
    { slug: "rendering-pipeline", title: "Rendering Pipeline Notes", url: "https://fixture.local/rendering-pipeline", capturedAt: new Date(BASE_TIME - 1 * DAY).toISOString(), body: "The rendering pipeline runs parse, style, layout, paint, and composite in order. Call init() before reading." },
    { slug: "webkit-notes", title: "WebKit Engine Overview", url: "https://fixture.local/webkit-engine", capturedAt: new Date(BASE_TIME - 2 * DAY).toISOString(), body: "WebKit splits the engine into JavaScriptCore and WebCore. Call init() before reading." },
    { slug: "knowledge-compile", title: "Compiling Notes into a Wiki", url: "https://fixture.local/knowledge-compile", capturedAt: new Date(BASE_TIME - 3 * DAY).toISOString(), body: "A persistent Wiki trades query time for ingest time. Call init() before reading." },
  ];
}

function typicalWorkWiki(sources: SourceSpec[]): WikiSpec[] {
  const ids = sources.map((s) => s.slug);
  return [
    { slug: "rendering-pipeline-notes", title: "Rendering Pipeline Notes", type: "source", tags: ["browser", "rendering"], sources: [ids[0]], body: "Summary of the rendering pipeline source. Call init() before reading. See [[WebKit Engine Overview]] and [[Layout And Paint]]." },
    { slug: "webkit-engine-overview", title: "WebKit Engine Overview", type: "source", tags: ["browser", "webkit"], sources: [ids[1]], body: "WebKit is the macOS browser engine behind ArcNote WebViews. Call init() before reading. See [[Rendering Pipeline Notes]]." },
    { slug: "layout-and-paint", title: "Layout And Paint", type: "concept", tags: ["rendering"], sources: [ids[0]], body: "Layout computes boxes and paint records display lists. Links to [[Rendering Pipeline Notes]] and [[Incremental Reflow]]." },
    { slug: "incremental-reflow", title: "Incremental Reflow", type: "concept", tags: ["rendering", "performance"], sources: [ids[0]], body: "Only dirty subtrees reflow when styles change locally. Mentions Rendering Pipeline Notes without a link." },
    { slug: "compiling-notes-into-a-wiki", title: "Compiling Notes into a Wiki", type: "source", tags: ["wiki"], sources: [ids[2]], body: "Ingest compiles captured pages into linked pages. Call init() before reading. See [[Rendering Pipeline Notes]]." },
    { slug: "knowledge-compilation", title: "Knowledge Compilation", type: "concept", tags: ["wiki", "workflow"], sources: [ids[2]], body: "A persistent Wiki trades query time for ingest time. See [[Compiling Notes into a Wiki]]." },
    { slug: "stale-cache-policy", title: "Stale Cache Policy", type: "concept", tags: ["browser"], status: "stale", body: "Old cache policy kept for comparison. Links to [[Layout And Paint]]. See [[Missing Concept Page]]." },
    { slug: "orphan-field-note", title: "Orphan Field Note", type: "concept", tags: ["orphan"], body: "This page has no links in or out." },
  ];
}

function extremeWiki(prefix: string, count: number, sources: SourceSpec[]): WikiSpec[] {
  const out: WikiSpec[] = [];
  const ids = sources.map((s) => s.slug);
  for (let i = 0; i < count; i++) {
    const cjk = i % 3 === 0 ? "研究与工程笔记" : "";
    const title = i === 0 ? `${prefix} 架构总览 Architecture Overview ${cjk}` : i === 1 ? `${prefix} 超长标题：浏览器渲染管线、知识编译与本地优先工作流的长期维护记录 ${i}` : `${prefix} Concept ${i} ${cjk}`.trim();
    const slug = `${prefix}-${i}`;
    const long = i % 5 === 0;
    const body = long
      ? Array.from({ length: 12 }, (_, k) => `Paragraph ${k + 1} of ${title} covers rendering, ingest, citations, and note editing in detail. Call init() before reading.`).join("\n\n")
      : `Short summary of ${title}. Call init() before reading.`;
    out.push({
      slug,
      title,
      type: i % 4 === 0 ? "concept" : i % 4 === 1 ? "source" : i % 4 === 2 ? "synthesis" : "comparison",
      tags: i % 2 === 0 ? ["fixture", "research", "long-form"] : ["fixture", "cjk", "工作流"],
      sources: ids.length > 0 && i % 2 === 0 ? [ids[i % ids.length]] : [],
      status: i % 9 === 8 ? "stale" : "current",
      body,
    });
  }
  // An orphan and a missing target keep deterministic lint findings present.
  out.push({ slug: `${prefix}-orphan`, title: `${prefix} Orphan 孤立页面`, type: "concept", tags: ["orphan"], body: "No links here." });
  return out;
}

function makeSpace(spec: SpaceSpec): { space: Space; history: HistoryEntry[] } {
  const splitId = `split-${spec.id}`;
  const paneIds = [`pane-${spec.id}-0`, ...(spec.extraPanes ?? []).map((_, i) => `pane-${spec.id}-${i + 1}`)];
  const webTabs = spec.tabs.filter((t) => t.kind === "web");
  const tabs: Tab[] = spec.tabs.map((t, i) => {
    const id = `tab-${spec.id}-${i}`;
    const base = { id, groupId: null, pinned: i === 0 && t.kind === "page" && t.page === "library", splitId, paneId: paneIds[0], archivedAt: t.archived ? new Date(BASE_TIME).toISOString() : undefined };
    if (t.kind === "web") return { ...base, content: { kind: "web", url: t.target, title: t.title, favicon: "" } };
    if (t.kind === "note") return { ...base, content: { kind: "note", notePath: t.target, title: t.title } };
    if (t.kind === "chat") return { ...base, content: { kind: "chat", conversationId: t.target, title: t.title } };
    return { ...base, content: { kind: "page", page: t.page as PageKind, target: t.target, title: t.title } };
  });
  const active = tabs[Math.min(spec.activeTab, tabs.length - 1)];
  const panes: Pane[] = [
    {
      id: paneIds[0],
      kind: active.content.kind === "page" ? "page" : active.content.kind,
      target: active.content.kind === "web" ? active.content.url : active.content.kind === "note" ? active.content.notePath : active.content.kind === "chat" ? active.content.conversationId : `${active.content.page}${active.content.target ? `:${active.content.target}` : ""}`,
      state: { scroll: 0, canGoBack: false, canGoForward: false },
    },
    ...(spec.extraPanes ?? []).map((p, i) => ({
      id: paneIds[i + 1],
      kind: p.kind,
      target: p.target,
      state: { scroll: 0, canGoBack: false, canGoForward: false },
    })),
  ];
  const chatThreads: ChatThread[] = spec.threads.map((t) => ({
    id: t.id,
    title: t.title,
    spaceId: spec.id,
    messages: t.messages.map((m, i) => msg(`${t.id}-m${i}`, m.role, m.content, m.citations ?? [], BASE_TIME + i * 60000)),
    updatedAt: new Date(BASE_TIME + t.messages.length * 60000).toISOString(),
  }));
  const activeChatId = chatThreads[0]?.id ?? null;
  const savedSplits: Split[] = (spec.savedSplits ?? []).map((s, i) => ({
    id: `saved-${spec.id}-${i}`,
    name: s.name,
    theme: i % 2 === 0 ? "chart-4" : null,
    layout: Array.from({ length: s.panes }, () => 1 / s.panes),
    panes: Array.from({ length: s.panes }, (_, k) => ({
      id: `saved-pane-${spec.id}-${i}-${k}`,
      kind: k === 0 ? "web" : "chat",
      target: k === 0 ? `https://fixture.local/${spec.id}-saved` : activeChatId ?? "",
      state: { scroll: 0, canGoBack: false, canGoForward: false },
    })),
  }));
  const contextChips: ContextChip[] = spec.tabs
    .filter((t) => t.kind === "web" && t.target.startsWith("https://fixture.local/"))
    .slice(0, 2)
    .map((t) => ({ kind: "page", target: t.target, label: t.title }));
  const history: HistoryEntry[] = [];
  const historyCount = spec.history ?? 12;
  const webPool = webTabs.length > 0 ? webTabs : [{ title: "Example Domain", target: "https://example.com/" }];
  for (let i = 0; i < historyCount; i++) {
    const w = webPool[i % webPool.length];
    history.push({ url: i < webPool.length ? w.target : `${w.target}${w.target.includes("?") ? "&" : "?"}visit=${i}`, title: i < webPool.length ? w.title : `${w.title} ${Math.floor(i / webPool.length) + 1}`, visitedAt: new Date(BASE_TIME - i * 3600000).toISOString() });
  }
  const space: Space = {
    id: spec.id,
    name: spec.name,
    accent: spec.accent,
    intensity: 0.5,
    vaultPath: spec.vaultPath,
    tabs,
    activeTabId: active.id,
    split: { id: splitId, name: `${spec.name} split`, theme: null, layout: panes.map(() => 1 / panes.length), panes },
    contextChips,
    chat: chatThreads[0]?.messages ?? [],
    chatThreads,
    activeChatId,
    savedSplits,
    tabGroups: [],
  };
  return { space, history };
}

function typicalSpace(): { spaces: Space[]; history: HistoryEntry[]; vaults: Array<{ spaceId: string; vaultPath: string; spec: SpaceSpec }> } {
  const workSources = typicalWorkSources();
  const workWiki = typicalWorkWiki(workSources);
  const workNotes: NoteSpec[] = [
    { slug: "field-notes", title: "Field notes", body: "Open questions about WebKit and the graph.\n\n- Check incremental reflow\n- Read [[Rendering Pipeline Notes]]", tags: ["research"] },
    { slug: "reading-queue", title: "Reading queue", body: "1. Rendering pipeline\n2. Knowledge compilation\n3. WebKit overview", tags: ["queue"] },
    { slug: "architecture-ideas", title: "Architecture ideas", body: "Local-first Wiki with citations and a plain Markdown folder.", tags: ["ideas"] },
    { slug: "meeting-notes", title: "Weekly sync 周会记录", body: "Reviewed the ingest loop and Lint fixes.", tags: ["meeting"] },
  ];
  const researchSources: SourceSpec[] = [
    { slug: "graph-theory", title: "Graph Theory Basics", url: "https://fixture.local/graph-theory", capturedAt: new Date(BASE_TIME - 4 * DAY).toISOString(), body: "Graphs model links between pages. Call init() before reading." },
  ];
  const researchWiki: WikiSpec[] = [
    { slug: "graph-theory-basics", title: "Graph Theory Basics", type: "source", tags: ["graph"], sources: ["graph-theory"], body: "Nodes and edges over Wiki links. Call init() before reading. See [[Backlink Structure]]." },
    { slug: "backlink-structure", title: "Backlink Structure", type: "concept", tags: ["graph"], sources: ["graph-theory"], body: "Backlinks reveal how pages support one another. See [[Graph Theory Basics]]." },
    { slug: "citation-validation", title: "Citation Validation", type: "concept", tags: ["chat"], sources: ["graph-theory"], body: "Citations resolve to existing pages or sources. See [[Graph Theory Basics]]." },
    { slug: "source-provenance", title: "Source Provenance", type: "concept", tags: ["sources"], sources: ["graph-theory"], body: "Raw sources are append-only. See [[Citation Validation]]." },
    { slug: "research-orphan", title: "Research Orphan", type: "concept", tags: ["orphan"], body: "No links." },
  ];
  const researchNotes: NoteSpec[] = [
    { slug: "graph-questions", title: "Graph questions", body: "How should orphans connect?" },
    { slug: "reading-log", title: "Reading log", body: "Read [[Graph Theory Basics]]." },
  ];
  const workSpec: SpaceSpec = {
    id: "space-work",
    name: "Work",
    accent: "chart-1",
    vaultPath: "vault",
    wiki: workWiki,
    notes: workNotes,
    sources: workSources,
    threads: [
      {
        id: "chat-work-1",
        title: "How does the rendering pipeline work?",
        messages: [
          { role: "user", content: "How does the rendering pipeline work?" },
          { role: "assistant", content: "The pipeline runs parse, style, layout, paint, and composite in order. Call init() before reading. [wiki:wiki/rendering-pipeline-notes.md]", citations: [{ kind: "wiki", target: "wiki/rendering-pipeline-notes.md" }] },
        ],
      },
      { id: "chat-work-2", title: "What does WebKit own?", messages: [{ role: "user", content: "What does WebKit own?" }, { role: "assistant", content: "WebKit owns JavaScriptCore and WebCore. [wiki:wiki/webkit-engine-overview.md]", citations: [{ kind: "wiki", target: "wiki/webkit-engine-overview.md" }] }] },
      { id: "chat-work-3", title: "Lint open questions", messages: [{ role: "user", content: "Which pages need links?" }] },
    ],
    tabs: [
      { kind: "page", page: "library", title: "Library", target: "" },
      { kind: "page", page: "home", title: "Home", target: "" },
      { kind: "web", title: "Rendering Pipeline Notes", target: "https://fixture.local/rendering-pipeline" },
      { kind: "web", title: "WebKit Engine Overview", target: "https://fixture.local/webkit-engine" },
      { kind: "note", title: "Field notes", target: "notes/field-notes.md" },
      { kind: "chat", title: "How does the rendering pipeline work?", target: "chat-work-1" },
      { kind: "page", page: "wiki-page", title: "Rendering Pipeline Notes", target: "wiki/rendering-pipeline-notes.md" },
    ],
    activeTab: 2,
    savedSplits: [{ name: "Reading", panes: 2 }],
    history: 12,
  };
  const researchSpec: SpaceSpec = {
    id: "space-research",
    name: "Research",
    accent: "chart-2",
    vaultPath: "vault/space-research",
    wiki: researchWiki,
    notes: researchNotes,
    sources: researchSources,
    threads: [{ id: "chat-research-1", title: "Graph questions", messages: [{ role: "user", content: "What is a backlink?" }, { role: "assistant", content: "A page that links to another. [wiki:wiki/backlink-structure.md]", citations: [{ kind: "wiki", target: "wiki/backlink-structure.md" }] }] }],
    tabs: [
      { kind: "page", page: "library", title: "Library", target: "" },
      { kind: "page", page: "home", title: "Home", target: "" },
      { kind: "web", title: "Graph Theory Basics", target: "https://fixture.local/graph-theory" },
      { kind: "note", title: "Graph questions", target: "notes/graph-questions.md" },
    ],
    activeTab: 1,
    history: 6,
  };
  const first = makeSpace(workSpec);
  const second = makeSpace(researchSpec);
  return { spaces: [first.space, second.space], history: [...first.history, ...second.history], vaults: [{ spaceId: workSpec.id, vaultPath: workSpec.vaultPath, spec: workSpec }, { spaceId: researchSpec.id, vaultPath: researchSpec.vaultPath, spec: researchSpec }] };
}

function extremeSpace(): { spaces: Space[]; history: HistoryEntry[]; vaults: Array<{ spaceId: string; vaultPath: string; spec: SpaceSpec }> } {
  const sources: SourceSpec[] = Array.from({ length: 10 }, (_, i) => ({
    slug: `source-${i}`,
    title: i === 0 ? "超长来源标题：本地优先知识管理与浏览器工作流研究笔记 Long Source Title" : `Captured Source ${i}`,
    url: `https://fixture.local/extreme-source-${i}`,
    capturedAt: new Date(BASE_TIME - (i + 1) * DAY).toISOString(),
    body: `Source body ${i}. Call init() before reading. ` + Array.from({ length: 8 }, (_, k) => `Detail ${k + 1} for source ${i}.`).join(" "),
  }));
  const wiki = extremeWiki("Extreme", 36, sources);
  const notes: NoteSpec[] = Array.from({ length: 10 }, (_, i) => ({
    slug: `extreme-note-${i}`,
    title: i === 0 ? "超长笔记标题：浏览器渲染管线、知识编译、引用校验与本地优先工作流的持续记录 Long Note Title" : `Extreme Note ${i}`,
    body: `# Note ${i}\n\n` + Array.from({ length: i % 3 === 0 ? 14 : 3 }, (_, k) => `Line ${k + 1} about the rendering pipeline and ingest loop. Call init() before reading.`).join("\n\n"),
    tags: ["extreme", "笔记"],
  }));
  const longThread = Array.from({ length: 30 }, (_, i) => ({
    role: (i % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
    content: i % 2 === 0 ? `Question ${Math.floor(i / 2) + 1} about rendering, citations, and long content in narrow panes?` : `Answer ${Math.floor(i / 2) + 1} cites the rendering pipeline and keeps the thread long enough to scroll. [wiki:wiki/extreme-0.md]`,
    citations: i % 2 === 0 ? [] : [{ kind: "wiki" as const, target: "wiki/extreme-0.md" }],
  }));
  const tabs: SpaceSpec["tabs"] = [
    { kind: "page", page: "library", title: "Library", target: "" },
    { kind: "page", page: "home", title: "Home", target: "" },
    { kind: "web", title: "Extreme 超长页面标题：渲染管线、布局、绘制与知识编译的完整参考 Architecture Reference", target: "https://fixture.local/long-article" },
    { kind: "web", title: "Example Domain", target: "https://example.com/" },
    { kind: "note", title: "超长笔记标题：浏览器渲染管线、知识编译、引用校验与本地优先工作流的持续记录 Long Note Title", target: "notes/extreme-note-0.md" },
    { kind: "chat", title: "Long thread about rendering and citations", target: "chat-extreme-long" },
    { kind: "page", page: "wiki-page", title: "Extreme 架构总览 Architecture Overview 研究与工程笔记", target: "wiki/extreme-0.md" },
    { kind: "page", page: "sources", title: "Sources", target: "" },
    { kind: "page", page: "lint", title: "Lint", target: "" },
    { kind: "page", page: "graph", title: "Graph", target: "" },
  ];
  for (let i = 0; i < 18; i++) {
    tabs.push({ kind: "web", title: i % 4 === 0 ? `历史归档页面 ${i} — Archived reference page with a long mixed-language title` : `Archive page ${i}`, target: `https://fixture.local/archive-${i}`, archived: i >= 12 });
  }
  const workSpec: SpaceSpec = {
    id: "space-extreme-work",
    name: "Research and Engineering Notes 研究与工程笔记",
    accent: "chart-1",
    vaultPath: "vault",
    wiki,
    notes,
    sources,
    threads: [
      { id: "chat-extreme-long", title: "Long thread about rendering and citations", messages: longThread },
      ...Array.from({ length: 4 }, (_, i) => ({ id: `chat-extreme-${i}`, title: `Extreme thread ${i} 对话记录`, messages: [{ role: "user" as const, content: `Question ${i}?` }, { role: "assistant" as const, content: `Answer ${i}. [wiki:wiki/extreme-0.md]`, citations: [{ kind: "wiki" as const, target: "wiki/extreme-0.md" }] }] })),
    ],
    tabs,
    activeTab: 2,
    extraPanes: [
      { kind: "wiki", target: "wiki/extreme-0.md" },
      { kind: "chat", target: "chat-extreme-long" },
      { kind: "note", target: "notes/extreme-note-0.md" },
    ],
    savedSplits: Array.from({ length: 5 }, (_, i) => ({ name: `Saved split ${i + 1} 保存的分栏`, panes: (i % 4) + 1 })),
    history: 60,
  };
  const secondSpec: SpaceSpec = {
    id: "space-extreme-second",
    name: "Reading 阅读",
    accent: "chart-4",
    vaultPath: "vault/space-extreme-second",
    wiki: extremeWiki("Reading", 6, []),
    notes: [{ slug: "reading-1", title: "Reading note", body: "A short note." }],
    sources: [],
    threads: [],
    tabs: [
      { kind: "page", page: "library", title: "Library", target: "" },
      { kind: "page", page: "home", title: "Home", target: "" },
    ],
    activeTab: 1,
    history: 4,
  };
  const first = makeSpace(workSpec);
  const second = makeSpace(secondSpec);
  return { spaces: [first.space, second.space], history: [...first.history, ...second.history], vaults: [{ spaceId: workSpec.id, vaultPath: workSpec.vaultPath, spec: workSpec }, { spaceId: secondSpec.id, vaultPath: secondSpec.vaultPath, spec: secondSpec }] };
}

function emptySpace(): { spaces: Space[]; history: HistoryEntry[]; vaults: Array<{ spaceId: string; vaultPath: string; spec: SpaceSpec }> } {
  const spec: SpaceSpec = {
    id: "space-work",
    name: "Work",
    accent: "chart-1",
    vaultPath: "vault",
    wiki: [],
    notes: [],
    sources: [],
    threads: [],
    tabs: [
      { kind: "page", page: "library", title: "Library", target: "" },
      { kind: "page", page: "home", title: "Home", target: "" },
    ],
    activeTab: 1,
    history: 0,
  };
  const built = makeSpace(spec);
  return { spaces: [built.space], history: [], vaults: [{ spaceId: spec.id, vaultPath: spec.vaultPath, spec }] };
}

let applied = false;

/**
 * Builds the configured fixture into the fresh data directory and installs its BrowserState.
 * Returns true when a fixture was applied; App then skips loading a saved state.
 */
export function applyFixture(): boolean {
  if (applied) return true;
  const config = fixture();
  if (!config) return false;
  const scenario: FixtureScenario = config.scenario ?? "empty";
  const dataDir = process.dataDir ?? "";
  if (!dataDir) return false;
  const built = scenario === "typical" ? typicalSpace() : scenario === "extreme" ? extremeSpace() : emptySpace();
  for (const vault of built.vaults) {
    try {
      writeVault(`${dataDir}/${vault.vaultPath}`, vault.spec);
    } catch (e) {
      console.error("fixture vault failed", vault.spaceId, String(e));
      throw e;
    }
  }
  const state: BrowserState = {
    version: 1,
    activeSpaceId: built.spaces[0].id,
    spaces: built.spaces,
    history: built.history,
  };
  browserState.set(state);
  loaded.set(true);
  applied = true;
  return true;
}
